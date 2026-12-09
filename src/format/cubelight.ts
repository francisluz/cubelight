import { VANILLA_BLOCKS, blockForMinecraftId, registerExtraBlock } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { BuildMeta, BuildProject, PhaseDef, ProjectDifficulty, SerializedCustomProject } from '../types/project';
import { difficultyFor, estimateMinutes } from '../utils/importManual';
import { formatMinecraftBlockLabel, mapMinecraftIdToBlockId } from '../utils/schematicParser';

/**
 * The Cubelight build file, version 1 (`.cubelight.json`, plain JSON).
 * Spec: docs/format/README.md. Schema: docs/format/cubelight-v1.schema.json.
 *
 * A build is a palette (short key → Minecraft block id) and named steps; each
 * step places fill boxes and single blocks. A pack is several builds, each
 * placed at an offset and turned in quarter turns, which together make the
 * Megabuild.
 */

export const FORMAT_NAME = 'cubelight';
export const FORMAT_VERSION = 1;
export const FILE_EXTENSION = '.cubelight.json';
/** Blocks in one build after every box is filled in. Same as schematic imports. */
export const FILE_BLOCK_CAP = 32_000;
/** Blocks in a whole pack's Megabuild. */
export const PACK_BLOCK_CAP = 64_000;
export const PACK_BUILD_CAP = 24;
export const MAX_STEPS = 64;
export const MAX_PLACE = 4_000;
export const MAX_PALETTE = 128;
/** Cells a file may touch while filling boxes, so a typo like [0,0,0]→[9999,9,9999] fails fast. */
const MAX_WORK = 4_000_000;
const XZ_LIMIT = 1_000;
const Y_MIN = -64;
const Y_MAX = 512;

export type Coord = [number, number, number];
export type Turn = 0 | 90 | 180 | 270;

export interface PaletteObject {
  java: string;
  bedrock?: string;
  /** Cubelight's own block to draw it with, when the Java id alone is ambiguous. */
  look?: string;
}
export type PaletteEntry = string | PaletteObject;

export type PlaceOp =
  | { fill: string; from: Coord; to: Coord; walls?: boolean; note?: string; facing?: 'x' | 'z' }
  | { block: string; at: Coord | Coord[]; note?: string; facing?: 'x' | 'z' };

export interface FileStep {
  name: string;
  title?: string;
  phase?: number;
  about?: string;
  tip?: string;
  helper?: string;
  instructions?: { title: string; detail?: string; coords?: string }[];
  place: PlaceOp[];
}

export interface BuildFile {
  $schema?: string;
  format: 'cubelight';
  version: 1;
  type: 'build';
  title: string;
  tagline?: string;
  author?: string;
  style?: string;
  difficulty?: ProjectDifficulty;
  time?: string;
  size?: { width: number; length: number; height: number };
  survival?: boolean;
  editions?: ('java' | 'bedrock')[];
  palette: Record<string, PaletteEntry>;
  phases?: { id: number; title: string }[];
  steps: FileStep[];
}

export type BuildBody = Omit<BuildFile, 'format' | 'version' | 'type' | '$schema'>;

export interface PackItemFile {
  at: Coord;
  turn?: Turn;
  build?: BuildBody;
  library?: string;
}

export interface PackFile {
  $schema?: string;
  format: 'cubelight';
  version: 1;
  type: 'pack';
  title: string;
  tagline?: string;
  author?: string;
  builds: PackItemFile[];
}

export type { BuildMeta };

export interface ReadPackItem {
  at: Coord;
  turn: Turn;
  source: { kind: 'inline'; build: SerializedCustomProject } | { kind: 'library'; id: string };
}

export interface ReadPack {
  title: string;
  tagline: string;
  author?: string;
  items: ReadPackItem[];
}

export type ReadResult =
  | { ok: true; kind: 'build'; build: SerializedCustomProject; warnings: string[]; legacy?: boolean }
  | { ok: true; kind: 'pack'; pack: ReadPack; warnings: string[]; blocks: number }
  | { ok: false; errors: string[] };

export interface ReadOptions {
  /** Builds a pack may name with "library". */
  library?: Map<string, BuildProject>;
  /** New ids for builds made from the file. */
  newId?: () => string;
}

// ---------------------------------------------------------------------------
// Blocks: Minecraft ids ↔ Cubelight's own blocks
// ---------------------------------------------------------------------------

function bareId(raw: string) {
  return raw.trim().toLowerCase().replace(/^minecraft:/, '').replace(/\[.*\]$/, '');
}

const NEVER_DIRECT = new Set(['koi_orange', 'koi_gold']);

const ID_PATTERN = /^(minecraft:)?[a-z0-9_]+(\[[^\]]*\])?$/;

/** Cubelight's block for a Minecraft id, and whether it's only the nearest match. */
export function resolveBlock(javaId: string, look?: string): { blockId: string | null; nearest: boolean } {
  if (look && VANILLA_BLOCKS[look]) return { blockId: look, nearest: false };
  const bare = bareId(javaId);
  if (bare === 'air' || bare === 'cave_air' || bare === 'void_air') return { blockId: null, nearest: false };
  // Any Minecraft block, by its Java id (an older one, or the Bedrock id, works too).
  const known = blockForMinecraftId(bare);
  if (known) return { blockId: known, nearest: false };
  // Registered from an earlier file: still only drawn like the nearest block.
  if (VANILLA_BLOCKS[bare]?.extra) return { blockId: bare, nearest: true };
  // One of Cubelight's own ids, from a saved build.
  if (VANILLA_BLOCKS[bare] && !NEVER_DIRECT.has(bare)) return { blockId: bare, nearest: false };
  // Not a Minecraft block Cubelight knows (a mod's, or a typo): keep the id and name, draw it like the nearest block.
  const like = mapMinecraftIdToBlockId(javaId) ?? 'stone_bricks';
  return { blockId: registerExtraBlock(bare, like, formatMinecraftBlockLabel(bare)), nearest: true };
}

