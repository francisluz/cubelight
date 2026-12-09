import { VANILLA_BLOCKS } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { AiGeneratedManualPayload } from '../utils/schematicParser';
import type { SerializedCustomProject } from '../types/project';
import { projectFromManual, digestsFromVoxels } from '../utils/importManual';
import { writeManual, type ManualStyle } from './ai';
import { generateJson } from './gemini';
import { AI_CONCURRENCY, settleLimited } from './pool';

/**
 * Describe it: the model doesn't list blocks. It returns a small plan of
 * shapes (box, cylinder, roof, stairs, fill), each with a block and a step.
 * The app turns the plan into blocks, checks the size cap and the block list,
 * then the manual writer names the phases and writes the step text.
 * "Change something" sends the plan plus the request back and makes a new version.
 */

export type ShapeKind = 'box' | 'cylinder' | 'roof' | 'stairs' | 'fill';

export interface Shape {
  kind: ShapeKind;
  block: string;
  step: number;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  length: number;
  hollow?: boolean;
  axis?: 'x' | 'z';
  note?: string;
}

export interface PlanLayout {
  /** Footprint along X and Z, and the height in layers. */
  width: number;
  length: number;
  height: number;
  /** One sentence on where the main parts sit, shared by every step's call. */
  notes: string;
}

export interface BuildPlan {
  title: string;
  tagline: string;
  steps: {
    step: number;
    name: string;
    phase?: number;
    parts?: string;
    /** This step's shapes or text couldn't be made; the build keeps it and offers a retry. */
    failed?: 'shapes' | 'text';
  }[];
  phases?: { id: number; title: string }[];
  layout?: PlanLayout;
  shapes: Shape[];
  suggestions?: string[];
}

export type SizeChoice = 'small' | 'medium' | 'large';
export const SIZES: Record<SizeChoice, { label: string; span: number; height: number }> = {
  small: { label: 'Small · ~15 × 15', span: 15, height: 16 },
  medium: { label: 'Medium · ~30 × 30', span: 30, height: 24 },
  large: { label: 'Large · ~50 × 50', span: 50, height: 32 },
};
export const STYLES = ['Cottage', 'Japanese', 'Medieval', 'Modern', 'Fantasy', 'Underwater'] as const;

/** About an afternoon's build for a family. */
export const BLOCK_CAP = 4000;
const MAX_SHAPES = 32;

/** Rare, far-away or decorative-only blocks left out of "easy to get in survival". */
const HARD_IN_SURVIVAL = new Set([
  'gold_block',
  'diamond_block',
  'emerald_block',
  'amethyst_block',
  'end_rod',
  'purpur_block',
  'prismarine_bricks',
  'sea_lantern',
  'smooth_quartz',
  'glowstone',
  'oxidized_copper',
]);
/** Never offered: not placeable as blocks. */
const NEVER = new Set(['koi_orange', 'koi_gold']);

export function allowedBlocks(survival: boolean): string[] {
  return Object.keys(VANILLA_BLOCKS).filter((id) => !NEVER.has(id) && !VANILLA_BLOCKS[id].extra && !VANILLA_BLOCKS[id].generated && !(survival && HARD_IN_SURVIVAL.has(id)));
}

const MAX_STEPS = 6;
const SHAPES_PER_STEP = 8;

/** Call 1: the outline. Small, so it answers in a few seconds. */
const OUTLINE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING', description: '2–4 word name.' },
    tagline: { type: 'STRING', description: 'One plain sentence.' },
    layout: {
      type: 'OBJECT',
      properties: {
        width: { type: 'INTEGER', description: 'Footprint along X.' },
        length: { type: 'INTEGER', description: 'Footprint along Z.' },
        height: { type: 'INTEGER', description: 'Layers tall, roof included.' },
        notes: { type: 'STRING', description: 'Where the main parts sit: floor at Y 1, walls up to Y n, roof from Y m, door on the -Z side…' },
      },
      required: ['width', 'length', 'height', 'notes'],
    },
    phases: {
      type: 'ARRAY',
      description: '2 or 3 named phases, like "Phase 1 · Base and walls".',
      items: { type: 'OBJECT', properties: { id: { type: 'INTEGER' }, title: { type: 'STRING' } }, required: ['id', 'title'] },
    },
    steps: {
      type: 'ARRAY',
      description: `3 to ${MAX_STEPS} build steps, bottom to top, in the order a player builds.`,
      items: {
        type: 'OBJECT',
        properties: {
          step: { type: 'INTEGER' },
          phase: { type: 'INTEGER' },
          name: { type: 'STRING', description: '2–4 words, e.g. "Stone footing".' },
          parts: { type: 'STRING', description: 'What this step builds, with blocks and rough coordinates.' },
        },
        required: ['step', 'phase', 'name', 'parts'],
      },
    },
    suggestions: {
      type: 'ARRAY',
      description: 'Four short changes the builder might ask for next, 2–4 words each, e.g. "Add a bridge".',
      items: { type: 'STRING' },
    },
  },
  required: ['title', 'tagline', 'layout', 'phases', 'steps', 'suggestions'],
};

