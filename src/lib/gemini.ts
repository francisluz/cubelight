import { loadEntry, type EntryErrorLike } from './entry';
import { getOwnKey } from './ownKey';

/**
 * One Gemini generateContent call that returns JSON matching a schema.
 * The same request and answer, by one of three transports:
 *
 * - the visitor's own key (src/lib/ownKey.ts): straight from the browser to
 *   generativelanguage.googleapis.com (listed in entry-app.json "connect");
 * - on Entry, the owner's key: entry.fetch with the app secret GEMINI_API_KEY,
 *   which Entry sends as the x-goog-api-key header, so it never reaches the browser;
 * - on localhost, the dev proxy in dev/geminiProxy.ts, which reads .env.
 */

export const GEMINI_MODEL = 'gemini-4-hydrogen';
const HOST = 'https://generativelanguage.googleapis.com';

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind: 'quota' | 'key' | 'unavailable' | 'bad_answer' | 'too_slow' | 'other'
  ) {
    super(message);
  }
}

export interface JsonCall {
  system: string;
  prompt: string;
  /** OpenAPI-style schema, as the Gemini REST API takes it (types in capitals). */
  schema: unknown;
  temperature?: number;
}

function explain(status: number, text: string, own: boolean): AiError {
  if (own && (status === 400 || status === 401 || status === 403) && /API_KEY|PERMISSION_DENIED|API key/i.test(text))
    return new AiError("Your Gemini key wasn't accepted. Check it in AI settings, or remove it to use the free builds.", 'key');
  if (own && (status === 402 || status === 429))
    return new AiError('Your Gemini key has no quota left right now. Check its limits in Google AI Studio.', 'quota');
  if (status === 402 || /prepayment|credits are depleted/i.test(text))
    return new AiError('The AI has run out of credit for now. Try again later, or skip the AI.', 'quota');
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(text))
    return new AiError('The AI is busy. Wait a minute and try again.', 'quota');
  if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(text))
    return new AiError("The AI key wasn't accepted.", 'key');
  if (status >= 500) return new AiError("The AI didn't answer. Try again in a moment.", 'unavailable');
  return new AiError(`The AI call failed (${status}).`, 'other');
}

export async function generateJson<T>(call: JsonCall): Promise<T> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: call.system }] },
    contents: [{ role: 'user', parts: [{ text: call.prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: call.schema,
      temperature: call.temperature ?? 0.7,
    },
  });
  const path = `/v1beta/models/${GEMINI_MODEL}:generateContent`;

  let res: Response;
  const own = getOwnKey();
  const entry = own ? null : await loadEntry();
  try {
    res = own
      ? await fetch(`${HOST}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': own },
          body,
          // Keep the key out of the Referer and any cache.
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
        })
      : entry
      ? await entry.fetch(`${HOST}${path}`, {
          secret: 'GEMINI_API_KEY',
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
      : await fetch(`./api/gemini${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
  } catch (err) {
    const e = err as EntryErrorLike;
    if (e?.code === 'rate_limited') throw new AiError('Too many AI calls in a minute. Wait a moment and try again.', 'quota');
    if (e?.code === 'upstream_error') throw new AiError('The AI took too long to answer. Try fewer steps, or try again.', 'too_slow');
    if (e?.code === 'forbidden') throw new AiError("AI isn't switched on for this app yet.", 'key');
    throw new AiError("Couldn't reach the AI. Check your connection and try again.", 'unavailable');
  }

  const text = await res.text();
  if (!res.ok) throw explain(res.status, text, !!own);
  try {
    const data = JSON.parse(text) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const out = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    return JSON.parse(out) as T;
  } catch {
    throw new AiError('The AI sent back something unexpected. Try again.', 'bad_answer');
  }
}