/** The block Cubelight draws a file's block with. */
export function lookOf(blockId: string) {
  const def = VANILLA_BLOCKS[blockId];
  if (!def?.extra) return def?.name ?? blockId;
  return VANILLA_BLOCKS[def.like ?? 'stone_bricks']?.name.split(' / ')[0] ?? 'Stone Bricks';
}

/** Saved builds may hold blocks a file added; register them again after a reload. */
export function ensureBlocks(voxels: { blockId: string }[]) {
  const seen = new Set<string>();
  for (const v of voxels) {
    if (seen.has(v.blockId)) continue;
    seen.add(v.blockId);
    if (!VANILLA_BLOCKS[v.blockId]) resolveBlock(v.blockId);
  }
}

/** The palette entry Cubelight writes for one of its own blocks. */
function paletteEntryFor(blockId: string): PaletteEntry {
  const def = VANILLA_BLOCKS[blockId];
  const java = def?.mcId ?? `minecraft:${blockId}`;
  const exact = resolveBlock(java).blockId === blockId;
  if (exact && !def?.bedrock) return java;
  return { java, ...(def?.bedrock ? { bedrock: `minecraft:${def.bedrock}` } : {}), ...(exact ? {} : { look: blockId }) };
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

/** Takes what a person pastes (often inside a ```json fence) and returns the JSON text. */
export function unwrapPaste(text: string): string {
  let t = text.replace(/^﻿/, '').trim();
  const fence = t.match(/```(?:json|jsonc)?\s*\n([\s\S]*?)\n?```/i);
  if (fence) t = fence[1].trim();
  // Text before or after the object, like "Here is your file:".
  const start = t.search(/[{[]/);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (start > 0 || (end >= 0 && end < t.length - 1)) t = t.slice(Math.max(0, start), end + 1);
  return t;
}

function lineCol(text: string, pos: number) {
  const before = text.slice(0, pos);
  const line = before.split('\n').length;
  const col = pos - before.lastIndexOf('\n');
  return { line, col };
}

function parseJson(text: string): { value?: unknown; error?: string; fixed?: boolean } {
  try {
    return { value: JSON.parse(text) };
  } catch (first) {
    // Assistants often leave a comma before } or ]. Try once without them.
    const relaxed = text.replace(/,(\s*[}\]])/g, '$1');
    if (relaxed !== text) {
      try {
        return { value: JSON.parse(relaxed), fixed: true };
      } catch {
        /* report the first error */
      }
    }
    const msg = first instanceof Error ? first.message : String(first);
    const pos = Number(msg.match(/position (\d+)/)?.[1]);
    const lc = msg.match(/line (\d+) column (\d+)/);
    const where = lc ? ` (line ${lc[1]}, column ${lc[2]})` : Number.isFinite(pos) ? (() => {
      const { line, col } = lineCol(text, pos);
      return ` (line ${line}, column ${col})`;
    })() : '';
    if (/Unexpected end/i.test(msg)) return { error: `The text ends too soon${where}: the file was cut off. Copy the whole file, up to its last }.` };
    return { error: `This isn't valid JSON${where}. ${msg.replace(/^JSON\.parse: |^Unexpected token/, 'Unexpected').replace(/ in JSON at position \d+.*$/, '')}.` };
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isCoord = (v: unknown): v is Coord => Array.isArray(v) && v.length === 3 && v.every(isInt);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : undefined);
const quote = (s: string) => `“${s.length > 40 ? `${s.slice(0, 38)}…` : s}”`;

const BUILD_KEYS = new Set([
  '$schema', 'format', 'version', 'type', 'title', 'tagline', 'author', 'style', 'difficulty', 'time', 'size', 'survival', 'editions', 'palette', 'phases', 'steps',
]);
const STEP_KEYS = new Set(['name', 'title', 'phase', 'about', 'tip', 'helper', 'instructions', 'place']);
const OP_KEYS = new Set(['fill', 'block', 'from', 'to', 'at', 'walls', 'note', 'facing']);
const PACK_KEYS = new Set(['$schema', 'format', 'version', 'type', 'title', 'tagline', 'author', 'builds']);
const ITEM_KEYS = new Set(['at', 'turn', 'build', 'library']);

/** Reads a Cubelight file (or an older Cubelight export) from text. */
export function readCubelightText(text: string, opts: ReadOptions = {}): ReadResult {
  const body = unwrapPaste(text);
  if (!body) return { ok: false, errors: ['There’s nothing to read. Paste the whole file, starting with {.'] };
  const parsed = parseJson(body);
  if (parsed.error) return { ok: false, errors: [parsed.error] };
  const result = readCubelightValue(parsed.value, opts);
  if (result.ok && parsed.fixed) result.warnings.unshift('Removed a comma before a closing } or ]; the rest read fine.');
  return result;
}

export function readCubelightValue(value: unknown, opts: ReadOptions = {}): ReadResult {
  const newId = opts.newId ?? (() => `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  if (!isObj(value)) return { ok: false, errors: ['The file must be one JSON object, starting with { and ending with }.'] };

  // Files Cubelight wrote before version 1: steps plus a list of every block.
  if (value.format === undefined && Array.isArray(value.voxels) && Array.isArray(value.steps)) return readLegacy(value, newId);

  const errors: string[] = [];
  if (value.format !== FORMAT_NAME) errors.push(`“format” must be "cubelight"${value.format === undefined ? '; it’s missing' : `, not ${JSON.stringify(value.format)}`}.`);
  if (value.version !== FORMAT_VERSION) {
    if (isInt(value.version) && value.version > FORMAT_VERSION) {
      return { ok: false, errors: [`This file is version ${value.version}; this copy of Cubelight reads version ${FORMAT_VERSION}. Update Cubelight, or ask for a version 1 file.`] };
    }
    errors.push(`“version” must be 1${value.version === undefined ? '; it’s missing' : `, not ${JSON.stringify(value.version)}`}.`);
  }
  const type = value.type ?? (Array.isArray(value.builds) ? 'pack' : 'build');
  if (type !== 'build' && type !== 'pack') errors.push(`“type” must be "build" or "pack", not ${JSON.stringify(value.type)}.`);
  if (errors.length) return { ok: false, errors };

  if (type === 'pack') return readPack(value, opts, newId);
  const warnings: string[] = [];
  const build = readBuildBody(value, '', warnings, errors, newId(), BUILD_KEYS);
  if (!build || errors.length) return { ok: false, errors: errors.slice(0, 12) };
  return { ok: true, kind: 'build', build, warnings };
}

function unknownKeys(o: Record<string, unknown>, allowed: Set<string>, where: string, warnings: string[]) {
  const extra = Object.keys(o).filter((k) => !allowed.has(k));
  if (extra.length) warnings.push(`${where}Ignored ${extra.map((k) => `“${k}”`).join(', ')}: not part of the format.`);
}

/** One build's fields (top level of a build file, or "build" inside a pack). */
function readBuildBody(
  o: Record<string, unknown>,
  prefix: string,
  warnings: string[],
  errors: string[],
  id: string,
  allowed: Set<string>
): SerializedCustomProject | null {
  unknownKeys(o, allowed, prefix, warnings);
  const title = str(o.title);
  if (!title) errors.push(`${prefix}“title” is missing: give the build a name.`);
  else if (title.length > 120) errors.push(`${prefix}“title” is ${title.length} characters; keep it under 120.`);

  // Palette
  const palette = new Map<string, string>();
  const nearest: string[] = [];
  if (!isObj(o.palette)) {
    errors.push(`${prefix}“palette” is missing. It names each block once, like "palette": { "S": "minecraft:stone_bricks" }.`);
  } else {
    const keys = Object.keys(o.palette);
    if (keys.length === 0) errors.push(`${prefix}“palette” is empty: add at least one block.`);
    if (keys.length > MAX_PALETTE) errors.push(`${prefix}“palette” has ${keys.length} blocks; the limit is ${MAX_PALETTE}.`);
    for (const key of keys.slice(0, MAX_PALETTE)) {
      const entry = o.palette[key];
      const where = `${prefix}Palette ${quote(key)}: `;
      if (key === 'air') {
        errors.push(`${where}“air” is built in (it removes blocks); don’t define it.`);
        continue;
      }
      if (!/^[A-Za-z0-9_]{1,32}$/.test(key)) {
        errors.push(`${where}keys use letters, digits and _ only (up to 32), like "S" or "oak_log".`);
        continue;
      }
      let java: string | undefined;
      let look: string | undefined;
      if (typeof entry === 'string') java = entry;
      else if (isObj(entry)) {
        java = str(entry.java);
        look = str(entry.look);
        if (entry.bedrock !== undefined && (typeof entry.bedrock !== 'string' || !ID_PATTERN.test(entry.bedrock.trim().toLowerCase()))) {
          errors.push(`${where}“bedrock” must be a block id like "minecraft:grass_block".`);
        }
        if (look && !VANILLA_BLOCKS[look]) warnings.push(`${where}“look” ${quote(look)} isn’t one of Cubelight’s blocks, so it was left out.`);
        if (look && !VANILLA_BLOCKS[look]) look = undefined;
      }
      if (!java) {
        errors.push(`${where}give a Minecraft block id, like "minecraft:stone_bricks", or { "java": "minecraft:stone_bricks" }.`);
        continue;
      }
      if (!ID_PATTERN.test(java.toLowerCase())) {
        errors.push(`${where}${quote(java)} isn’t a Minecraft block id. Ids are lowercase with underscores, like "minecraft:oak_planks".`);
        continue;
      }
      const r = resolveBlock(java, look);
      if (r.blockId === null) palette.set(key, 'air');
      else {
        palette.set(key, r.blockId);
        if (r.nearest) nearest.push(`${VANILLA_BLOCKS[r.blockId].name} (like ${lookOf(r.blockId)})`);
      }
    }
  }
  if (nearest.length) {
    warnings.push(
      `${prefix}${nearest.length === 1 ? 'One block has' : `${nearest.length} blocks have`} no picture in Cubelight yet, so the 3D view draws ${nearest.length === 1 ? 'it' : 'them'} like the nearest one; Materials and export keep the real ${nearest.length === 1 ? 'name' : 'names'}: ${nearest.slice(0, 6).join(', ')}${nearest.length > 6 ? '…' : ''}.`
    );
  }

  // Phases
  const phaseTitles = new Map<number, string>();
  if (o.phases !== undefined) {
    if (!Array.isArray(o.phases)) errors.push(`${prefix}“phases” must be a list, like [{ "id": 1, "title": "Base and walls" }].`);
    else
      o.phases.forEach((p, i) => {
        if (!isObj(p) || !isInt(p.id) || !str(p.title)) errors.push(`${prefix}Phase ${i + 1}: needs a whole-number “id” and a “title”.`);
        else phaseTitles.set(p.id, str(p.title)!);
      });
  }

  // Steps
  if (!Array.isArray(o.steps) || o.steps.length === 0) {
    errors.push(`${prefix}“steps” is missing or empty: a build needs at least one step.`);
    return null;
  }
  if (o.steps.length > MAX_STEPS) errors.push(`${prefix}“steps” has ${o.steps.length} steps; the limit is ${MAX_STEPS}.`);
  if (errors.length) return null;

  const cells = new Map<string, Voxel>();
  let work = 0;
  const steps: SerializedCustomProject['steps'] = [];
  const stepText: { s: Record<string, unknown>; name: string }[] = [];

  o.steps.slice(0, MAX_STEPS).forEach((raw, si) => {
    const stepId = si + 1;
    if (!isObj(raw)) {
      errors.push(`${prefix}Step ${stepId}: must be an object with “name” and “place”.`);
      return;
    }
    const name = str(raw.name) || str(raw.title);
    const label = `${prefix}Step ${stepId}${name ? ` ${quote(name)}` : ''}`;
    unknownKeys(raw, STEP_KEYS, `${label}: `, warnings);
    if (!name) errors.push(`${label}: “name” is missing (2–4 words, like "Stone footing").`);
    if (raw.phase !== undefined && !isInt(raw.phase)) errors.push(`${label}: “phase” must be a whole number.`);
    if (!Array.isArray(raw.place) || raw.place.length === 0) {
      errors.push(`${label}: “place” is missing or empty: list the boxes and blocks this step places.`);
      return;
    }
    if (raw.place.length > MAX_PLACE) errors.push(`${label}: “place” has ${raw.place.length} entries; the limit is ${MAX_PLACE}. Use fill boxes for runs of blocks.`);
    stepText.push({ s: raw, name: name ?? `Step ${stepId}` });

    raw.place.slice(0, MAX_PLACE).forEach((op, oi) => {
      if (errors.length > 12) return;
      const at = `${label}, place ${oi + 1}`;
      if (!isObj(op)) {
        errors.push(`${at}: must be an object like { "fill": "S", "from": [0,0,0], "to": [4,0,4] }.`);
        return;
      }
      unknownKeys(op, OP_KEYS, `${at}: `, warnings);
      const isFill = op.fill !== undefined;
      const isBlock = op.block !== undefined;
      if (isFill === isBlock) {
        errors.push(`${at}: give either “fill” (a box from → to) or “block” (single blocks at), not ${isFill ? 'both' : 'neither'}.`);
        return;
      }
      const key = String(isFill ? op.fill : op.block);
      const blockId = key === 'air' ? 'air' : palette.get(key);
      if (!blockId) {
        errors.push(`${at}: ${quote(key)} isn’t in the palette. Add it to “palette”, or use one of: ${Array.from(palette.keys()).slice(0, 10).join(', ')}${palette.size > 10 ? ` and ${palette.size - 10} more` : ''}.`);
        return;
      }
      if (op.facing !== undefined && op.facing !== 'x' && op.facing !== 'z') errors.push(`${at}: “facing” must be "x" or "z".`);
      if (op.note !== undefined && typeof op.note !== 'string') errors.push(`${at}: “note” must be text.`);
      const note = typeof op.note === 'string' && op.note.trim() ? op.note.trim() : undefined;
      const facing = op.facing === 'x' || op.facing === 'z' ? op.facing : undefined;
      const put = (x: number, y: number, z: number) => {
        const k = `${x},${y},${z}`;
        if (blockId === 'air') cells.delete(k);
        else {
          const v: Voxel = { x, y, z, blockId, stepId };
          if (note) v.label = note;
          if (facing) v.facing = facing;
          cells.delete(k); // keep insertion order = placing order
          cells.set(k, v);
        }
      };
      const inRange = (c: Coord, field: string) => {
        if (Math.abs(c[0]) > XZ_LIMIT || Math.abs(c[2]) > XZ_LIMIT || c[1] < Y_MIN || c[1] > Y_MAX) {
          errors.push(`${at}: “${field}” ${JSON.stringify(c)} is too far out. X and Z stay within ±${XZ_LIMIT}, Y within ${Y_MIN}..${Y_MAX}.`);
          return false;
        }
        return true;
      };

      if (isFill) {
        if (!isCoord(op.from)) return void errors.push(`${at}: “from” must be three whole numbers [x, y, z], like [0, 1, 0].`);
        if (!isCoord(op.to)) return void errors.push(`${at}: “to” must be three whole numbers [x, y, z], like [6, 4, 6].`);
        if (op.walls !== undefined && typeof op.walls !== 'boolean') return void errors.push(`${at}: “walls” must be true or false.`);
        if (!inRange(op.from, 'from') || !inRange(op.to, 'to')) return;
        const [x1, x2] = [Math.min(op.from[0], op.to[0]), Math.max(op.from[0], op.to[0])];
        const [y1, y2] = [Math.min(op.from[1], op.to[1]), Math.max(op.from[1], op.to[1])];
        const [z1, z2] = [Math.min(op.from[2], op.to[2]), Math.max(op.from[2], op.to[2])];
        const volume = (x2 - x1 + 1) * (y2 - y1 + 1) * (z2 - z1 + 1);
        work += volume;
        if (work > MAX_WORK) {
          errors.push(`${at}: this box is ${x2 - x1 + 1} × ${y2 - y1 + 1} × ${z2 - z1 + 1} (${volume.toLocaleString('en')} blocks), far past the ${FILE_BLOCK_CAP.toLocaleString('en')}-block limit. Check “from” and “to”, and use "walls": true for hollow rooms.`);
          return;
        }
        for (let y = y1; y <= y2; y++)
          for (let x = x1; x <= x2; x++)
            for (let z = z1; z <= z2; z++) if (!op.walls || x === x1 || x === x2 || z === z1 || z === z2) put(x, y, z);
      } else {
        const list: unknown[] = isCoord(op.at) ? [op.at] : Array.isArray(op.at) ? op.at : [];
        if (list.length === 0) return void errors.push(`${at}: “at” must be [x, y, z] or a list of them, like [[0,1,0],[2,1,0]].`);
        for (let i = 0; i < list.length; i++) {
          const c = list[i];
          if (!isCoord(c)) return void errors.push(`${at}: “at” item ${i + 1} must be three whole numbers [x, y, z]; got ${JSON.stringify(c)?.slice(0, 40)}.`);
          if (!inRange(c, 'at')) return;
          work += 1;
          put(c[0], c[1], c[2]);
        }
      }
    });
  });
  if (errors.length) return null;

  const voxels = Array.from(cells.values()).sort((a, b) => a.stepId - b.stepId);
  if (voxels.length === 0) {
    errors.push(`${prefix}The steps place no blocks.`);
    return null;
  }
  if (voxels.length > FILE_BLOCK_CAP) {
    errors.push(`${prefix}This build has ${voxels.length.toLocaleString('en')} blocks once its boxes are filled; Cubelight takes up to ${FILE_BLOCK_CAP.toLocaleString('en')}. Make rooms hollow with "walls": true, or split it into a pack.`);
    return null;
  }

  // Step text: what the file says, or plain text from the blocks.
  const byStep = new Map<number, Voxel[]>();
  for (const v of voxels) byStep.set(v.stepId, [...(byStep.get(v.stepId) ?? []), v]);
  const total = stepText.length;
  stepText.forEach(({ s, name }, i) => {
    const id = i + 1;
    const vs = byStep.get(id) ?? [];
    if (vs.length === 0) warnings.push(`${prefix}Step ${id} ${quote(name)} places no blocks (later steps replaced or removed them all).`);
    const b = bounds(vs);
    const coords = vs.length ? `X ${b.x1}..${b.x2} · Z ${b.z1}..${b.z2} · Y ${b.y1 === b.y2 ? b.y1 : `${b.y1}–${b.y2}`}` : '';
    const top = topBlocks(vs);
    const phase = isInt(s.phase) ? s.phase : phaseTitles.size ? Math.min(...phaseTitles.keys()) : i < total / 2 || total === 1 ? 1 : 2;
    const instructions = Array.isArray(s.instructions)
      ? s.instructions
          .filter(isObj)
          .map((ins) => ({ title: String(ins.title ?? '').trim(), detail: String(ins.detail ?? '').trim(), coords: String(ins.coords ?? coords).trim() }))
          .filter((ins) => ins.title)
      : [];
    steps.push({
      id,
      phase,
      stageNumber: id,
      shortLabel: name,
      title: str(s.title) || name,
      subtitle: str(s.about) ?? (vs.length ? `Place ${vs.length} blocks: ${top.slice(0, 3).map((t) => `${t.count} ${t.name.toLowerCase()}`).join(', ')}.` : ''),
      kidJob: str(s.helper) ?? '',
      symmetryTip: str(s.tip) ?? (vs.length ? `Everything in this step sits inside X ${b.x1}..${b.x2} and Z ${b.z1}..${b.z2}.` : ''),
      instructions: s.instructions !== undefined ? instructions : top.slice(0, 3).map((t) => ({ title: `Place ${t.count} ${t.name.toLowerCase()}`, detail: '', coords })),
    });
  });

  const phaseIds = Array.from(new Set(steps.map((s) => s.phase))).sort((a, b) => a - b);
  for (const pid of phaseIds) if (phaseTitles.size && !phaseTitles.has(pid)) warnings.push(`${prefix}Steps use phase ${pid}, which isn’t in “phases”; it’s called “Phase ${pid}”.`);
  const phases: PhaseDef[] = phaseIds.map((pid) => {
    const ps = steps.filter((s) => s.phase === pid);
    return {
      id: pid,
      title: phaseTitles.get(pid) ?? `Phase ${pid}`,
      stageRange: ps.length > 1 ? `Steps ${ps[0].stageNumber}–${ps[ps.length - 1].stageNumber}` : `Step ${ps[0]?.stageNumber}`,
    };
  });

  // Size: worked out from the blocks; a stated size only gets a note when it differs.
  const all = bounds(voxels);
  const real = { width: all.x2 - all.x1 + 1, length: all.z2 - all.z1 + 1, height: all.y2 - all.y1 + 1 };
  if (isObj(o.size)) {
    const s = o.size;
    if (s.width !== real.width || s.length !== real.length || s.height !== real.height) {
      warnings.push(`${prefix}“size” says ${s.width} × ${s.length} × ${s.height}; the blocks span ${real.width} × ${real.length} × ${real.height}, which Cubelight uses.`);
    }
  }

  const difficulty = (['Starter', 'Intermediate', 'Masterpiece'] as const).includes(o.difficulty as ProjectDifficulty)
    ? (o.difficulty as ProjectDifficulty)
    : difficultyFor(voxels.length);
  if (o.difficulty !== undefined && difficulty !== o.difficulty) warnings.push(`${prefix}“difficulty” must be Starter, Intermediate or Masterpiece; used ${difficulty}.`);

  const meta: BuildMeta = {};
  if (str(o.author)) meta.author = str(o.author);
  if (str(o.style)) meta.style = str(o.style);
  if (typeof o.survival === 'boolean') meta.survival = o.survival;
  if (Array.isArray(o.editions)) {
    const eds = o.editions.filter((e): e is 'java' | 'bedrock' => e === 'java' || e === 'bedrock');
    if (eds.length !== o.editions.length) warnings.push(`${prefix}“editions” takes "java" and "bedrock" only.`);
    if (eds.length) meta.editions = eds;
  }

  return {
    id,
    title: title!,
    tagline: str(o.tagline) ?? '',
    difficulty,
    estimatedTime: str(o.time) || `${estimateMinutes(voxels.length)} min`,
    phases,
    steps,
    voxels,
    ...(Object.keys(meta).length ? { meta } : {}),
  };
}

function readPack(o: Record<string, unknown>, opts: ReadOptions, newId: () => string): ReadResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  unknownKeys(o, PACK_KEYS, '', warnings);
  const title = str(o.title);
  if (!title) errors.push('“title” is missing: give the pack a name.');
  if (!Array.isArray(o.builds) || o.builds.length === 0) {
    errors.push('“builds” is missing or empty: a pack needs at least one build, like { "at": [0,0,0], "build": { … } }.');
    return { ok: false, errors };
  }
  if (o.builds.length > PACK_BUILD_CAP) errors.push(`“builds” has ${o.builds.length} builds; a pack takes up to ${PACK_BUILD_CAP}.`);
  const items: ReadPackItem[] = [];
  const boxes: { name: string; b: ReturnType<typeof bounds> }[] = [];
  let blocks = 0;
  o.builds.slice(0, PACK_BUILD_CAP).forEach((raw, i) => {
    const n = i + 1;
    if (!isObj(raw)) return void errors.push(`Build ${n}: must be an object with “at” and either “build” or “library”.`);
    const name = isObj(raw.build) ? str(raw.build.title) : str(raw.library);
    const label = `Build ${n}${name ? ` ${quote(name)}` : ''}`;
    unknownKeys(raw, ITEM_KEYS, `${label}: `, warnings);
    if (!isCoord(raw.at)) return void errors.push(`${label}: “at” must be three whole numbers [x, y, z]: where the build’s 0,0,0 goes in the Megabuild.`);
    const turn = raw.turn === undefined ? 0 : raw.turn;
    if (turn !== 0 && turn !== 90 && turn !== 180 && turn !== 270) return void errors.push(`${label}: “turn” must be 0, 90, 180 or 270.`);
    if ((raw.build === undefined) === (raw.library === undefined)) {
      return void errors.push(`${label}: give either “build” (the build itself) or “library” (a library build’s id), not ${raw.build ? 'both' : 'neither'}.`);
    }
    let voxels: Voxel[] = [];
    if (raw.library !== undefined) {
      const id = String(raw.library);
      const lib = opts.library?.get(id);
      if (!lib) {
        const known = opts.library ? Array.from(opts.library.keys()).join(', ') : '';
        return void errors.push(`${label}: “library” ${quote(id)} isn’t a Cubelight library build.${known ? ` Library ids: ${known}.` : ''}`);
      }
      voxels = lib.buildVoxels();
      items.push({ at: raw.at, turn, source: { kind: 'library', id } });
    } else {
      if (!isObj(raw.build)) return void errors.push(`${label}: “build” must be an object with “title”, “palette” and “steps”.`);
      const before = errors.length;
      const b = readBuildBody(raw.build, `${label}: `, warnings, errors, newId(), BUILD_KEYS);
      if (!b || errors.length > before) return;
      voxels = b.voxels;
      items.push({ at: raw.at, turn, source: { kind: 'inline', build: b } });
    }
    blocks += voxels.length;
    boxes.push({ name: label, b: bounds(placeVoxels(voxels, raw.at, turn, 0)) });
  });
  if (blocks > PACK_BLOCK_CAP) errors.push(`The Megabuild has ${blocks.toLocaleString('en')} blocks; a pack takes up to ${PACK_BLOCK_CAP.toLocaleString('en')}.`);
  if (errors.length) return { ok: false, errors: errors.slice(0, 12) };
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b;
      const c = boxes[j].b;
      if (a.x1 <= c.x2 && c.x1 <= a.x2 && a.z1 <= c.z2 && c.z1 <= a.z2 && a.y1 <= c.y2 && c.y1 <= a.y2) {
        warnings.push(`${boxes[i].name} and ${boxes[j].name} overlap; where they share a spot, the later build wins.`);
      }
    }
  return { ok: true, kind: 'pack', pack: { title: title!, tagline: str(o.tagline) ?? '', author: str(o.author), items }, warnings, blocks };
}

function readLegacy(o: Record<string, unknown>, newId: () => string): ReadResult {
  const raw = o as unknown as SerializedCustomProject;
  if (raw.steps.length === 0) return { ok: false, errors: ['This older Cubelight file has no steps.'] };
  const bad = raw.voxels.findIndex((v) => !isObj(v) || !isInt(v.x) || !isInt(v.y) || !isInt(v.z) || typeof v.blockId !== 'string');
  if (bad >= 0) return { ok: false, errors: [`This older Cubelight file has a broken block (number ${bad + 1} in “voxels”).`] };
  if (raw.voxels.length > FILE_BLOCK_CAP) return { ok: false, errors: [`This file has ${raw.voxels.length.toLocaleString('en')} blocks; Cubelight takes up to ${FILE_BLOCK_CAP.toLocaleString('en')}.`] };
  const { ai: _ai, origin: _o, ...rest } = raw;
  return {
    ok: true,
    kind: 'build',
    legacy: true,
    build: { ...rest, id: newId(), title: raw.title || 'Untitled build', voxels: raw.voxels.map((v) => (VANILLA_BLOCKS[v.blockId] ? v : { ...v, blockId: resolveBlock(v.blockId).blockId ?? 'stone_bricks' })) },
    warnings: ['This is an older Cubelight file. It reads fine; export it again to get the new format.'],
  };
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------

export function bounds(vs: { x: number; y: number; z: number }[]) {
  let x1 = Infinity, y1 = Infinity, z1 = Infinity, x2 = -Infinity, y2 = -Infinity, z2 = -Infinity;
  for (const v of vs) {
    if (v.x < x1) x1 = v.x;
    if (v.x > x2) x2 = v.x;
    if (v.y < y1) y1 = v.y;
    if (v.y > y2) y2 = v.y;
    if (v.z < z1) z1 = v.z;
    if (v.z > z2) z2 = v.z;
  }
  if (!vs.length) x1 = y1 = z1 = x2 = y2 = z2 = 0;
  return { x1, y1, z1, x2, y2, z2 };
}

function topBlocks(vs: Voxel[]) {
  const counts = new Map<string, number>();
  for (const v of vs) counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({ id, name: VANILLA_BLOCKS[id]?.name ?? id, count }));
}

/** Same blocks, last one wins at a spot: what the app draws. */
export function dedupeVoxels(voxels: Voxel[]): Voxel[] {
  const m = new Map<string, Voxel>();
  for (const v of voxels) {
    const k = `${v.x},${v.y},${v.z}`;
    m.delete(k);
    m.set(k, v);
  }
  return Array.from(m.values());
}

/**
 * Packs one group of blocks (same block, step, note and facing) into boxes:
 * grow along X, then Z, then Y while every cell is there.
 */
function boxesOf(cells: Voxel[]): { from: Coord; to: Coord }[] {
  const has = new Set(cells.map((v) => `${v.x},${v.y},${v.z}`));
  const used = new Set<string>();
  const sorted = [...cells].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  const out: { from: Coord; to: Coord }[] = [];
  const free = (x: number, y: number, z: number) => {
    const k = `${x},${y},${z}`;
    return has.has(k) && !used.has(k);
  };
  for (const c of sorted) {
    if (used.has(`${c.x},${c.y},${c.z}`)) continue;
    let x2 = c.x;
    while (free(x2 + 1, c.y, c.z)) x2++;
    let z2 = c.z;
    const rowFree = (z: number, y: number) => {
      for (let x = c.x; x <= x2; x++) if (!free(x, y, z)) return false;
      return true;
    };
    while (rowFree(z2 + 1, c.y)) z2++;
    let y2 = c.y;
    const slabFree = (y: number) => {
      for (let z = c.z; z <= z2; z++) if (!rowFree(z, y)) return false;
      return true;
    };
    while (slabFree(y2 + 1)) y2++;
    for (let y = c.y; y <= y2; y++) for (let z = c.z; z <= z2; z++) for (let x = c.x; x <= x2; x++) used.add(`${x},${y},${z}`);
    out.push({ from: [c.x, c.y, c.z], to: [x2, y2, z2] });
  }
  return out;
}

/** A build as a version 1 file body (no format/version/type). */
export function buildBodyFrom(project: BuildProject, voxels: Voxel[], meta: BuildMeta = {}): BuildBody {
  const cells = dedupeVoxels(voxels);
  const stepIndex = new Map(project.steps.map((s, i) => [s.id, i]));

  // Group by step, block, note and facing; order groups bottom-up so the file
  // reads in building order and the same build always writes the same file.
  const groups = new Map<string, { si: number; blockId: string; note: string; facing: string; low: number; vs: Voxel[] }>();
  for (const v of cells) {
    const si = stepIndex.get(v.stepId);
    if (si === undefined) continue;
    const g = `${si}\u0000${v.blockId}\u0000${v.label ?? ''}\u0000${v.facing ?? ''}`;
    let grp = groups.get(g);
    if (!grp) groups.set(g, (grp = { si, blockId: v.blockId, note: v.label ?? '', facing: v.facing ?? '', low: v.y, vs: [] }));
    grp.vs.push(v);
    if (v.y < grp.low) grp.low = v.y;
  }
  const ordered = Array.from(groups.values()).sort(
    (a, b) => a.si - b.si || a.low - b.low || a.blockId.localeCompare(b.blockId) || a.note.localeCompare(b.note) || a.facing.localeCompare(b.facing)
  );
  const palette: Record<string, PaletteEntry> = {};
  for (const g of ordered) if (!(g.blockId in palette)) palette[g.blockId] = paletteEntryFor(g.blockId);

  const placeByStep: PlaceOp[][] = project.steps.map(() => []);
  for (const g of ordered) {
    const extra = { ...(g.note ? { note: g.note } : {}), ...(g.facing ? { facing: g.facing as 'x' | 'z' } : {}) };
    const singles: Coord[] = [];
    for (const b of boxesOf(g.vs)) {
      if (b.from.every((n, i) => n === b.to[i])) singles.push(b.from);
      else placeByStep[g.si].push({ fill: g.blockId, from: b.from, to: b.to, ...extra });
    }
    if (singles.length) placeByStep[g.si].push({ block: g.blockId, at: singles.length === 1 ? singles[0] : singles, ...extra });
  }

  const b = bounds(cells);
  const steps: FileStep[] = project.steps.map((s, i) => ({
    name: s.shortLabel,
    ...(s.title && s.title !== s.shortLabel ? { title: s.title } : {}),
    phase: s.phase,
    ...(s.subtitle ? { about: s.subtitle } : {}),
    ...(s.symmetryTip ? { tip: s.symmetryTip } : {}),
    ...(s.kidJob ? { helper: s.kidJob } : {}),
    instructions: s.instructions.map((ins) => ({ title: ins.title, ...(ins.detail ? { detail: ins.detail } : {}), ...(ins.coords ? { coords: ins.coords } : {}) })),
    place: placeByStep[i],
  }));
  const usedPhases = new Set(project.steps.map((s) => s.phase));
  return {
    title: project.title,
    ...(project.tagline ? { tagline: project.tagline } : {}),
    ...(meta.author ? { author: meta.author } : {}),
    ...(meta.style ? { style: meta.style } : {}),
    difficulty: project.difficulty,
    ...(project.estimatedTime ? { time: project.estimatedTime } : {}),
    size: { width: b.x2 - b.x1 + 1, length: b.z2 - b.z1 + 1, height: b.y2 - b.y1 + 1 },
    ...(meta.survival !== undefined ? { survival: meta.survival } : {}),
    ...(meta.editions?.length ? { editions: meta.editions } : {}),
    palette,
    phases: project.phases.filter((p) => usedPhases.has(p.id)).map((p) => ({ id: p.id, title: p.title })),
    steps,
  };
}

/** Where the format is explained. The schema's $id names it but doesn't load, so files don't carry "$schema". */
export const FORMAT_PAGE = 'https://cubelight.app/pages/format';

export function buildFileFrom(project: BuildProject, voxels: Voxel[], meta?: BuildMeta): BuildFile {
  return { format: 'cubelight', version: 1, type: 'build', ...buildBodyFrom(project, voxels, meta) };
}

/** One line for short things: a placement, a coordinate, a size, a phase. */
function inline(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(inline).join(', ')}]`;
  if (v && typeof v === 'object') {
    const parts = Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`);
    return `{ ${parts.join(', ')} }`;
  }
  return JSON.stringify(v);
}

const INLINE_KEYS = new Set(['size', 'editions', 'at', 'from', 'to']);

function pretty(v: unknown, pad: string, key: string): string {
  if (INLINE_KEYS.has(key)) return inline(v);
  const inner = `${pad}  `;
  if (Array.isArray(v)) {
    if (v.length === 0) return '[]';
    // Placements and phases: one per line.
    if (key === 'place' || key === 'phases') return `[\n${v.map((x) => inner + inline(x)).join(',\n')}\n${pad}]`;
    return `[\n${v.map((x) => inner + pretty(x, inner, '')).join(',\n')}\n${pad}]`;
  }
  if (v && typeof v === 'object') {
    const entries = Object.entries(v).filter(([, x]) => x !== undefined);
    if (entries.length === 0) return '{}';
    // Palette: one block per line, even when it has a Bedrock id or a look.
    if (key === 'palette') return `{\n${entries.map(([k, x]) => `${inner}${JSON.stringify(k)}: ${inline(x)}`).join(',\n')}\n${pad}}`;
    return `{\n${entries.map(([k, x]) => `${inner}${JSON.stringify(k)}: ${pretty(x, inner, k)}`).join(',\n')}\n${pad}}`;
  }
  return JSON.stringify(v);
}

/** Writes a file as text: one placement per line, so it reads step by step. */
export function stringifyCubelight(file: BuildFile | PackFile): string {
  return `${pretty(file, '', '')}\n`;
}

export function fileNameFor(title: string) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'build';
  return `${slug}${FILE_EXTENSION}`;
}

// ---------------------------------------------------------------------------
// Packs: the Megabuild
// ---------------------------------------------------------------------------

/** A build's blocks turned (clockwise, seen from above) around its own 0,0 and moved to `at`. */
export function placeVoxels(voxels: Voxel[], at: Coord, turn: Turn, stepId: number, label?: string): Voxel[] {
  return voxels.map((v) => {
    let x = v.x;
    let z = v.z;
    if (turn === 90) [x, z] = [-v.z, v.x];
    else if (turn === 180) [x, z] = [-v.x, -v.z];
    else if (turn === 270) [x, z] = [v.z, -v.x];
    const facing = v.facing && (turn === 90 || turn === 270) ? (v.facing === 'x' ? 'z' : 'x') : v.facing;
    const out: Voxel = { x: x + at[0], y: v.y + at[1], z: z + at[2], blockId: v.blockId, stepId: stepId || v.stepId };
    const l = label ?? v.label;
    if (l) out.label = l;
    if (facing) out.facing = facing;
    return out;
  });
}

export interface PackMember {
  title: string;
  voxels: Voxel[];
  at: Coord;
  turn: Turn;
}

/** Every build of a pack in one set of blocks; each build is one "step" so the 3D view can light it. */
export function assembleMegabuild(members: PackMember[]): Voxel[] {
  return dedupeVoxels(members.flatMap((m, i) => placeVoxels(m.voxels, m.at, m.turn, i + 1, m.title)));
}

/** Where a new build goes: beside the others along X, with a gap. */
export function nextSpot(members: PackMember[], voxels: Voxel[], gap = 4): Coord {
  if (members.length === 0) return [0, 0, 0];
  const all = bounds(assembleMegabuild(members));
  const own = bounds(voxels);
  return [all.x2 + gap - own.x1, 0, Math.round((all.z1 + all.z2) / 2 - (own.z1 + own.z2) / 2)];
}