/** Calls 2…n, in parallel: one step's shapes. */
function shapesSchema(blocks: string[]) {
  const int = { type: 'INTEGER' };
  return {
    type: 'OBJECT',
    properties: {
      shapes: {
        type: 'ARRAY',
        description: `At most ${SHAPES_PER_STEP} shapes for this step. Later shapes replace earlier blocks where they overlap (windows, doors, trim).`,
        items: {
          type: 'OBJECT',
          properties: {
            kind: { type: 'STRING', enum: ['box', 'cylinder', 'roof', 'stairs', 'fill'] },
            block: { type: 'STRING', enum: blocks },
            x: { type: 'INTEGER', description: 'Lowest X corner.' },
            y: { type: 'INTEGER', description: 'Bottom layer; the ground is Y 0.' },
            z: { type: 'INTEGER', description: 'Lowest Z corner.' },
            width: { type: 'INTEGER', description: 'Size along X.' },
            height: { type: 'INTEGER', description: 'Layers tall.' },
            length: { type: 'INTEGER', description: 'Size along Z.' },
            hollow: { type: 'BOOLEAN', description: 'box and cylinder: walls only.' },
            axis: { type: 'STRING', enum: ['x', 'z'], description: 'roof: ridge direction. stairs: the direction they climb.' },
          },
          required: ['kind', 'block', 'x', 'y', 'z', 'width', 'height', 'length'],
        },
      },
    },
    required: ['shapes'],
  };
}
const SHAPE_RULES = [
  'Shapes:',
  '- fill: a solid block of width × height × length.',
  '- box: like fill; hollow: true keeps only the four walls (no floor or ceiling).',
  '- cylinder: an upright cylinder inside the width × length footprint; hollow: true keeps the ring.',
  '- roof: a gable roof over the footprint from layer y, rising one layer per block inward from both eaves, up to height layers; axis is the ridge direction. Gable ends are closed.',
  '- stairs: a solid staircase, one block higher each block along axis, width wide, length long, at most height tall.',
  'Coordinates: the ground is Y 0 and the build is centred on X 0, Z 0. Use whole numbers.',
  'Build bottom to top. Put floors, walls, roof and details in separate steps. Leave door and window openings by placing door or glass shapes after the walls.',
];

function planSystem(opts: DescribeOptions) {
  const size = SIZES[opts.size];
  return [
    'You design small Minecraft builds for Cubelight, an app that turns them into step-by-step manuals a family can follow.',
    'Return only JSON that matches the schema: a plan of simple shapes, not a list of blocks.',
    `The build fits in about ${size.span} × ${size.span} blocks and at most ${size.height} layers, and uses no more than about ${BLOCK_CAP} blocks in all: prefer hollow walls to solid ones.`,
    opts.survival ? 'Use only blocks that are easy to get in survival (the block list is already limited to them).' : '',
    opts.bothEditions ? 'It must build the same way in Java and Bedrock: no redstone, no command blocks.' : '',
    ...SHAPE_RULES,
    'Plain words in names. No brand names.',
  ]
    .filter(Boolean)
    .join('\n');
}

export interface DescribeOptions {
  idea: string;
  size: SizeChoice;
  style?: string;
  survival: boolean;
  bothEditions: boolean;
}

