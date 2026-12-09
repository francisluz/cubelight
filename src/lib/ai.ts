import type { AiGeneratedManualPayload } from '../utils/schematicParser';
import { generateJson } from './gemini';
import { AI_CONCURRENCY, settleLimited } from './pool';

export type ManualStyle = 'survival' | 'beginner-coop' | 'technical';

export interface StepDigest {
  id: number;
  suggestedPhase: number;
  yMin: number;
  yMax: number;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  blockCount: number;
  topBlocks: { name: string; mcId: string; count: number }[];
  spatialHints: string[];
  /** A name the step already has (Describe it); the writer keeps it. */
  name?: string;
}

export interface ManualRequest {
  fileName: string;
  format: string;
  author?: string;
  customTitle?: string;
  dimensions: { width: number; height: number; length: number };
  totalBlocks: number;
  paletteSummary: { name: string; mcId: string; count: number }[];
  manualStyle: ManualStyle;
  steps: StepDigest[];
  /** What the visitor asked for (Describe it), so the text can match. */
  idea?: string;
  /** Names, phases and the build's name already decided (Describe it): skips the outline call. */
  outline?: {
    title: string;
    tagline: string;
    phases: { id: number; title: string }[];
    steps: { id: number; phase: number; shortLabel: string }[];
  };
}

const STYLE: Record<ManualStyle, string> = {
  'beginner-coop':
    'Write warm, short instructions for a parent and a young child building together: simple landmarks, one job for the second builder on every step.',
  technical:
    'Write crisp, exact instructions: coordinate offsets, block transitions, efficient survival scaffolding. Few words.',
  survival:
    'Write clear, instruction-manual style survival instructions: logical build order, exact block names and counts, practical alignment tips.',
};

function system(style: ManualStyle) {
  return [
    'You write the step text for Cubelight, an app that turns Minecraft builds into instruction-manual style steps with a 3D view.',
    'You receive a digest of a real build already split into steps: each step has its real X/Y/Z bounds, block counts and block names.',
    'Rules:',
    '1. Return only JSON that matches the schema.',
    '2. Keep every step ID you are given, in order. Do not add or drop steps.',
    '3. Use only the blocks, counts and coordinates in the digest. Never invent blocks that are not in a step.',
    '4. Plain words. No marketing language, no exclamation marks, no brand names.',
    STYLE[style],
  ].join('\n');
}

const INSTRUCTION = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING', description: 'Short imperative, e.g. "Lay the stone ring".' },
    detail: { type: 'STRING', description: 'Which blocks and how many, in one sentence.' },
    coords: { type: 'STRING', description: 'Where, e.g. "X -5..+5 · Z -4..+4 · Y 1–3".' },
  },
  required: ['title', 'detail', 'coords'],
};

const STEP_TEXT = {
  type: 'OBJECT',
  properties: {
    id: { type: 'INTEGER' },
    shortLabel: { type: 'STRING', description: '2–3 word step name for the step list, e.g. "Stone plinth".' },
    title: { type: 'STRING', description: 'Step heading.' },
    subtitle: { type: 'STRING', description: 'One or two sentences: what this step builds.' },
    symmetryTip: { type: 'STRING', description: 'One counting or alignment tip using the real bounds.' },
    kidJob: { type: 'STRING', description: 'A specific job for a second builder on this step.' },
    instructions: { type: 'ARRAY', description: '2 or 3 checklist items.', items: INSTRUCTION },
  },
  required: ['id', 'shortLabel', 'title', 'subtitle', 'symmetryTip', 'kidJob', 'instructions'],
};

const PHASES = {
  type: 'ARRAY',
  description: '2 to 4 named phases that group the steps, in order.',
  items: {
    type: 'OBJECT',
    properties: {
      id: { type: 'INTEGER', description: '1-based.' },
      title: { type: 'STRING', description: 'Like "Phase 1 · Foundation and plinth".' },
      stageRange: { type: 'STRING', description: 'Like "Steps 1–3".' },
    },
    required: ['id', 'title', 'stageRange'],
  },
};

const HEAD = {
  title: { type: 'STRING', description: '2–5 word name for the build.' },
  tagline: { type: 'STRING', description: 'One plain sentence describing the build.' },
  difficulty: { type: 'STRING', enum: ['Starter', 'Intermediate', 'Masterpiece'] },
  estimatedTime: { type: 'STRING', description: 'Survival build time, e.g. "1.5–2 hrs".' },
  phases: PHASES,
};

const FULL_SCHEMA = {
  type: 'OBJECT',
  properties: {
    ...HEAD,
    steps: {
      type: 'ARRAY',
      items: { ...STEP_TEXT, properties: { ...STEP_TEXT.properties, phase: { type: 'INTEGER' } }, required: [...STEP_TEXT.required, 'phase'] },
    },
  },
  required: ['title', 'tagline', 'difficulty', 'estimatedTime', 'phases', 'steps'],
};

const OUTLINE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    ...HEAD,
    steps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { id: { type: 'INTEGER' }, phase: { type: 'INTEGER' }, shortLabel: { type: 'STRING', description: '2–3 word step name.' } },
        required: ['id', 'phase', 'shortLabel'],
      },
    },
  },
  required: ['title', 'tagline', 'difficulty', 'estimatedTime', 'phases', 'steps'],
};

