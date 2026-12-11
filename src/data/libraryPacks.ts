/**
 * Library packs: the featured pack files, offered as part of Cubelight's own
 * library. Nothing is imported: a pack's file is fetched the first time it is
 * opened and read into read-only builds with ids that never change, so
 * progress on them is kept (and synced) like progress on any library build.
 *
 * Ids: the pack is `lib-<file name>`, its builds `lib-<file name>.1`, `.2`, …
 * in file order.
 */
import { readCubelightText } from '../format/cubelight';
import type { BuildProject, SavedPack, SerializedCustomProject } from '../types/project';
import { FEATURED_COLLECTIONS } from './featuredPacks';

export interface LibraryPackDef {
  id: string;
  file: string;
  title: string;
  collection: string;
}

export const libraryPackIdFor = (file: string) => `lib-${(file.split('/').pop() ?? file).replace(/\.cubelight\.json$/, '')}`;

export const LIBRARY_PACKS: LibraryPackDef[] = FEATURED_COLLECTIONS.flatMap((c) =>
  c.packs.map((p) => ({ id: libraryPackIdFor(p.file), file: p.file, title: p.title, collection: c.id }))
);

/** The library pack an id belongs to (a pack id or one of its builds' ids), if any. */
export function libraryPackOf(id: string | undefined): LibraryPackDef | undefined {
  if (!id?.startsWith('lib-')) return undefined;
  const packId = id.split('.')[0];
  return LIBRARY_PACKS.find((p) => p.id === packId);
}

export interface LoadedLibraryPack {
  pack: SavedPack;
  builds: SerializedCustomProject[];
}

/** Reads a library pack's file into its pack and builds. */
export function libraryPackFrom(def: LibraryPackDef, text: string, library: Map<string, BuildProject>): LoadedLibraryPack {
  let n = 0;
  const read = readCubelightText(text, { library, newId: () => `${def.id}.${++n}` });
  if (!read.ok) throw new Error(`${def.title}: ${read.errors[0]}`);
  if (read.kind !== 'pack') throw new Error(`${def.title} is not a pack file.`);
  const builds: SerializedCustomProject[] = [];
  const items = read.pack.items.map((it, i) => {
    let projectId: string;
    if (it.source.kind === 'inline') {
      builds.push(it.source.build);
      projectId = it.source.build.id;
    } else projectId = it.source.id;
    return { key: `${def.id}#${i + 1}`, projectId, at: it.at, turn: it.turn };
  });
  return {
    pack: { id: def.id, title: read.pack.title, tagline: read.pack.tagline, author: read.pack.author, items, library: true },
    builds,
  };
}

export async function fetchLibraryPack(def: LibraryPackDef, library: Map<string, BuildProject>): Promise<LoadedLibraryPack> {
  const res = await fetch(def.file);
  if (!res.ok) throw new Error(`Couldn’t load ${def.title} (${res.status}).`);
  return libraryPackFrom(def, await res.text(), library);
}