/** Turns a plan into blocks: later shapes win where they overlap, everything is clamped to the size, capped at BLOCK_CAP. */
export function voxelize(plan: BuildPlan, size: SizeChoice, survival: boolean): { voxels: Voxel[]; trimmed: number } {
  const span = SIZES[size].span;
  const half = Math.ceil(span / 2) + 3;
  const maxY = SIZES[size].height + 4;
  const allowed = new Set(allowedBlocks(survival));
  const cells = new Map<string, Voxel>();
  const stepIds = new Set(plan.steps.map((s) => s.step));
  const fallbackStep = Math.min(...Array.from(stepIds), 1);

  const put = (x: number, y: number, z: number, s: Shape) => {
    if (Math.abs(x) > half || Math.abs(z) > half || y < 0 || y > maxY) return;
    const blockId = allowed.has(s.block) ? s.block : 'stone_bricks';
    cells.set(`${x},${y},${z}`, { x, y, z, blockId, stepId: stepIds.has(s.step) ? s.step : fallbackStep, label: s.note });
  };

  for (const raw of plan.shapes.slice(0, MAX_SHAPES * 2)) {
    const s = {
      ...raw,
      x: Math.round(raw.x),
      y: Math.max(0, Math.round(raw.y)),
      z: Math.round(raw.z),
      width: Math.max(1, Math.min(span + 4, Math.round(raw.width))),
      height: Math.max(1, Math.min(maxY, Math.round(raw.height))),
      length: Math.max(1, Math.min(span + 4, Math.round(raw.length))),
    };
    const x1 = s.x + s.width - 1;
    const z1 = s.z + s.length - 1;
    if (s.kind === 'fill' || (s.kind === 'box' && !s.hollow)) {
      for (let y = s.y; y < s.y + s.height; y++) for (let x = s.x; x <= x1; x++) for (let z = s.z; z <= z1; z++) put(x, y, z, s);
    } else if (s.kind === 'box') {
      for (let y = s.y; y < s.y + s.height; y++)
        for (let x = s.x; x <= x1; x++) for (let z = s.z; z <= z1; z++) if (x === s.x || x === x1 || z === s.z || z === z1) put(x, y, z, s);
    } else if (s.kind === 'cylinder') {
      const cx = s.x + (s.width - 1) / 2;
      const cz = s.z + (s.length - 1) / 2;
      const rx = s.width / 2;
      const rz = s.length / 2;
      const inside = (x: number, z: number) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 <= 1.0001;
      for (let y = s.y; y < s.y + s.height; y++)
        for (let x = s.x; x <= x1; x++)
          for (let z = s.z; z <= z1; z++) {
            if (!inside(x, z)) continue;
            const edge = !inside(x + 1, z) || !inside(x - 1, z) || !inside(x, z + 1) || !inside(x, z - 1);
            if (!s.hollow || edge) put(x, y, z, s);
          }
    } else if (s.kind === 'roof') {
      const ridgeX = s.axis ? s.axis === 'x' : s.width >= s.length;
      const across = ridgeX ? s.length : s.width;
      for (let i = 0; i < s.height; i++) {
        const lo = i;
        const hi = across - 1 - i;
        if (lo > hi) break;
        const top = i === s.height - 1 || hi - lo <= 1;
        const y = s.y + i;
        for (let a = lo; a <= hi; a++) {
          const slope = a === lo || a === hi;
          for (let b = 0; b < (ridgeX ? s.width : s.length); b++) {
            const gable = b === 0 || b === (ridgeX ? s.width : s.length) - 1;
            if (!(slope || top || gable)) continue;
            if (ridgeX) put(s.x + b, y, s.z + a, s);
            else put(s.x + a, y, s.z + b, s);
          }
        }
      }
    } else if (s.kind === 'stairs') {
      const alongX = (s.axis ?? 'z') === 'x';
      const run = alongX ? s.width : s.length;
      const wide = alongX ? s.length : s.width;
      for (let i = 0; i < run; i++) {
        const h = Math.min(i + 1, s.height);
        for (let k = 0; k < wide; k++)
          for (let y = s.y; y < s.y + h; y++) {
            if (alongX) put(s.x + i, y, s.z + k, s);
            else put(s.x + k, y, s.z + i, s);
          }
      }
    }
  }

  // Order by step, then bottom to top, and keep the first BLOCK_CAP.
  const all = Array.from(cells.values()).sort((a, b) => a.stepId - b.stepId || a.y - b.y);
  const voxels = all.slice(0, BLOCK_CAP);
  return { voxels, trimmed: all.length - voxels.length };
}

