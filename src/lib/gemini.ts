import { loadEntry, type EntryErrorLike } from './entry';
import { getOwnKey } from './ownKey';

/**
 * One Gemini generateContent call that returns JSON matching a schema.
 * The same request and answer (Vertex AI and the Gemini API share it), by one
 * of three transports:
 *
 * - the visitor's own key (src/lib/ownKey.ts), an AI Studio key: straight from
 *   the browser to the Gemini API, generativelanguage.googleapis.com (listed in
 *   entry-app.json "connect");
 * - on Entry, the owner's key: entry.fetch with the app secret GEMINI_API_KEY,
 *   a Vertex AI key bound to a service account, which Entry sends to
 *   aiplatform.googleapis.com as the x-goog-api-key header. Vertex bills the
 *   owner's Cloud billing account after use, so there's no prepaid balance to run out;
 * - on localhost, the dev proxy in dev/geminiProxy.ts, which reads .env and
 *   calls Vertex AI the same way.
 */

export const GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_API = 'https://generativelanguage.googleapis.com';
const GEMINI_PATH = `/v1beta/models/${GEMINI_MODEL}:generateContent`;
export const VERTEX_API = 'https://aiplatform.googleapis.com';
/** The Google Cloud project the owner's Vertex key belongs to (Entry, under hello@entry.fyi). */
export const VERTEX_PROJECT = 'entry-512123';
export const VERTEX_PATH = `/v1/projects/${VERTEX_PROJECT}/locations/global/publishers/google/models/${GEMINI_MODEL}:generateContent`;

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

/**
 * One call, retried once when it times out or the service is briefly
 * unavailable: answer times vary a lot from call to call.
 */
export async function generateJson<T>(call: JsonCall): Promise<T> {
  try {
    return await generateOnce<T>(call);
  } catch (err) {
    if (err instanceof AiError && (err.kind === 'too_slow' || err.kind === 'unavailable')) return generateOnce<T>(call);
    throw err;
  }
}

async function generateOnce<T>(call: JsonCall): Promise<T> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: call.system }] },
    contents: [{ role: 'user', parts: [{ text: call.prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: call.schema,
      temperature: call.temperature ?? 0.7,
      // Low thinking keeps each call well under entry.fetch's 15 s (measured:
      // 3 steps of text took 16.5 s at the default level and 12.5 s at LOW).
      thinkingConfig: { thinkingLevel: 'LOW' },
    },
  });

  let res: Response;
  const own = getOwnKey();
  const entry = own ? null : await loadEntry();
  try {
    res = own
      ? await fetch(`${GEMINI_API}${GEMINI_PATH}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': own },
          body,
          // Keep the key out of the Referer and any cache.
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
        })
      : entry
      ? await entry.fetch(`${VERTEX_API}${VERTEX_PATH}`, {
          secret: 'GEMINI_API_KEY',
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
      : await fetch(`./api/gemini${VERTEX_PATH}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body });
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
    const data = JSON.parse(text) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    // Skip any thinking parts: only the answer's text is the JSON.
    const out =
      data.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? '')
        .join('') ?? '';
    return JSON.parse(out) as T;
  } catch {
    throw new AiError('The AI sent back something unexpected. Try again.', 'bad_answer');
  }
}
