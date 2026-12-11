import { hydrateCustomProject } from '../data/projects';
import type { BuildMeta, BuildProject, PackItem, SavedPack, SerializedCustomProject } from '../types/project';
import promptDoc from '../../docs/format/prompt.md?raw';
import {
  assembleMegabuild,
  bounds,
  buildBodyFrom,
  buildFileFrom,
  fileNameFor,
  stringifyCubelight,
  type PackFile,
  type PackMember,
  type ReadPack,
} from './cubelight';

/** The app's side of the Cubelight file: export, packs and the Megabuild. */

/** The prompt to copy into an assistant: the box in docs/format/prompt.md. */
export const ASSISTANT_PROMPT = (promptDoc.match(/````text\n([\s\S]*?)\n````/)?.[1] ?? '').trim();

export function downloadText(name: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Author, style and editions: what the file said, or what the AI build was asked for. */
export function metaOf(project: BuildProject, raw?: SerializedCustomProject): BuildMeta {
  if (raw?.meta) return raw.meta;
  const o = raw?.ai?.options;
  if (o) return { style: o.style, survival: o.survival, editions: o.bothEditions ? ['java', 'bedrock'] : undefined, author: 'Cubelight AI' };
  if (!project.isCustom) return { author: 'Cubelight', editions: ['java', 'bedrock'] };
  return {};
}

export function buildFileText(project: BuildProject, voxels = project.buildVoxels(), raw?: SerializedCustomProject) {
  return { name: fileNameFor(project.title), text: stringifyCubelight(buildFileFrom(project, voxels, metaOf(project, raw))) };
}

export interface PackEntry {
  item: PackItem;
  project: BuildProject;
}

export function packEntries(pack: SavedPack, getProject: (id: string) => BuildProject | undefined): PackEntry[] {
  return pack.items.flatMap((item) => {
    const project = getProject(item.projectId);
    return project ? [{ item, project }] : [];
  });
}

export function packMembers(entries: PackEntry[]): PackMember[] {
  return entries.map(({ item, project }) => ({ title: project.title, voxels: project.buildVoxels(), at: item.at, turn: item.turn }));
}

/** Built-in library builds go in by id; the visitor's own builds and library packs' builds are written out in full. */
export function packFileText(pack: SavedPack, entries: PackEntry[], rawById: Map<string, SerializedCustomProject>) {
  const file: PackFile = {
    format: 'cubelight',
    version: 1,
    type: 'pack',
    title: pack.title,
    ...(pack.tagline ? { tagline: pack.tagline } : {}),
    ...(pack.author ? { author: pack.author } : {}),
    builds: entries.map(({ item, project }) => ({
      at: item.at,
      ...(item.turn ? { turn: item.turn } : {}),
      ...(project.isCustom || project.libraryPackId
        ? { build: buildBodyFrom(project, project.buildVoxels(), metaOf(project, rawById.get(project.id))) }
        : { library: project.id }),
    })),
  };
  return { name: fileNameFor(pack.title), text: stringifyCubelight(file) };
}

/** The whole pack as one project for the 3D view: each build is a "step". */
export function megabuildProject(id: string, title: string, members: PackMember[]): BuildProject {
  const voxels = assembleMegabuild(members);
  const raw: SerializedCustomProject = {
    id: `megabuild-${id}`,
    title,
    tagline: '',
    difficulty: 'Masterpiece',
    estimatedTime: '',
    phases: [{ id: 1, title: 'Megabuild', stageRange: '' }],
    steps: members.map((m, i) => ({
      id: i + 1,
      phase: 1,
      stageNumber: i + 1,
      shortLabel: m.title,
      title: m.title,
      subtitle: '',
      kidJob: '',
      symmetryTip: '',
      instructions: [],
    })),
    voxels: voxels.length ? voxels : [{ x: 0, y: 0, z: 0, blockId: 'grass_block', stepId: 1 }],
  };
  const project = hydrateCustomProject(raw, 0);
  // Every "step" frames the whole Megabuild: lighting one build doesn't move the camera.
  const b = bounds(voxels);
  const cx = (b.x1 + b.x2) / 2;
  const cz = (b.z1 + b.z2) / 2;
  const reach = Math.max(14, b.x2 - b.x1, b.z2 - b.z1, (b.y2 - b.y1) * 1.2);
  const cameraPos: [number, number, number] = [cx - reach * 0.78, b.y2 * 0.45 + reach * 0.62, cz - reach * 0.92];
  const cameraTarget: [number, number, number] = [cx, Math.round(b.y2 * 0.3), cz];
  return { ...project, steps: project.steps.map((s) => ({ ...s, cameraPos, cameraTarget })) };
}

export const newPackId = () => `pack-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const newItemKey = () => Math.random().toString(36).slice(2, 10);

/** A pack read from a file: the builds it brings and the pack that places them. */
export function packFromFile(read: ReadPack, sourceFile?: string): { builds: SerializedCustomProject[]; pack: SavedPack } {
  const builds: SerializedCustomProject[] = [];
  const items: PackItem[] = read.items.map((it) => {
    let projectId: string;
    if (it.source.kind === 'inline') {
      builds.push({ ...it.source.build, origin: 'import', sourceFile });
      projectId = it.source.build.id;
    } else projectId = it.source.id;
    return { key: newItemKey(), projectId, at: it.at, turn: it.turn };
  });
  return { builds, pack: { id: newPackId(), title: read.title, tagline: read.tagline, author: read.author, items, sourceFile } };
}