type Outline = Omit<BuildPlan, 'shapes'>;

/** One step's shapes, laid out against the shared layout. */
async function stepShapes(prompt: string, outline: Outline, st: BuildPlan['steps'][number], opts: DescribeOptions): Promise<Shape[]> {
  const r = await generateJson<{ shapes: Omit<Shape, 'step'>[] }>({
    system: planSystem(opts),
    prompt: [
      prompt,
      `The plan: ${JSON.stringify({ title: outline.title, layout: outline.layout, steps: outline.steps.map((s) => ({ step: s.step, name: s.name, parts: s.parts })) })}`,
      `Now give only the shapes for step ${st.step}, "${st.name}": ${st.parts ?? ''}`,
      'Use the layout so this step lines up with the others.',
    ].join('\n\n'),
    schema: shapesSchema(allowedBlocks(opts.survival)),
    temperature: 0.6,
    maxOutputTokens: 4000,
  });
  const shapes = (r.shapes ?? []).slice(0, SHAPES_PER_STEP).map((sh) => ({ ...sh, step: st.step }) as Shape);
  if (shapes.length === 0) throw new Error('no shapes');
  return shapes;
}

/**
 * The plan in two stages so every call stays inside entry.fetch's 15 s: an
 * outline (name, layout, named steps and phases), then each step's shapes,
 * two at a time, all sharing the same layout so the parts line up. A step
 * whose shapes still fail after a retry is kept, marked, and can be retried
 * later; only an outline failure, or every step failing, loses the build.
 */
async function planFrom(prompt: string, opts: DescribeOptions, onStatus: Progress): Promise<BuildPlan> {
  const outline = await generateJson<Outline>({
    system: planSystem(opts),
    prompt: `${prompt}\n\nFirst, outline the build: its name, layout, phases and steps. Don't list shapes yet.`,
    schema: OUTLINE_SCHEMA,
    temperature: 0.8,
    maxOutputTokens: 4000,
  }, 3);
  if (!Array.isArray(outline?.steps) || outline.steps.length === 0) {
    throw new Error('The AI sent back an empty plan. Try again, or say a little more about the build.');
  }
  const steps = outline.steps.slice(0, MAX_STEPS).sort((a, b) => a.step - b.step);
  const sized = { ...outline, steps };
  let done = 0;
  onStatus(`Placing the blocks: step 1 of ${steps.length}…`);
  const results = await settleLimited(steps, AI_CONCURRENCY, async (st) => {
    const shapes = await stepShapes(prompt, sized, st, opts);
    done += 1;
    onStatus(`Placing the blocks: ${done} of ${steps.length} steps…`);
    return shapes;
  });
  // A second pass, one at a time, for steps that still have no shapes: busy
  // moments on Vertex pass quickly, and a missing step is worse than a slower build.
  for (let i = 0; i < steps.length; i++) {
    if (results[i].ok) continue;
    onStatus(`Placing the blocks: trying “${steps[i].name}” again…`);
    try {
      results[i] = { ok: true, value: await stepShapes(prompt, sized, steps[i], opts) };
    } catch (error) {
      results[i] = { ok: false, error };
    }
  }
  if (results.every((r) => !r.ok)) throw new Error('The AI is busy right now and couldn’t plan any step. Try again in a minute.');
  return {
    ...sized,
    steps: steps.map((st, i) => (results[i].ok ? st : { ...st, failed: 'shapes' as const })),
    shapes: results.flatMap((r) => (r.ok ? r.value : [])),
  };
}

export interface AiVersion {
  label: string;
  plan: BuildPlan;
  manual: AiGeneratedManualPayload;
  createdAt: number;
  trimmed?: number;
}

export interface AiMeta {
  idea: string;
  options: DescribeOptions;
  versions: AiVersion[];
  current: number;
}

export type Progress = (status: string) => void;

function fallbackOf(plan: BuildPlan) {
  return new Map(plan.steps.map((s) => [s.step, { name: s.name, parts: s.parts }]));
}

