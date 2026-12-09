import type { Plugin } from 'vite';
import { mockGemini } from './geminiMock.ts';

/**
 * Local stand-in for entry.fetch: POST /api/gemini/v1/projects/<project>/locations/global/publishers/google/models/<model>:generateContent
 * is forwarded to Vertex AI (aiplatform.googleapis.com) with the key from .env
 * (GEMINI_API_KEY, a Vertex key bound to a service account) in the
 * x-goog-api-key header, exactly as Entry sends the app secret. The key stays
 * on this machine. With GEMINI_MOCK=1 it answers from dev/geminiMock.ts instead.
 * Dev server only: nothing here is in the built bundle.
 */
export function geminiDevProxy(env: Record<string, string>): Plugin {
  return {
    name: 'cubelight-gemini-dev-proxy',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/gemini/', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const body = Buffer.concat(chunks).toString('utf8');
        res.setHeader('content-type', 'application/json');

        if (env.GEMINI_MOCK === '1') {
          await new Promise((r) => setTimeout(r, 900));
          res.end(JSON.stringify(mockGemini(JSON.parse(body))));
          return;
        }
        const key = env.GEMINI_API_KEY;
        if (!key || key === 'your-gemini-api-key') {
          res.statusCode = 401;
          res.end(JSON.stringify({ error: { message: 'Set GEMINI_API_KEY in .env (see .env.example).' } }));
          return;
        }
        const path = (req.url ?? '').replace(/^\/+/, '');
        if (!/^v1\/projects\/[a-z0-9-]+\/locations\/global\/publishers\/google\/models\/[a-z0-9.-]+:generateContent$/.test(path)) {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: { message: 'Unknown Gemini path.' } }));
          return;
        }
        const started = Date.now();
        try {
          const upstream = await fetch(`https://aiplatform.googleapis.com/${path}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
            body,
            signal: AbortSignal.timeout(15000), // the same cap entry.fetch has
          });
          const text = (await upstream.text()).split(key).join('[redacted]');
          let usage = '';
          try {
            const u = JSON.parse(text).usageMetadata ?? {};
            const kind = /"shapes"/.test(body) && /"layout"/.test(body) ? 'outline' : /"shapes"/.test(body) ? 'shapes' : /"instructions"/.test(body) ? 'text' : 'other';
            usage = ` ${kind} thoughts=${u.thoughtsTokenCount ?? 0} out=${u.candidatesTokenCount ?? 0}`;
          } catch {
            /* not JSON */
          }
          server.config.logger.info(`[gemini] ${upstream.status} in ${((Date.now() - started) / 1000).toFixed(1)}s${usage}`);
          res.statusCode = upstream.status;
          res.end(text);
        } catch (err) {
          const slow = (err as Error)?.name === 'TimeoutError';
          server.config.logger.warn(`[gemini] ${slow ? 'over 15 s' : 'failed'} after ${((Date.now() - started) / 1000).toFixed(1)}s`);
          res.statusCode = 502;
          res.end(JSON.stringify({ error: { message: slow ? 'Over 15 seconds (the entry.fetch limit).' : 'Could not reach Gemini.' } }));
        }
      });
    },
  };
}
