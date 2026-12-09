/**
 * Runs the built bundle (dist/) the way an Entry app origin would, for local
 * testing: Entry's real SDK file at /_entry/sdk/v1.js, Entry's in-memory mock
 * of the /_entry/v1/ endpoints (data, visitors, entry.fetch), and a stand-in
 * Sign in with Entry. Needs the Entry source on this machine (ENTRY_SOURCE or
 * ~/Projects/entry/source). entry.fetch answers come from dev/geminiMock.ts.
 *
 *   npm run build:only && npx tsx scripts/entry-emulator.ts   # http://localhost:4310
 *
 * Signing in from two browsers joins both to one account, as Entry does.
 * EMU_OWNER=1 makes that account the app's owner (isOwner).
 */
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { mockGemini } from '../dev/geminiMock.ts';

const port = Number(process.env.PORT) || 4310;
const origin = `http://localhost:${port}`;
const entrySource = process.env.ENTRY_SOURCE ?? path.join(os.homedir(), 'Projects/entry/source');
const { createMockApi } = await import(pathToFileURL(path.join(entrySource, 'tests/fixtures/apps/mock-api.ts')).href);
const sdkFile = path.join(entrySource, 'lib/apps/sdk/v1.js');
const dist = path.resolve('dist');
const manifest = JSON.parse(fs.readFileSync(path.join(dist, 'entry-app.json'), 'utf8'));

const api = createMockApi({
  origin,
  collections: Object.fromEntries(Object.entries(manifest.collections).map(([k, v]) => [k, (v as { access: string }).access])),
});
for (const [name, s] of Object.entries(manifest.secrets ?? {})) api.state.secrets.set(name, { hosts: (s as { hosts: string[] }).hosts });
api.state.service = (req: { body: Uint8Array | null; headers: Record<string, string> }) => {
  const body = JSON.parse(Buffer.from(req.body ?? new Uint8Array()).toString('utf8'));
  return { status: 200, headers: [['content-type', 'application/json']], body: JSON.stringify(mockGemini(body)) };
};

let accountVisitor: string | null = null;
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

http
  .createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', origin);
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = Buffer.concat(chunks);

    if (url.pathname === '/_entry/sdk/v1.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' });
      res.end(fs.readFileSync(sdkFile));
      return;
    }
    if (url.pathname === '/_entry/v1/auth/start') {
      // Stand-in for Entry's consent: the page joins this browser's visitor to the one account.
      const back = url.searchParams.get('return') || '/';
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(`<!doctype html><title>Sign in with Entry (emulator)</title><p>Signing in…</p><script>
        fetch('/__emu/signin', { method: 'POST', headers: { authorization: 'Bearer ' + localStorage.getItem('entry:v1:visitor') } })
          .then(() => location.replace(${JSON.stringify(back)}));</script>`);
      return;
    }
    if (url.pathname === '/__emu/signin') {
      const token = /^Bearer (.+)$/.exec(String(req.headers.authorization ?? ''))?.[1];
      const vid = token ? api.state.tokens.get(token) : undefined;
      if (token && vid) {
        if (!accountVisitor) {
          accountVisitor = vid;
          // EMU_OWNER=1: the account that signs in owns the app (isOwner), as the page's owner would.
          Object.assign(api.state.visitors.get(vid)!, { signedIn: true, name: 'Test Builder', isOwner: process.env.EMU_OWNER === '1' });
        } else if (vid !== accountVisitor) {
          // A later sign-in elsewhere: move this visitor's records to the account's visitor.
          for (const r of api.state.records) if (r.author === vid) r.author = accountVisitor;
          api.state.tokens.set(token, accountVisitor);
        }
      }
      res.writeHead(204);
      res.end();
      return;
    }
    if (url.pathname === '/__emu/records') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(api.state.records));
      return;
    }
    if (url.pathname.startsWith('/_entry/v1/')) {
      const answer: Response = await api.fetch(url.toString(), {
        method: req.method,
        headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, String(v)])),
        body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body.toString('utf8'),
      });
      res.writeHead(answer.status, Object.fromEntries(answer.headers.entries()));
      res.end(Buffer.from(await answer.arrayBuffer()));
      return;
    }
    let file = path.join(dist, decodeURIComponent(url.pathname));
    if (!file.startsWith(dist)) file = path.join(dist, 'index.html');
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
    // The policy Entry puts on every app file (appNetworkPolicy, with the manifest's "connect" hosts).
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      'content-security-policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
        `connect-src 'self' ${(manifest.connect ?? []).map((h: string) => `https://${h}`).join(' ')}`,
        "img-src 'self' data: blob:",
        "media-src 'self' data: blob:",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self' data:",
        "worker-src 'self' blob:",
        "manifest-src 'self'",
        "frame-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
    });
    res.end(fs.readFileSync(file));
  })
  .listen(port, () => console.log(`Entry emulator: ${origin}`));
