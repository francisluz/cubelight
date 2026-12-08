import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { Button, Eyebrow, Swatch } from '../components/ui';
import { VANILLA_BLOCKS, getBlockSwatchUrl } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { CubelightStore } from '../state/useCubelight';
import type { BuildContext } from './BuildScreen';

/** Squares ticked on the grid stay on this device; whole layers sync with the rest of the progress. */
function usePlacedCells(projectId: string) {
  const key = `cubelight-placed:${projectId}`;
  const [cells, setCells] = useState<Set<string>>(() => {
    try {
      return new Set<string>(JSON.parse(localStorage.getItem(key) ?? '[]'));
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(cells)));
    } catch {
      /* storage full */
    }
  }, [key, cells]);
  return [cells, setCells] as const;
}

const ROSE_GLASS = ['pink_glass', 'light_blue_glass', 'lime_glass', 'orange_glass', 'yellow_glass', 'purple_glass'];

export const LayerGridScreen: React.FC<{
  store: CubelightStore;
  ctx: BuildContext;
  topBar: (right: React.ReactNode) => React.ReactNode;
  phone: boolean;
}> = ({ store, ctx, topBar, phone }) => {
  const { project, voxels, step, stepIndex, progress } = ctx;
  const [ghostBelow, setGhostBelow] = useState(true);
  const [onlyStep, setOnlyStep] = useState(false);
  const [placed, setPlaced] = usePlacedCells(project.id);
  const [selected, setSelected] = useState<Voxel | null>(null);

  const stepLayers = useMemo(() => {
    const counts = new Map<number, number>();
    for (const v of voxels) if (v.stepId === step.id) counts.set(v.y, (counts.get(v.y) ?? 0) + 1);
    return Array.from(counts.entries()).sort((a, b) => a[0] - b[0]);
  }, [voxels, step.id]);

  const [y, setY] = useState<number>(() => stepLayers[0]?.[0] ?? 0);
  useEffect(() => {
    setY(stepLayers[0]?.[0] ?? 0);
    setSelected(null);
  }, [step.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const bounds = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const src = onlyStep ? voxels.filter((v) => v.stepId === step.id) : voxels;
    for (const v of src) {
      minX = Math.min(minX, v.x);
      maxX = Math.max(maxX, v.x);
      minZ = Math.min(minZ, v.z);
      maxZ = Math.max(maxZ, v.z);
    }
    if (!Number.isFinite(minX)) return { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
    return { minX, maxX, minZ, maxZ };
  }, [voxels, onlyStep, step.id]);

  const layer = useMemo(() => {
    const m = new Map<string, Voxel>();
    for (const v of voxels) {
      if (v.y !== y || v.stepId > step.id) continue;
      if (onlyStep && v.stepId !== step.id) continue;
      m.set(`${v.x},${v.z}`, v);
    }
    return m;
  }, [voxels, y, step.id, onlyStep]);

  const below = useMemo(() => {
    const m = new Set<string>();
    if (!ghostBelow) return m;
    for (const v of voxels) if (v.y === y - 1 && v.stepId <= step.id) m.add(`${v.x},${v.z}`);
    return m;
  }, [voxels, y, step.id, ghostBelow]);

  const cellKey = (v: Voxel) => `${v.x},${v.y},${v.z}`;
  const toPlace = useMemo(() => Array.from(layer.values()).filter((v) => v.stepId === step.id), [layer, step.id]);
  const placedCount = toPlace.filter((v) => placed.has(cellKey(v))).length;
  const nextBlock = useMemo(() => {
    const sorted = [...toPlace].sort((a, b) => a.z - b.z || a.x - b.x);
    return sorted.find((v) => !placed.has(cellKey(v))) ?? null;
  }, [toPlace, placed]);

  const layerCounts = useMemo(() => {
    const c = new Map<string, number>();
    for (const v of toPlace) c.set(v.blockId, (c.get(v.blockId) ?? 0) + 1);
    return Array.from(c.entries()).sort((a, b) => b[1] - a[1]);
  }, [toPlace]);

  const layerKey = `${step.id}:${y}`;
  const layerDone = (progress.placedLayers ?? []).includes(layerKey) || (toPlace.length > 0 && placedCount === toPlace.length);

  const toggle = (v: Voxel) => {
    setSelected(v);
    if (v.stepId !== step.id) return;
    setPlaced((prev) => {
      const next = new Set(prev);
      const k = cellKey(v);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const markLayer = () => {
    const all = toPlace.map(cellKey);
    setPlaced((prev) => {
      const next = new Set(prev);
      if (layerDone) all.forEach((k) => next.delete(k));
      else all.forEach((k) => next.add(k));
      return next;
    });
    const has = (progress.placedLayers ?? []).includes(layerKey);
    if (has === layerDone) store.actions.toggleLayerPlaced(project.id, layerKey);
  };

  const cols = bounds.maxX - bounds.minX + 1;
  const rows = bounds.maxZ - bounds.minZ + 1;
  const gridWrap = useRef<HTMLDivElement | null>(null);
  const [cell, setCell] = useState(26);
  useEffect(() => {
    const el = gridWrap.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth - 48;
      const h = el.clientHeight - 48;
      setCell(Math.max(phone ? 14 : 10, Math.min(30, Math.floor(Math.min(w / (cols + 1), phone ? 30 : h / (rows + 1))))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cols, rows, phone]);

  const yIdx = stepLayers.findIndex(([ly]) => ly === y);
  const stepper = (delta: number) => {
    const next = stepLayers[yIdx + delta];
    if (next) setY(next[0]);
    else setY((cur) => cur + delta);
  };

  const sel = selected ?? nextBlock;
  const selDef = sel ? VANILLA_BLOCKS[sel.blockId] : null;
  const selStep = sel ? project.steps.find((s) => s.id === sel.stepId) : null;
  const labelEvery = cell >= 22 ? 1 : cell >= 14 ? 5 : 10;

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink md:h-dvh md:overflow-hidden">
      {topBar(
        <div className="hidden items-center gap-1 md:flex">
          <button
            type="button"
            aria-label="Previous step"
            disabled={stepIndex === 0}
            onClick={() => store.actions.setStep(project.id, project.steps[stepIndex - 1].id)}
            className="grid h-8 w-8 place-items-center rounded-md text-muted hover:text-ink disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-[13px] text-faint">
            Step {step.stageNumber} of {project.steps.length}
          </span>
          <button
            type="button"
            aria-label="Next step"
            disabled={stepIndex >= project.steps.length - 1}
            onClick={() => store.actions.setStep(project.id, project.steps[stepIndex + 1].id)}
            className="grid h-8 w-8 place-items-center rounded-md text-muted hover:text-ink disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className={`no-print shrink-0 border-line bg-panel ${phone ? 'border-b px-4 py-3' : 'cl-scroll w-[200px] overflow-y-auto border-r px-2.5 py-5'}`}>
          <Eyebrow className="px-1.5">Layers in step {step.stageNumber}</Eyebrow>
          <div className={`mt-3 gap-1.5 ${phone ? 'flex overflow-x-auto' : 'flex flex-col'}`}>
            {stepLayers.map(([ly, n]) => {
              const done = (progress.placedLayers ?? []).includes(`${step.id}:${ly}`);
              return (
                <button
                  key={ly}
                  type="button"
                  aria-pressed={ly === y}
                  onClick={() => setY(ly)}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded-[8px] px-3 py-2 font-mono text-[13px] ${
                    ly === y ? 'bg-now/15 font-semibold text-now-light' : 'text-ink hover:bg-raised'
                  }`}
                >
                  <span>Y {ly}</span>
                  <span className={done ? 'text-placed' : 'text-faint'}>{done ? '✓' : n}</span>
                </button>
              );
            })}
            {stepLayers.length === 0 && <p className="m-0 px-1.5 text-[13px] text-muted">This step has no blocks.</p>}
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-3">
              <Button size="sm" className="h-9 w-9 px-0" aria-label="Layer down" onClick={() => stepper(-1)}>
                <Minus className="h-4 w-4" />
              </Button>
              <h1 className="m-0 font-display text-[26px] font-bold tracking-[-0.03em]">Layer Y {y}</h1>
              <Button size="sm" className="h-9 w-9 px-0" aria-label="Layer up" onClick={() => stepper(1)}>
                <Plus className="h-4 w-4" />
              </Button>
              <span className="text-[14px] text-muted">
                {placedCount} of {toPlace.length} placed
              </span>
            </div>
            <div className="flex items-center gap-5 text-[14px]">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" className="cl-check" checked={ghostBelow} onChange={(e) => setGhostBelow(e.target.checked)} />
                Ghost the layer below
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" className="cl-check" checked={onlyStep} onChange={(e) => setOnlyStep(e.target.checked)} />
                Only this step
              </label>
            </div>
          </div>
          <div ref={gridWrap} className="cl-scroll dot-grid min-h-[320px] flex-1 overflow-auto p-6">
            <div
              role="grid"
              aria-label={`Layer Y ${y}, ${cols} by ${rows} squares`}
              className="mx-auto grid w-max"
              style={{ gridTemplateColumns: `${cell}px repeat(${cols}, ${cell}px)`, gap: 1 }}
            >
              <span />
              {Array.from({ length: cols }, (_, i) => {
                const x = bounds.minX + i;
                return (
                  <span key={`cx${x}`} className="text-center font-mono text-[10px] leading-[18px] text-faint">
                    {x % labelEvery === 0 ? x : ''}
                  </span>
                );
              })}
              {Array.from({ length: rows }, (_, r) => {
                const z = bounds.minZ + r;
                return (
                  <React.Fragment key={`r${z}`}>
                    <span className="pr-1 text-right font-mono text-[10px] text-faint" style={{ lineHeight: `${cell}px` }}>
                      {z % labelEvery === 0 ? z : ''}
                    </span>
                    {Array.from({ length: cols }, (_, i) => {
                      const x = bounds.minX + i;
                      const v = layer.get(`${x},${z}`);
                      if (!v) {
                        return (
                          <span
                            key={`${x},${z}`}
                            style={{ width: cell, height: cell }}
                            className={`rounded-[2px] ${below.has(`${x},${z}`) ? 'bg-white/[0.07]' : 'bg-white/[0.015]'}`}
                          />
                        );
                      }
                      const k = cellKey(v);
                      const earlier = v.stepId !== step.id;
                      const isPlaced = placed.has(k);
                      const isNext = nextBlock && cellKey(nextBlock) === k;
                      const def = VANILLA_BLOCKS[v.blockId];
                      return (
                        <button
                          key={k}
                          type="button"
                          title={`${def?.name ?? v.blockId} · X ${v.x} Z ${v.z}`}
                          aria-label={`${def?.name ?? v.blockId} at X ${v.x}, Z ${v.z}${isPlaced ? ', placed' : ''}`}
                          aria-pressed={earlier ? undefined : isPlaced}
                          onClick={() => toggle(v)}
                          onMouseEnter={() => setSelected(v)}
                          style={{
                            width: cell,
                            height: cell,
                            backgroundColor: def?.color ?? '#8B8B94',
                            opacity: earlier ? 0.28 : isPlaced ? 0.35 : 1,
                          }}
                          className={`relative rounded-[2px] ${isNext ? 'outline outline-2 outline-offset-1 outline-now' : ''} ${
                            selected && cellKey(selected) === k ? 'ring-2 ring-white' : ''
                          }`}
                        >
                          {isPlaced && cell >= 16 && <span className="absolute inset-0 grid place-items-center text-[10px] font-bold text-black/70">✓</span>}
                        </button>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13px] text-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[2px] bg-[#F4F4F5]" />To place</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[2px] bg-[#F4F4F5]/35" />Placed (click to undo)</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[2px] bg-white/[0.07]" />Layer below</span>
              <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[2px] outline outline-2 outline-now" />Your next block</span>
            </div>
            <span className="font-mono text-[12px] text-faint">Tap a square as you place it in game</span>
          </div>
        </main>

        <aside className={`no-print flex shrink-0 flex-col border-line bg-panel ${phone ? 'border-t' : 'w-[300px] border-l'}`}>
          <div className="border-b border-line px-[18px] py-5">
            <Eyebrow>{selected ? 'Square' : 'Your next block'}</Eyebrow>
            {sel && selDef ? (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <Swatch src={getBlockSwatchUrl(sel.blockId)} size={40} />
                  <div className="min-w-0">
                    <div className="truncate font-display text-[18px] font-bold">{selDef.name}</div>
                    <div className="truncate font-mono text-[11px] text-faint">{selDef.mcId}</div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[13px]">
                  <span className="rounded-[8px] bg-raised px-2.5 py-2">X {sel.x}</span>
                  <span className="rounded-[8px] bg-raised px-2.5 py-2 text-now-light">Y {sel.y}</span>
                  <span className="rounded-[8px] bg-raised px-2.5 py-2">Z {sel.z}</span>
                </div>
                {selStep && (
                  <p className="m-0 mt-2.5 text-[13px] text-muted">
                    Part of step {selStep.stageNumber} · {selStep.shortLabel}
                  </p>
                )}
              </>
            ) : (
              <p className="m-0 mt-2 text-[14px] text-muted">Every square on this layer is placed.</p>
            )}
          </div>
          <div className="cl-scroll flex-1 overflow-y-auto px-[18px] py-5">
            <Eyebrow>On this layer</Eyebrow>
            <ul className="m-0 mt-3 flex list-none flex-col gap-2.5 p-0">
              {layerCounts.map(([id, n]) => (
                <li key={id} className="flex items-center gap-2.5 text-[14px]">
                  <Swatch src={getBlockSwatchUrl(id)} size={18} />
                  <span className="min-w-0 flex-1 truncate">{VANILLA_BLOCKS[id]?.name ?? id}</span>
                  <span className="font-mono text-[13px] font-semibold">{n}</span>
                </li>
              ))}
            </ul>
            {project.supportsRoseCustomizer && progress.roseOverrides && (
              <div className="mt-6">
                <Eyebrow>Rose window colours</Eyebrow>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(['inner', 'mid', 'outer', 'rim'] as const).map((ring) => (
                    <label key={ring} className="flex flex-col gap-1 text-[12px] capitalize text-muted">
                      {ring}
                      <select
                        value={progress.roseOverrides![ring]}
                        onChange={(e) => store.actions.setRoseOverrides(project.id, { ...progress.roseOverrides!, [ring]: e.target.value })}
                        className="h-8 rounded-[7px] border border-line bg-raised px-2 text-[13px] normal-case text-ink"
                      >
                        {ROSE_GLASS.map((g) => (
                          <option key={g} value={g}>
                            {VANILLA_BLOCKS[g]?.name ?? g}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2.5 border-t border-line p-[18px]">
            <Button variant="placed" size="lg" onClick={markLayer} disabled={toPlace.length === 0}>
              {layerDone ? `Layer Y ${y} placed · undo` : `Mark layer Y ${y} placed`}
            </Button>
            <Button onClick={() => window.print()}>Print this layer</Button>
          </div>
        </aside>
      </div>
    </div>
  );
};
