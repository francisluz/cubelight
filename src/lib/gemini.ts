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

/**
 * The model: gemini-4-hydrogen, the owner's choice (9 Dec). It always thinks
 * first: LOW is its lowest level (MINIMAL and thinkingBudget are refused), and
 * a small call took 5.8–33 s on Vertex with 500–1,600 thinking tokens and some
 * 429s. entry.fetch allows 15 s, so the calls are small, run two at a time,
 * stalls get a second copy, and a step that still fails is kept for a retry.
 * Measured alternative: gemini-3.5-flash with MINIMAL thinking took about
 * 2–4 s a call (set both constants: 'gemini-3.5-flash', 'MINIMAL', and
 * HEDGE_AFTER_MS to 6000).
 */
export const GEMINI_MODEL = 'gemini-4-hydrogen';
export const THINKING_LEVEL = 'LOW';
const GEMINI_API = 'https://generativelanguage.googleapis.com';
const GEMINI_PATH = `/v1beta/models/${GEMINI_MODEL}:generateContent`;
export const VERTEX_API = 'https://aiplatform.googleapis.com';
/**
 * The Google Cloud project the Vertex key belongs to. Set VERTEX_PROJECT in .env
 * to use your own project (read at build and dev time; vite.config.ts exposes it).
 * Without it, the project the hosted app on Entry uses.
 */
export const VERTEX_PROJECT: string = import.meta.env?.VERTEX_PROJECT || 'entry-512123';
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
  /**
   * A guard against runaway answers. It counts thinking too (measured: a cap
   * of 900 stopped a 6-shape answer half-way), so it's set well above a normal answer.
   */
  maxOutputTokens?: number;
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

/** A call that hasn't answered by now has most likely stalled: hydrogen's normal answers take 5–12 s. */
const HEDGE_AFTER_MS = 10000;

const transient = (e: unknown) =>
  e instanceof AiError && (e.kind === 'too_slow' || e.kind === 'unavailable' || e.kind === 'quota' || e.kind === 'bad_answer');

/**
 * One call, made robust against Vertex's behaviour measured on 8–9 Dec: a call
 * either answers in 1–8 s or stalls past entry.fetch's 15 s, and bursts get
 * 429. So: if the first attempt hasn't answered after 6 s, a second copy is
 * sent and the first answer wins; a quick transient failure is retried after a
 * short pause. `tries` caps the attempts (2 by default, 3 for the outline that
 * everything else depends on). Callers still cope with a step that fails.
 */
export function generateJson<T>(call: JsonCall, tries = 2): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let started = 0;
    let running = 0;
    let settled = false;
    let lastError: unknown;
    let hedge: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (settled || started >= tries) return;
      started += 1;
      running += 1;
      if (started < tries) hedge = setTimeout(start, HEDGE_AFTER_MS);
      generateOnce<T>(call).then(
        (value) => {
          running -= 1;
          if (settled) return;
          settled = true;
          clearTimeout(hedge);
          resolve(value);
        },
        (err) => {
          running -= 1;
          lastError = err;
          if (settled) return;
          if (transient(err) && started < tries) {
            clearTimeout(hedge);
            setTimeout(start, err instanceof AiError && err.kind === 'quota' ? 2500 : 300);
          } else if (running === 0) {
            settled = true;
            clearTimeout(hedge);
            reject(lastError);
          }
        }
      );
    };
    start();
  });
}

async function generateOnce<T>(call: JsonCall): Promise<T> {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: call.system }] },
    contents: [{ role: 'user', parts: [{ text: call.prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: call.schema,
      temperature: call.temperature ?? 0.7,
      // Thinking is what makes a call slow; see GEMINI_MODEL.
      thinkingConfig: { thinkingLevel: THINKING_LEVEL },
      maxOutputTokens: call.maxOutputTokens ?? 4000,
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
          // Same budget as entry.fetch, so a visitor's own key behaves the same.
          signal: AbortSignal.timeout(14000),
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
    if ((err as Error)?.name === 'TimeoutError') throw new AiError('The AI took too long to answer.', 'too_slow');
    if (e?.code === 'rate_limited') throw new AiError('Too many AI calls in a minute. Wait a moment and try again.', 'quota');
    if (e?.code === 'upstream_error') throw new AiError('The AI took too long to answer. Try fewer steps, or try again.', 'too_slow');
    if (e?.code === 'forbidden') throw new AiError("AI isn't switched on for this app yet.", 'key');
    throw new AiError("Couldn't reach the AI. Check your connection and try again.", 'unavailable');
  }

  const text = await res.text();
  if (!res.ok) throw explain(res.status, text, !!own);
  try {
    const data = JSON.parse(text) as {
      candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    if (data.candidates?.[0]?.finishReason === 'MAX_TOKENS') throw new Error('cut short');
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
