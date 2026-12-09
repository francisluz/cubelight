import type { AiGeneratedManualPayload, ParsedSchematic, SlicedSchematicPlan, StepSpatialDigest } from './schematicParser';
import { VANILLA_BLOCKS } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { SerializedCustomProject } from '../types/project';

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
          detail: `${b.count} ${b.name.toLowerCase()} on ${d.yMin === d.yMax ? `layer Y ${d.yMin}` : `layers Y ${d.yMin} to ${d.yMax}`}, inside the area below.`,
          coords,
        })),
      };
    }),
  };
}

/** Step digests (bounds, counts, top blocks) from voxels grouped by step, as the manual writer takes them. */
export function digestsFromVoxels(voxels: Voxel[], names?: Map<number, string>): (StepSpatialDigest & { name?: string })[] {
  const byStep = new Map<number, Voxel[]>();
  for (const v of voxels) byStep.set(v.stepId, [...(byStep.get(v.stepId) ?? []), v]);
  const ids = Array.from(byStep.keys()).sort((a, b) => a - b);
  return ids.map((id, i) => {
    const vs = byStep.get(id)!;
    const counts = new Map<string, number>();
    for (const v of vs) counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
    const top = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([bid, count]) => ({ name: VANILLA_BLOCKS[bid]?.name ?? bid, mcId: VANILLA_BLOCKS[bid]?.mcId ?? bid, count }));
    const xs = vs.map((v) => v.x);
    const ys = vs.map((v) => v.y);
    const zs = vs.map((v) => v.z);
    return {
      id,
      suggestedPhase: i < ids.length / 2 ? 1 : 2,
      yMin: Math.min(...ys),
      yMax: Math.max(...ys),
      xMin: Math.min(...xs),
      xMax: Math.max(...xs),
      zMin: Math.min(...zs),
      zMax: Math.max(...zs),
      blockCount: vs.length,
      topBlocks: top,
      spatialHints: names?.get(id) ? [names.get(id)!] : [],
      name: names?.get(id),
    };
  });
}

/** A manual (names, phases, text) plus its blocks, as a saved project. */
export function projectFromManual(
  manual: AiGeneratedManualPayload,
  digests: StepSpatialDigest[],
  voxels: Voxel[],
  id: string,
  /** Name and plain description per step, for steps the AI couldn't write. */
  fallback?: Map<number, { name: string; parts?: string }>
): SerializedCustomProject {
  const text = new Map(manual.steps.map((s) => [s.id, s]));
  const steps = digests.map((d, i) => {
    const t = text.get(d.id);
    const coords = `X ${d.xMin}..${d.xMax} · Z ${d.zMin}..${d.zMax} · Y ${d.yMin === d.yMax ? d.yMin : `${d.yMin}–${d.yMax}`}`;
    return {
      id: d.id,
      phase: t?.phase ?? d.suggestedPhase,
      stageNumber: i + 1,
      shortLabel: t?.shortLabel?.trim() || fallback?.get(d.id)?.name || `Step ${i + 1}`,
      title: t?.title?.trim() || t?.shortLabel || fallback?.get(d.id)?.name || `Step ${i + 1}`,
      subtitle: t?.subtitle?.trim() || fallback?.get(d.id)?.parts || `Place ${d.blockCount} blocks.`,
      symmetryTip: t?.symmetryTip?.trim() || `Everything sits inside X ${d.xMin}..${d.xMax} and Z ${d.zMin}..${d.zMax}.`,
      kidJob: t?.kidJob?.trim() || '',
      instructions: t?.instructions?.length
        ? t.instructions.map((ins) => ({ title: String(ins.title ?? ''), detail: String(ins.detail ?? ''), coords: String(ins.coords || coords) }))
        : d.topBlocks.slice(0, 3).map((b) => ({ title: `Place ${b.count} ${b.name.toLowerCase()}`, detail: '', coords })),
    };
  });
  const phaseIds = Array.from(new Set(steps.map((s) => s.phase))).sort((a, b) => a - b);
  const named = new Map((manual.phases ?? []).map((p) => [p.id, p]));
  const phases = phaseIds.map((pid) => {
    const ps = steps.filter((s) => s.phase === pid);
    return {
      id: pid,
      title: named.get(pid)?.title?.trim() || `Phase ${pid}`,
      stageRange: ps.length > 1 ? `Steps ${ps[0].stageNumber}–${ps[ps.length - 1].stageNumber}` : `Step ${ps[0]?.stageNumber}`,
    };
  });
  return {
    id,
    title: manual.title?.trim() || 'Untitled build',
    tagline: manual.tagline?.trim() || '',
    difficulty: difficultyFor(voxels.length),
    estimatedTime: manual.estimatedTime?.trim() || `${estimateMinutes(voxels.length)} min`,
    phases,
    steps,
    voxels,
    updatedAt: Date.now(),
  };
}
