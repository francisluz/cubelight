/**
 * Checks dist/ against the Entry Apps contract before an upload.
 *
 * Always: the manifest is there, every file is a type Entry takes, within
 * Entry's size limits, with no absolute root paths but the SDK, no other
 * host's script, no server code and nothing that looks like a key.
 * When the Entry source is on this machine (ENTRY_SOURCE, or
 * ~/Projects/entry/source), it also runs Entry's own checkBundle and
 * checkAppManifest, the code submit_page_revision runs.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = path.resolve('dist');
const files: { path: string; content: Uint8Array }[] = [];
const walk = (dir: string) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else files.push({ path: path.relative(dist, full).split(path.sep).join('/'), content: fs.readFileSync(full) });
  }
};
if (!fs.existsSync(dist)) {
  console.error('No dist/ folder: run vite build first.');
  process.exit(1);
}
walk(dist);

const problems: string[] = [];
const ALLOWED = /\.(html|css|js|mjs|json|txt|svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf)$/i;
const total = files.reduce((a, f) => a + f.content.byteLength, 0);
if (!files.some((f) => f.path === 'index.html')) problems.push('index.html is missing');
if (!files.some((f) => f.path === 'entry-app.json')) problems.push('entry-app.json is missing');
if (files.length > 200) problems.push(`${files.length} files; Entry takes at most 200`);
if (total > 10 * 1024 * 1024) problems.push(`${(total / 1048576).toFixed(1)} MB; Entry takes at most 10 MB`);
for (const f of files) {
  if (!ALLOWED.test(f.path)) problems.push(`${f.path}: Entry doesn't take this file type`);
  if (f.content.byteLength > 4 * 1024 * 1024) problems.push(`${f.path}: over 4 MB`);
  if (f.path.startsWith('_entry/') || f.path.startsWith('_preview/') || f.path === 'entry-sw.js') problems.push(`${f.path}: reserved path`);
  if (!/\.(html|css|js|mjs|json)$/.test(f.path)) continue;
  const text = Buffer.from(f.content).toString('utf8');
  if (/AIza[0-9A-Za-z_-]{30,}/.test(text)) problems.push(`${f.path}: contains something that looks like a Google API key`);
  if (/express|dotenv|process\.env\.GEMINI/.test(text) && f.path.endsWith('.js')) problems.push(`${f.path}: looks like server code`);
  if (f.path.endsWith('.html')) {
    for (const m of text.matchAll(/(?:src|href)="(\/[^"]*)"/g)) problems.push(`${f.path}: absolute path ${m[1]} (use a relative one)`);
    for (const m of text.matchAll(/<script[^>]+src="(https?:)?\/\//g)) problems.push(`${f.path}: script from another host (${m[0]})`);
  }
  if (f.path.endsWith('.css')) for (const m of text.matchAll(/url\((["']?)\/(?!\/)[^)]*\)/g)) problems.push(`${f.path}: absolute url ${m[0]}`);
}

const manifestFile = files.find((f) => f.path === 'entry-app.json');
const manifest = manifestFile ? JSON.parse(Buffer.from(manifestFile.content).toString('utf8')) : null;
for (const icon of manifest?.icons ?? []) if (!files.some((f) => f.path === icon.src)) problems.push(`entry-app.json: icon ${icon.src} is not in the bundle`);

console.log(`dist: ${files.length} files, ${(total / 1048576).toFixed(2)} MB`);

const entrySource = process.env.ENTRY_SOURCE ?? path.join(os.homedir(), 'Projects/entry/source');
const rules = path.join(entrySource, 'convex/pageBundleRules.ts');
if (fs.existsSync(rules)) {
  const { checkBundle } = await import(pathToFileURL(rules).href);
  const { checkAppManifest } = await import(pathToFileURL(path.join(entrySource, 'lib/apps/manifest.ts')).href);
  const byPath = new Map(files.map((f) => [f.path, f.content]));
  const m = checkAppManifest(manifestFile!.content, { files: { has: (p: string) => byPath.has(p), bytes: (p: string) => byPath.get(p) ?? null } });
  for (const e of m.errors) problems.push(`Entry manifest check: ${e.field ?? ''} ${e.detail}`);
  for (const w of m.warnings) console.log(`Entry manifest warning: ${w}`);
  const b = checkBundle(files, { apps: true });
  for (const e of b.errors ?? []) problems.push(`Entry bundle check: ${e.code} ${e.path ?? ''} ${e.detail}`);
  for (const w of b.warnings ?? []) console.log(`Entry bundle warning: ${typeof w === 'string' ? w : JSON.stringify(w)}`);
  console.log(`Entry's own checks ran (${path.relative(os.homedir(), entrySource)}): title "${b.title ?? ''}", outside hosts ${JSON.stringify(b.externalHosts ?? [])}`);
} else {
  console.log('Entry source not found: ran the local checks only.');
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('Bundle passes.');
