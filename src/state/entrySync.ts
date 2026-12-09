import { useCallback, useEffect, useRef, useState } from 'react';
import { entryNow, loadEntry, type EntryRecord, type EntrySdk, type EntryVisitor } from '../lib/entry';
import type { ProjectProgressState, SavedPack, SerializedCustomProject } from '../types/project';
import type { CubelightStore } from './useCubelight';
import { setOwnerMode } from '../lib/allowance';

/**
 * Keeps builds, progress and gathered blocks in Entry data collections once a
 * visitor signs in with Entry, so a phone at the chest and a laptop at the
 * desk stay in step. Before that (and on localhost) everything stays in this
 * browser's localStorage: anonymous visitors write nothing to Entry.
 *
 * Collections (all "visitor": only the author, and the app's owner, read them):
 * - progress     one record per build: { projectId, state, updatedAt }
 * - builds       one per manual of the visitor's own: { buildId, title, updatedAt, parts, part0 }
 * - build_parts  the rest of a large manual, 60,000 characters each: { buildId, i, data }
 * - packs        one per pack (builds placed together): { packId, title, updatedAt, data } (data is the pack as JSON; it names builds, it doesn't hold them)
 *
 * A manual is JSON, gzipped and base64'd, because a record holds at most 64 KB.
 * Merging is newest-wins per build and per progress record.
 */

export type SyncStatus = 'local' | 'starting' | 'anonymous' | 'syncing' | 'synced' | 'error';

interface ProgressDoc {
  projectId: string;
  state: ProjectProgressState;
  updatedAt: number;
}
interface BuildDoc {
  buildId: string;
  title: string;
  updatedAt: number;
  parts: number;
  part0: string;
  deleted?: boolean;
}
interface PackDoc {
  packId: string;
  title: string;
  updatedAt: number;
  data: string;
}
interface PartDoc {
  buildId: string;
  i: number;
  data: string;
}

interface SyncMap {
  progress: Record<string, { id: string; at: number }>;
  builds: Record<string, { id: string; at: number; parts: string[] }>;
  packs: Record<string, { id: string; at: number }>;
}

const PART = 60_000;

async function gzipBase64(text: string): Promise<string> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function gunzipBase64(b64: string): Promise<string> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}

async function listAll<T>(sdk: EntrySdk, name: string, me: string): Promise<EntryRecord<T>[]> {
  const col = sdk.data.collection<T>(name);
  const out: EntryRecord<T>[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 50; page++) {
    const res = await col.list({ limit: 100, order: 'asc', cursor });
    // The app's owner can read every visitor's records: keep only this visitor's.
    out.push(...res.records.filter((r) => r.author === me));
    if (!res.cursor) break;
    cursor = res.cursor;
  }
  return out;
}

function mapKey(visitorId: string) {
  return `cubelight-sync:${visitorId}`;
}
function loadMap(visitorId: string): SyncMap {
  try {
    const raw = JSON.parse(localStorage.getItem(mapKey(visitorId)) ?? '');
    return { progress: raw.progress ?? {}, builds: raw.builds ?? {}, packs: raw.packs ?? {} };
  } catch {
    return { progress: {}, builds: {}, packs: {} };
  }
}
function saveMap(visitorId: string, map: SyncMap) {
  try {
    localStorage.setItem(mapKey(visitorId), JSON.stringify(map));
  } catch {
    /* storage full */
  }
}

