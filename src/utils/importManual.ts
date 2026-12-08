import type { AiGeneratedManualPayload, ParsedSchematic, SlicedSchematicPlan, StepSpatialDigest } from './schematicParser';
import { VANILLA_BLOCKS } from '../data/blocks';

/** A readable name for a sliced step before any AI writes one. */
export function stepNameFromDigest(d: StepSpatialDigest, index: number, total: number): string {
  const main = d.topBlocks[0]?.name?.toLowerCase();
  const hint = d.spatialHints[0] ?? '';
  let base: string;
  if (index === 0) base = 'Base and footprint';
  else if (/finishing/i.test(hint)) base = 'Lights and finishing';
  else if (/^Upper roof crown/i.test(hint) || index === total - 1) base = 'Roof and top';
  else if (/ground floor/i.test(hint)) base = 'Ground floor walls';
  else base = 'Upper walls';
  return main ? `${base}, ${main}` : base;
}

export function estimateMinutes(blocks: number) {
  return Math.max(20, Math.round(blocks / 22));
}

export function difficultyFor(blocks: number): 'Starter' | 'Intermediate' | 'Masterpiece' {
  return blocks > 3500 ? 'Masterpiece' : blocks > 900 ? 'Intermediate' : 'Starter';
}

/** The manual you get with "Skip AI": layer-by-layer steps written from the real counts and coordinates. */
export function fallbackManual(parsed: ParsedSchematic, plan: SlicedSchematicPlan, title: string, names?: string[]): AiGeneratedManualPayload {
  const total = plan.stepDigests.length;
  const phaseIds = Array.from(new Set(plan.stepDigests.map((d) => d.suggestedPhase))).sort((a, b) => a - b);
  const phaseTitle = (id: number) =>
    ['Phase 1 · Foundation', 'Phase 2 · Main structure', 'Phase 3 · Upper structure and roof', 'Phase 4 · Finishing'][id - 1] ??
    `Phase ${id}`;
  return {
    title,
    tagline: `Imported from ${parsed.fileName}: ${parsed.dimensions.width} × ${parsed.dimensions.length} × ${parsed.dimensions.height} blocks.`,
    difficulty: difficultyFor(parsed.blocks.length),
    estimatedTime: `${estimateMinutes(parsed.blocks.length)} min · Survival`,
    phases: phaseIds.map((id) => {
      const steps = plan.stepDigests.filter((d) => d.suggestedPhase === id);
      return {
        id,
        title: phaseTitle(id),
        stageRange: steps.length > 1 ? `Steps ${steps[0].id}–${steps[steps.length - 1].id}` : `Step ${steps[0]?.id}`,
      };
    }),
    steps: plan.stepDigests.map((d, i) => {
      const name = names?.[i] ?? stepNameFromDigest(d, i, total);
      const coords = `X ${d.xMin}..${d.xMax} · Z ${d.zMin}..${d.zMax} · Y ${d.yMin === d.yMax ? d.yMin : `${d.yMin}–${d.yMax}`}`;
      return {
        id: d.id,
        phase: d.suggestedPhase,
        shortLabel: name.split(',')[0],
        title: name,
        subtitle: `Place ${d.blockCount} blocks on ${d.yMin === d.yMax ? `layer Y ${d.yMin}` : `layers Y ${d.yMin} to ${d.yMax}`}: ${d.topBlocks
          .slice(0, 3)
          .map((b) => `${b.count} ${b.name.toLowerCase()}`)
          .join(', ')}.`,
        symmetryTip: `Everything in this step sits inside X ${d.xMin}..${d.xMax} and Z ${d.zMin}..${d.zMax}. Build one layer at a time from the bottom.`,
        kidJob: 'Hand over the next block and check the corners match the picture.',
        instructions: d.topBlocks.slice(0, 3).map((b) => ({
          title: `Place ${b.count} ${b.name.toLowerCase()}`,
          detail: VANILLA_BLOCKS[b.mcId.replace('minecraft:', '')]?.obtainTip ?? '',
          coords,
        })),
      };
    }),
  };
}