const DETAIL_SCHEMA = { type: 'OBJECT', properties: { steps: { type: 'ARRAY', items: STEP_TEXT } }, required: ['steps'] };

type StepText = AiGeneratedManualPayload['steps'][number];

function context(req: ManualRequest) {
  return {
    fileName: req.fileName,
    format: req.format,
    author: req.author || undefined,
    title: req.customTitle || undefined,
    idea: req.idea || undefined,
    dimensions: req.dimensions,
    totalBlocks: req.totalBlocks,
    topMaterials: req.paletteSummary.slice(0, 14),
  };
}

/** Builds up to this many steps are written in one call. */
const ONE_CALL_STEPS = 2;
/**
 * Larger builds: an outline, then step text in parallel chunks of this size.
 * Two steps take about 6–9 s, inside entry.fetch's 15 s, and a 24-step manual
 * stays at 13 calls, under Entry's 20 a minute per visitor.
 */
const CHUNK = 2;

/**
 * Writes the step names, phases and text for a sliced build. Small builds take
 * one call. Larger ones take an outline call (names and phases) and then the
 * step text in small parallel calls, so every call stays inside Entry's
 * 15-second limit for entry.fetch.
 */
/** A written manual, plus the steps whose text couldn't be written (they keep their names and fall back to plain text). */
export type WrittenManual = AiGeneratedManualPayload & { failedSteps?: number[] };

export async function writeManual(req: ManualRequest, onProgress?: (done: number, total: number) => void): Promise<WrittenManual> {
  if (req.steps.length <= ONE_CALL_STEPS) {
    return generateJson<AiGeneratedManualPayload>({
      system: system(req.manualStyle),
      prompt: `Write the manual for this build.\n\n${JSON.stringify({ ...context(req), steps: req.steps })}`,
      schema: FULL_SCHEMA,
      maxOutputTokens: 4000,
    }, 3);
  }

  type Outline = Omit<AiGeneratedManualPayload, 'steps'> & { steps: { id: number; phase: number; shortLabel: string }[] };
  const given: Outline | null = req.outline
    ? {
        title: req.outline.title,
        tagline: req.outline.tagline,
        difficulty: req.totalBlocks > 3500 ? 'Masterpiece' : req.totalBlocks > 900 ? 'Intermediate' : 'Starter',
        estimatedTime: `${Math.max(20, Math.round(req.totalBlocks / 22))} min`,
        phases: req.outline.phases.map((p) => ({ ...p, stageRange: '' })),
        steps: req.outline.steps,
      }
    : null;
  const outline = given ?? await generateJson<Outline>({
    system: system(req.manualStyle),
    prompt: `Name this build, group its steps into a few phases and name each step (keep any name a step already has). Don't write step text yet.\n\n${JSON.stringify({
      ...context(req),
      steps: req.steps.map((s) => ({ id: s.id, name: s.name, yMin: s.yMin, yMax: s.yMax, blockCount: s.blockCount, topBlocks: s.topBlocks.slice(0, 4), hints: s.spatialHints })),
    })}`,
    schema: OUTLINE_SCHEMA,
    maxOutputTokens: 4000,
  }, 3);
  const named = new Map(outline.steps.map((s) => [s.id, s]));

  const chunks: StepDigest[][] = [];
  for (let i = 0; i < req.steps.length; i += CHUNK) chunks.push(req.steps.slice(i, i + CHUNK));
  let done = 0;
  const results = await settleLimited(chunks, AI_CONCURRENCY, async (chunk) => {
    const r = await generateJson<{ steps: StepText[] }>({
      system: system(req.manualStyle),
      prompt: `Write the step text for these steps of "${outline.title}". Keep the step names given.\n\n${JSON.stringify({
        ...context(req),
        phases: outline.phases,
        steps: chunk.map((s) => ({ ...s, name: named.get(s.id)?.shortLabel, phase: named.get(s.id)?.phase })),
      })}`,
      schema: DETAIL_SCHEMA,
      maxOutputTokens: 4000,
    });
    onProgress?.((done += chunk.length), req.steps.length);
    return r;
  });
  if (results.every((r) => !r.ok)) throw (results[0] as { error: unknown }).error;
  const text = new Map(results.flatMap((r) => (r.ok ? r.value.steps ?? [] : [])).map((s) => [s.id, s]));
  const failedSteps = req.steps.map((s) => s.id).filter((id) => !text.get(id)?.subtitle);
  return {
    failedSteps,
    title: outline.title,
    tagline: outline.tagline,
    difficulty: outline.difficulty,
    estimatedTime: outline.estimatedTime,
    phases: outline.phases,
    steps: req.steps.map((d) => {
      const o = named.get(d.id);
      const t = text.get(d.id);
      return {
        ...(t ?? { title: '', subtitle: '', symmetryTip: '', kidJob: '', instructions: [] }),
        id: d.id,
        phase: o?.phase ?? d.suggestedPhase,
        shortLabel: d.name || o?.shortLabel || t?.shortLabel || `Step ${d.id}`,
      };
    }),
  };
}