export function useEntrySync(store: CubelightStore) {
  const [status, setStatus] = useState<SyncStatus>('starting');
  const [visitor, setVisitor] = useState<EntryVisitor | null>(null);
  const [onEntry, setOnEntry] = useState(false);
  const [pulledAt, setPulledAt] = useState(0);
  const mapRef = useRef<SyncMap | null>(null);
  const ready = useRef(false);
  const busy = useRef<Promise<void> | null>(null);
  const storeRef = useRef(store);
  storeRef.current = store;

  // Push everything that changed since the last push.
  const push = useCallback(async () => {
    const sdk = entryNow();
    const v = visitor;
    const map = mapRef.current;
    if (!sdk || !v?.signedIn || !map) return;
    const { progressByProject, customProjects, packs: localPacks } = storeRef.current;
    const progress = sdk.data.collection<ProgressDoc>('progress');
    const packs = sdk.data.collection<PackDoc>('packs');
    const builds = sdk.data.collection<BuildDoc>('builds');
    const parts = sdk.data.collection<PartDoc>('build_parts');

    for (const [projectId, state] of Object.entries(progressByProject)) {
      const at = state.updatedAt ?? 0;
      const known = map.progress[projectId];
      if (known && known.at >= at) continue;
      const doc: ProgressDoc = { projectId, state, updatedAt: at };
      const rec = known ? await progress.set(known.id, doc) : await progress.add(doc);
      map.progress[projectId] = { id: rec.id, at };
    }

    const live = new Set(customProjects.map((b) => b.id));
    for (const b of customProjects) {
      const at = b.updatedAt ?? 0;
      const known = map.builds[b.id];
      if (known && known.at >= at) continue;
      const packed = await gzipBase64(JSON.stringify(b));
      const chunks: string[] = [];
      for (let i = 0; i < packed.length; i += PART) chunks.push(packed.slice(i, i + PART));
      for (const id of known?.parts ?? []) await parts.remove(id).catch(() => undefined);
      const partIds: string[] = [];
      for (let i = 1; i < chunks.length; i++) partIds.push((await parts.add({ buildId: b.id, i, data: chunks[i] })).id);
      const doc: BuildDoc = { buildId: b.id, title: b.title, updatedAt: at, parts: chunks.length, part0: chunks[0] ?? '' };
      const rec = known ? await builds.set(known.id, doc) : await builds.add(doc);
      map.builds[b.id] = { id: rec.id, at, parts: partIds };
    }
    // Deleted here: delete there too.
    for (const [buildId, known] of Object.entries(map.builds)) {
      if (live.has(buildId)) continue;
      for (const id of known.parts) await parts.remove(id).catch(() => undefined);
      await builds.remove(known.id).catch(() => undefined);
      delete map.builds[buildId];
    }
    const livePacks = new Set(localPacks.map((p) => p.id));
    for (const p of localPacks) {
      const at = p.updatedAt ?? 0;
      const known = map.packs[p.id];
      if (known && known.at >= at) continue;
      const doc: PackDoc = { packId: p.id, title: p.title, updatedAt: at, data: JSON.stringify(p) };
      const rec = known ? await packs.set(known.id, doc) : await packs.add(doc);
      map.packs[p.id] = { id: rec.id, at };
    }
    for (const [packId, known] of Object.entries(map.packs)) {
      if (livePacks.has(packId)) continue;
      await packs.remove(known.id).catch(() => undefined);
      delete map.packs[packId];
    }
    saveMap(v.id, map);
  }, [visitor]);

  // Read everything this visitor has on Entry and merge it in, newest wins.
  const pull = useCallback(async (sdk: EntrySdk, v: EntryVisitor) => {
    const map = loadMap(v.id);
    const [progressRecs, buildRecs, partRecs, packRecs] = await Promise.all([
      listAll<ProgressDoc>(sdk, 'progress', v.id),
      listAll<BuildDoc>(sdk, 'builds', v.id),
      listAll<PartDoc>(sdk, 'build_parts', v.id),
      // A copy of the app from before packs has no such collection: carry on without.
      listAll<PackDoc>(sdk, 'packs', v.id).catch(() => [] as EntryRecord<PackDoc>[]),
    ]);
    const { progressByProject, customProjects, activeProjectId, packs } = storeRef.current;
    const nextProgress = { ...progressByProject };
    for (const r of progressRecs) {
      const local = nextProgress[r.data.projectId];
      const remoteNewer = !local || (local.updatedAt ?? 0) <= r.data.updatedAt;
      if (remoteNewer) nextProgress[r.data.projectId] = r.data.state;
      // -1 means "the copy here is newer": the next push sends it.
      map.progress[r.data.projectId] = { id: r.id, at: remoteNewer ? r.data.updatedAt : -1 };
    }
    const partsBy = new Map<string, PartDoc[]>();
    for (const p of partRecs) partsBy.set(p.data.buildId, [...(partsBy.get(p.data.buildId) ?? []), p.data]);
    const partIdsBy = new Map<string, string[]>();
    for (const p of partRecs) partIdsBy.set(p.data.buildId, [...(partIdsBy.get(p.data.buildId) ?? []), p.id]);

    const nextBuilds = [...customProjects];
    for (const r of buildRecs) {
      const idx = nextBuilds.findIndex((b) => b.id === r.data.buildId);
      const local = idx >= 0 ? nextBuilds[idx] : null;
      const remoteNewer = !local || (local.updatedAt ?? 0) < r.data.updatedAt;
      if (remoteNewer) {
        const chunks = [r.data.part0, ...(partsBy.get(r.data.buildId) ?? []).sort((a, b) => a.i - b.i).map((p) => p.data)];
        if (chunks.length === r.data.parts) {
          try {
            const raw = JSON.parse(await gunzipBase64(chunks.join(''))) as SerializedCustomProject;
            if (idx >= 0) nextBuilds[idx] = raw;
            else nextBuilds.push(raw);
          } catch {
            continue;
          }
        }
      }
      map.builds[r.data.buildId] = { id: r.id, at: remoteNewer ? r.data.updatedAt : -1, parts: partIdsBy.get(r.data.buildId) ?? [] };
    }
    const nextPacks = [...packs];
    for (const r of packRecs) {
      const idx = nextPacks.findIndex((p) => p.id === r.data.packId);
      const local = idx >= 0 ? nextPacks[idx] : null;
      const remoteNewer = !local || (local.updatedAt ?? 0) < r.data.updatedAt;
      if (remoteNewer) {
        try {
          const raw = JSON.parse(r.data.data) as SavedPack;
          if (idx >= 0) nextPacks[idx] = raw;
          else nextPacks.push(raw);
        } catch {
          continue;
        }
      }
      map.packs[r.data.packId] = { id: r.id, at: remoteNewer ? r.data.updatedAt : -1 };
    }
    mapRef.current = map;
    storeRef.current.actions.replaceAll({ activeProjectId, progressByProject: nextProgress, customProjects: nextBuilds, packs: nextPacks });
  }, []);

  // Start: find out whether we're on Entry and who the visitor is.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const sdk = await loadEntry();
      if (cancelled) return;
      if (!sdk) {
        setStatus('local');
        return;
      }
      setOnEntry(true);
      try {
        const v = await sdk.user.current();
        if (cancelled) return;
        setVisitor(v);
        setOwnerMode(!!v.isOwner);
        if (!v.signedIn) {
          setStatus('anonymous');
          return;
        }
        setStatus('syncing');
        await pull(sdk, v);
        ready.current = true;
        setPulledAt(Date.now());
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pull]);

  // After a change (and once after the first pull), push with a short delay.
  useEffect(() => {
    if (!ready.current || !visitor?.signedIn) return;
    const t = window.setTimeout(() => {
      const run = async () => {
        setStatus('syncing');
        try {
          await push();
          setStatus('synced');
        } catch {
          setStatus('error');
        }
      };
      busy.current = (busy.current ?? Promise.resolve()).then(run, run);
    }, 1200);
    return () => window.clearTimeout(t);
  }, [store.progressByProject, store.customProjects, store.packs, visitor, push, pulledAt]);

  /** Must run straight from a click: the SDK may open a window. */
  const signIn = useCallback(() => {
    const sdk = entryNow();
    if (!sdk) return;
    void sdk.user.signIn({ returnTo: `${location.pathname}${location.search}` }).catch(() => setStatus('error'));
  }, []);

  const signOut = useCallback(async () => {
    const sdk = entryNow();
    if (!sdk) return;
    await sdk.user.signOut().catch(() => null);
    setOwnerMode(false);
    ready.current = false;
    mapRef.current = null;
    setVisitor((v) => (v ? { ...v, signedIn: false, name: undefined } : v));
    setStatus('anonymous');
  }, []);

  return { status, visitor, onEntry, signIn, signOut };
}

export type EntrySyncState = ReturnType<typeof useEntrySync>;