async function versionFrom(plan: BuildPlan, opts: DescribeOptions, label: string, style: ManualStyle, onStatus: Progress, request?: string) {
  const { voxels, trimmed } = voxelize(plan, opts.size, opts.survival);
  if (voxels.length === 0) throw new Error("The plan didn't place any blocks. Try again.");
  const names = new Map(plan.steps.map((s) => [s.step, s.name]));
  const digests = digestsFromVoxels(voxels, names);
  onStatus('Writing the steps…');
  const phaseOf = new Map(plan.steps.map((s) => [s.step, s.phase ?? 1]));
  const manual = await writeManual({
    outline: plan.phases?.length
      ? {
          title: plan.title,
          tagline: plan.tagline,
          phases: plan.phases,
          steps: digests.map((d) => ({ id: d.id, phase: phaseOf.get(d.id) ?? 1, shortLabel: names.get(d.id) ?? `Step ${d.id}` })),
        }
      : undefined,
    fileName: plan.title,
    format: 'Described with AI',
    customTitle: plan.title,
    idea: request ? `${opts.idea}\nThen: ${request}` : opts.idea,
    dimensions: dims(voxels),
    totalBlocks: voxels.length,
    paletteSummary: palette(voxels),
    manualStyle: style,
    steps: digests,
  }, (n, total) => onStatus(`Writing the steps: ${n} of ${total}…`)).catch(() => null);
  // Text that couldn't be written: keep the step with its plan name and description.
  const failedText = new Set(manual ? manual.failedSteps ?? [] : digests.map((d) => d.id));
  const marked: BuildPlan = {
    ...plan,
    steps: plan.steps.map((s) => (s.failed || !failedText.has(s.step) ? s : { ...s, failed: 'text' as const })),
  };
  const written = manual ?? {
    title: plan.title,
    tagline: plan.tagline,
    difficulty: '',
    estimatedTime: '',
    phases: (plan.phases ?? []).map((p) => ({ ...p, stageRange: '' })),
    steps: [],
  };
  const { failedSteps: _f, ...clean } = written as typeof written & { failedSteps?: number[] };
  const version: AiVersion = { label, plan: marked, manual: { ...clean, title: plan.title }, createdAt: Date.now(), trimmed };
  return { version, voxels, digests };
}

function dims(voxels: Voxel[]) {
  const xs = voxels.map((v) => v.x);
  const ys = voxels.map((v) => v.y);
  const zs = voxels.map((v) => v.z);
  return {
    width: Math.max(...xs) - Math.min(...xs) + 1,
    height: Math.max(...ys) - Math.min(...ys) + 1,
    length: Math.max(...zs) - Math.min(...zs) + 1,
  };
}

function palette(voxels: Voxel[]) {
  const c = new Map<string, number>();
  for (const v of voxels) c.set(v.blockId, (c.get(v.blockId) ?? 0) + 1);
  return Array.from(c.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({ name: VANILLA_BLOCKS[id]?.name ?? id, mcId: VANILLA_BLOCKS[id]?.mcId ?? id, count }));
}

export type AiProject = SerializedCustomProject & { ai: AiMeta };

/** Rebuilds the project's blocks and steps from one of its versions. */
export function projectAtVersion(base: AiProject, index: number): AiProject {
  const v = base.ai.versions[index];
  const { voxels } = voxelize(v.plan, base.ai.options.size, base.ai.options.survival);
  const digests = digestsFromVoxels(voxels, new Map(v.plan.steps.map((s) => [s.step, s.name])));
  const built = projectFromManual(v.manual, digests, voxels, base.id, fallbackOf(v.plan));
  return { ...built, origin: 'ai', ai: { ...base.ai, current: index } };
}

/** New manual from an idea: plan, blocks, then step text. */
export async function describeBuild(opts: DescribeOptions, onStatus: Progress): Promise<AiProject> {
  onStatus('Planning the shapes…');
  const prompt = [
    `Idea: ${opts.idea}`,
    opts.style ? `Style: ${opts.style}` : '',
    `Size: ${SIZES[opts.size].label}`,
  ]
    .filter(Boolean)
    .join('\n');
  const plan = await planFrom(prompt, opts, onStatus);
  const style: ManualStyle = /kid|child|son|daughter|year-old|family/i.test(opts.idea) ? 'beginner-coop' : 'survival';
  const { version, voxels, digests } = await versionFrom(plan, opts, 'first try', style, onStatus);
  const id = `ai-${Date.now()}`;
  const project = projectFromManual(version.manual, digests, voxels, id, fallbackOf(version.plan));
  return { ...project, origin: 'ai', ai: { idea: opts.idea, options: opts, versions: [version], current: 0 } };
}

/** "Change something": the current plan plus the request makes a new version. */
export async function changeBuild(base: AiProject, request: string, onStatus: Progress): Promise<AiProject> {
  onStatus('Changing the plan…');
  const current = base.ai.versions[base.ai.current];
  const plan = await planFrom(
    [
      `The builder's idea: ${base.ai.idea}`,
      `The current plan: ${JSON.stringify({ title: current.plan.title, steps: current.plan.steps, shapes: current.plan.shapes })}`,
      `Change it: ${request}`,
      'Return the whole new plan. Keep what the builder did not ask to change.',
    ].join('\n\n'),
    base.ai.options,
    onStatus
  );
  const style: ManualStyle = /kid|child|son|daughter|year-old|family/i.test(base.ai.idea) ? 'beginner-coop' : 'survival';
  const label = request.length > 22 ? `${request.slice(0, 20).trim()}…` : request;
  const { version } = await versionFrom(plan, base.ai.options, label.toLowerCase(), style, onStatus, request);
  const next: AiProject = { ...base, ai: { ...base.ai, versions: [...base.ai.versions, version] } };
  return projectAtVersion(next, next.ai.versions.length - 1);
}

/** Steps of the current version that couldn't be made (no blocks, or plain text only). */
export function failedSteps(base: AiProject) {
  return base.ai.versions[base.ai.current]?.plan.steps.filter((s) => s.failed) ?? [];
}

/**
 * Retries one step that failed: its shapes (then its text), or only its text.
 * Updates the current version in place; it isn't a new version.
 */
export async function retryStep(base: AiProject, step: number, onStatus: Progress): Promise<AiProject> {
  const index = base.ai.current;
  const v = base.ai.versions[index];
  const st = v.plan.steps.find((s) => s.step === step);
  if (!st?.failed) return base;
  const opts = base.ai.options;
  const prompt = [`Idea: ${base.ai.idea}`, opts.style ? `Style: ${opts.style}` : '', `Size: ${SIZES[opts.size].label}`].filter(Boolean).join('\n');
  let plan = v.plan;
  if (st.failed === 'shapes') {
    onStatus(`Placing the blocks for “${st.name}”…`);
    const shapes = await stepShapes(prompt, plan, st, opts);
    plan = { ...plan, shapes: [...plan.shapes.filter((s) => s.step !== step), ...shapes] };
  }
  const { voxels } = voxelize(plan, opts.size, opts.survival);
  const names = new Map(plan.steps.map((s) => [s.step, s.name]));
  const digest = digestsFromVoxels(voxels, names).find((d) => d.id === step);
  let manual = v.manual;
  if (digest) {
    onStatus(`Writing “${st.name}”…`);
    const style: ManualStyle = /kid|child|son|daughter|year-old|family/i.test(base.ai.idea) ? 'beginner-coop' : 'survival';
    const written = await writeManual({
      fileName: plan.title,
      format: 'Described with AI',
      customTitle: plan.title,
      idea: base.ai.idea,
      dimensions: dims(voxels),
      totalBlocks: voxels.length,
      paletteSummary: palette(voxels),
      manualStyle: style,
      steps: [digest],
    });
    const t = written.steps.find((s) => s.id === step) ?? written.steps[0];
    if (t?.subtitle) {
      const keepPhase = v.manual.steps.find((s) => s.id === step)?.phase ?? st.phase ?? 1;
      manual = { ...v.manual, steps: [...v.manual.steps.filter((s) => s.id !== step), { ...t, id: step, phase: keepPhase, shortLabel: st.name }] };
    }
  }
  const fixed = manual !== v.manual;
  plan = { ...plan, steps: plan.steps.map((s) => (s.step === step ? { ...s, failed: fixed ? undefined : 'text' } : s)) };
  const versions = base.ai.versions.map((x, i) => (i === index ? { ...x, plan, manual } : x));
  return projectAtVersion({ ...base, ai: { ...base.ai, versions } }, index);
}
