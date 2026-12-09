import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Minus, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { TopBar } from '../components/shell/TopBar';
import { Dialog } from '../components/shell/Dialog';
import { VoxelStage3D } from '../components/VoxelStage3D';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Button, Eyebrow, Segmented, Swatch } from '../components/ui';
import { VANILLA_BLOCKS, getBlockSwatchUrl, type BlockCategory } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import { hydrateCustomProject } from '../data/projects';
import { writeManual } from '../lib/ai';
import { withAllowance } from '../lib/allowance';
import { AllowanceNote } from '../components/AiKey';
import type { Route } from '../state/router';
import type { SerializedCustomProject } from '../types/project';

type Step = SerializedCustomProject['steps'][number];

export function blankManual(): SerializedCustomProject {
  const voxels: Voxel[] = [];
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) voxels.push({ x, y: 0, z, blockId: 'grass_block', stepId: 1, label: 'Plot' });
  return {
    id: `custom-${Date.now()}`,
    origin: 'editor',
    title: 'Untitled manual',
    tagline: 'A build made in the Cubelight editor.',
    difficulty: 'Starter',
    estimatedTime: '20–30 min',
    phases: [{ id: 1, title: 'Phase 1 · Base', stageRange: 'Step 1' }],
    steps: [
      {
        id: 1,
        phase: 1,
        stageNumber: 1,
        shortLabel: 'Plot',
        title: 'Lay the plot',
        subtitle: 'Flatten a 9 × 9 square of grass to build on.',
        kidJob: 'Count the squares along one side: there should be nine.',
        symmetryTip: 'Start from the centre block at X 0, Z 0.',
        instructions: [{ title: 'Lay the grass plot', detail: '', coords: 'X -4..+4 · Z -4..+4 · Y 0' }],
      },
    ],
    voxels,
  };
}

const CHIPS: ['here' | BlockCategory | 'trim', string][] = [
  ['here', 'In this manual'],
  ['Structure', 'Structure'],
  ['trim', 'Colour'],
  ['Glass', 'Glass'],
  ['Treasure & Light', 'Light'],
  ['Garden', 'Garden'],
  ['Redstone & Tools', 'Redstone'],
];

interface EditorScreenProps {
  initial?: SerializedCustomProject;
  go: (r: Route) => void;
  onSave: (p: SerializedCustomProject) => void;
  onExport: (p: SerializedCustomProject) => void;
  savedNote?: string;
}

export const EditorScreen: React.FC<EditorScreenProps> = ({ initial, go, onSave, onExport, savedNote = 'Saved on this device' }) => {
  const [draft, setDraft] = useState<SerializedCustomProject>(() => (initial ? structuredClone(initial) : blankManual()));
  const [stepId, setStepId] = useState<number>(draft.steps[0]?.id ?? 1);
  const [y, setY] = useState(1);
  const [mode, setMode] = useState<'layer' | '3d'>('layer');
  const [brush, setBrush] = useState('stone_bricks');
  const [erase, setErase] = useState(false);
  const [mirrorX, setMirrorX] = useState(false);
  const [mirrorZ, setMirrorZ] = useState(false);
  const [chip, setChip] = useState<(typeof CHIPS)[number][0]>('here');
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState<{ x: number; z: number } | null>(null);
  const [saved, setSaved] = useState<'saved' | 'saving' | 'idle'>(initial ? 'saved' : 'idle');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const painting = useRef(false);
  const touched = useRef(false);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  // Autosave every change after the first one.
  useEffect(() => {
    if (!touched.current) return;
    setSaved('saving');
    const t = window.setTimeout(() => {
      onSaveRef.current(draft);
      setSaved('saved');
    }, 500);
    return () => window.clearTimeout(t);
  }, [draft]);

  const change = (fn: (d: SerializedCustomProject) => SerializedCustomProject) => {
    touched.current = true;
    setDraft(fn);
  };

  const step = draft.steps.find((s) => s.id === stepId) ?? draft.steps[0];
  const extent = useMemo(() => {
    let m = 6;
    for (const v of draft.voxels) m = Math.max(m, Math.abs(v.x) + 3, Math.abs(v.z) + 3);
    return Math.min(32, m);
  }, [draft.voxels]);
  const range = useMemo(() => Array.from({ length: extent * 2 + 1 }, (_, i) => i - extent), [extent]);

  const layer = useMemo(() => {
    const m = new Map<string, Voxel>();
    for (const v of draft.voxels) if (v.y === y) m.set(`${v.x},${v.z}`, v);
    return m;
  }, [draft.voxels, y]);
  const below = useMemo(() => {
    const m = new Set<string>();
    for (const v of draft.voxels) if (v.y === y - 1) m.add(`${v.x},${v.z}`);
    return m;
  }, [draft.voxels, y]);

  const countByStep = useMemo(() => {
    const m = new Map<number, number>();
    const main = new Map<number, Map<string, number>>();
    for (const v of draft.voxels) {
      m.set(v.stepId, (m.get(v.stepId) ?? 0) + 1);
      const mm = main.get(v.stepId) ?? new Map<string, number>();
      mm.set(v.blockId, (mm.get(v.blockId) ?? 0) + 1);
      main.set(v.stepId, mm);
    }
    const color = new Map<number, string>();
    for (const [sid, mm] of main) {
      const top = Array.from(mm.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (top) color.set(sid, VANILLA_BLOCKS[top]?.color ?? '#8B8B94');
    }
    return { count: m, color };
  }, [draft.voxels]);

  const paint = (x: number, z: number) => {
    const points = new Set<string>([`${x},${z}`]);
    if (mirrorX) points.add(`${-x},${z}`);
    if (mirrorZ) points.add(`${x},${-z}`);
    if (mirrorX && mirrorZ) points.add(`${-x},${-z}`);
    change((d) => {
      const keys = new Set(Array.from(points).map((p) => `${p},${y}`));
      const kept = d.voxels.filter((v) => !keys.has(`${v.x},${v.z},${v.y}`));
      if (erase) return { ...d, voxels: kept };
      const added = Array.from(points).map((p) => {
        const [px, pz] = p.split(',').map(Number);
        return { x: px, y, z: pz, blockId: brush, stepId: step.id, label: step.shortLabel } as Voxel;
      });
      return { ...d, voxels: [...kept, ...added] };
    });
  };

  const updateStep = (patch: Partial<Step>) => change((d) => ({ ...d, steps: d.steps.map((s) => (s.id === step.id ? { ...s, ...patch } : s)) }));

  const addStep = () => {
    const id = Math.max(0, ...draft.steps.map((s) => s.id)) + 1;
    const phase = draft.steps[draft.steps.length - 1]?.phase ?? 1;
    change((d) => ({
      ...d,
      steps: [
        ...d.steps,
        {
          id,
          phase,
          stageNumber: d.steps.length + 1,
          shortLabel: `Step ${d.steps.length + 1}`,
          title: `Step ${d.steps.length + 1}`,
          subtitle: 'What to build in this step.',
          kidJob: '',
          symmetryTip: '',
          instructions: [],
        },
      ],
    }));
    setStepId(id);
  };

  const deleteStep = (id: number) => {
    if (draft.steps.length <= 1) return;
    const fallback = draft.steps.find((s) => s.id !== id)!.id;
    change((d) => ({
      ...d,
      steps: d.steps.filter((s) => s.id !== id).map((s, i) => ({ ...s, stageNumber: i + 1 })),
      voxels: d.voxels.map((v) => (v.stepId === id ? { ...v, stepId: fallback } : v)),
    }));
    if (stepId === id) setStepId(fallback);
  };

  const splitByLayer = () => {
    const ys = Array.from(new Set(draft.voxels.map((v) => v.y))).sort((a, b) => a - b);
    if (ys.length === 0) return;
    if (!window.confirm(`Make one step for each of the ${ys.length} layers? Step names and text will be reset.`)) return;
    change((d) => ({
      ...d,
      phases: [{ id: 1, title: 'Phase 1 · Layer by layer', stageRange: `Steps 1–${ys.length}` }],
      steps: ys.map((ly, i) => ({
        id: i + 1,
        phase: 1,
        stageNumber: i + 1,
        shortLabel: `Layer Y ${ly}`,
        title: `Layer Y ${ly}`,
        subtitle: `Place every block on layer Y ${ly}.`,
        kidJob: '',
        symmetryTip: '',
        instructions: [],
      })),
      voxels: d.voxels.map((v) => ({ ...v, stepId: ys.indexOf(v.y) + 1 })),
    }));
    setStepId(1);
  };

  const writeStepText = async () => {
    const vs = draft.voxels.filter((v) => v.stepId === step.id);
    if (vs.length === 0) {
      setAiError('Paint some blocks into this step first.');
      return;
    }
    setAiBusy(true);
    setAiError(null);
    try {
      const counts = new Map<string, number>();
      for (const v of vs) counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
      const top = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([id, count]) => ({ name: VANILLA_BLOCKS[id]?.name ?? id, mcId: VANILLA_BLOCKS[id]?.mcId ?? id, count }));
      const xs = vs.map((v) => v.x);
      const ys = vs.map((v) => v.y);
      const zs = vs.map((v) => v.z);
      const manual = await withAllowance(() => writeManual({
        fileName: draft.title,
        format: 'Cubelight editor',
        customTitle: draft.title,
        dimensions: { width: extent * 2 + 1, height: Math.max(...ys) + 1, length: extent * 2 + 1 },
        totalBlocks: draft.voxels.length,
        paletteSummary: top.slice(0, 10),
        manualStyle: 'survival',
        steps: [
          {
            id: step.id,
            suggestedPhase: step.phase,
            yMin: Math.min(...ys),
            yMax: Math.max(...ys),
            xMin: Math.min(...xs),
            xMax: Math.max(...xs),
            zMin: Math.min(...zs),
            zMax: Math.max(...zs),
            blockCount: vs.length,
            topBlocks: top.slice(0, 6),
            spatialHints: [step.shortLabel],
          },
        ],
      }));
      const s = manual.steps.find((m) => m.id === step.id) ?? manual.steps[0];
      if (s) {
        updateStep({
          shortLabel: s.shortLabel || step.shortLabel,
          title: s.title || step.title,
          subtitle: s.subtitle || step.subtitle,
          kidJob: s.kidJob || step.kidJob,
          symmetryTip: s.symmetryTip || step.symmetryTip,
          instructions: s.instructions?.length ? s.instructions : step.instructions,
        });
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "The step text couldn't be written.");
    } finally {
      setAiBusy(false);
    }
  };

  const palette = useMemo(() => {
    const q = query.trim().toLowerCase();
    const here = new Set(draft.voxels.map((v) => v.blockId));
    return Object.values(VANILLA_BLOCKS).filter((b) => {
      if (q) return b.name.toLowerCase().includes(q) || b.mcId.includes(q);
      if (chip === 'here') return here.has(b.id);
      // The full Minecraft list is there to search; the chips show Cubelight's own picks.
      if (b.extra || (b.generated && chip !== 'Redstone & Tools')) return false;
      if (chip === 'trim') return b.category === 'Pastel Trim' || b.category === 'Rainbow Wool';
      return b.category === chip;
    }).slice(0, 240);
  }, [query, chip, draft.voxels]);

  const preview = useMemo(() => (mode === '3d' ? hydrateCustomProject(draft, 99) : null), [mode, draft]);
  const cell = extent > 20 ? 16 : extent > 12 ? 22 : 30;
  const phases = draft.phases?.length ? draft.phases : [{ id: 1, title: 'Phase 1', stageRange: '' }];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bedrock text-ink">
      <TopBar
        onHome={() => go({ name: 'library' })}
        crumbs={[{ label: 'My manuals', onClick: () => go({ name: 'library' }) }]}
        after={
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-faint" aria-hidden="true">/</span>
            <input
              value={draft.title}
              onChange={(e) => change((d) => ({ ...d, title: e.target.value }))}
              aria-label="Manual name"
              className="min-w-0 max-w-[260px] rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[15px] font-semibold text-ink hover:border-line focus:border-now focus:outline-none"
            />
            <span className="hidden items-center gap-1.5 whitespace-nowrap text-[13px] text-muted lg:flex" role="status">
              <span className={`h-1.5 w-1.5 rounded-full ${saved === 'saving' ? 'bg-now' : saved === 'saved' ? 'bg-placed' : 'bg-faint'}`} />
              {saved === 'saving' ? 'Saving…' : saved === 'saved' ? savedNote : 'Not saved yet'}
            </span>
          </div>
        }
        right={
          <>
            <Button size="sm" className="h-9" onClick={() => onExport(draft)}>
              Export file
            </Button>
            <Button
              size="sm"
              className="h-9"
              onClick={() => {
                onSave(draft);
                go({ name: 'build', projectId: draft.id });
              }}
            >
              Try it as a builder
            </Button>
            <Button variant="primary" size="sm" className="h-9" onClick={() => setShareOpen(true)}>
              Share manual
            </Button>
          </>
        }
      />
      <div className="flex min-h-0 flex-1">
        <aside className="flex w-[240px] shrink-0 flex-col border-r border-line bg-panel" aria-label="Steps">
          <div className="flex items-center justify-between px-4 pb-2 pt-5">
            <Eyebrow>Steps</Eyebrow>
            <button type="button" onClick={addStep} className="rounded-[7px] border border-line px-2.5 py-1 text-[13px] font-semibold text-now-light hover:border-now">
              + Add
            </button>
          </div>
          <div className="cl-scroll flex-1 overflow-y-auto px-2 pb-3">
            {phases.map((ph) => {
              const steps = draft.steps.filter((s) => s.phase === ph.id || (!draft.phases?.length && ph.id === 1));
              if (!steps.length) return null;
              return (
                <div key={ph.id} className="mt-3">
                  <div className="px-2 pb-1 text-[12px] text-faint">{ph.title}</div>
                  {steps.map((s) => (
                    <div key={s.id} className={`group flex items-center gap-2 rounded-[8px] px-2 ${s.id === step.id ? 'bg-now/15' : 'hover:bg-raised'}`}>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: s.id === step.id ? '#F59E0B' : countByStep.color.get(s.id) ?? '#3F3F46' }} />
                      <button
                        type="button"
                        onClick={() => setStepId(s.id)}
                        className={`min-w-0 flex-1 truncate py-2 text-left text-[14px] ${s.id === step.id ? 'font-semibold text-now-light' : ''}`}
                      >
                        {s.stageNumber} · {s.shortLabel}
                      </button>
                      <span className="font-mono text-[11px] text-faint group-hover:hidden">{countByStep.count.get(s.id) ?? 0}</span>
                      <button
                        type="button"
                        aria-label={`Delete step ${s.stageNumber}`}
                        onClick={() => deleteStep(s.id)}
                        className="hidden text-faint hover:text-[#F87171] group-hover:block"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="p-2.5">
            <button type="button" onClick={splitByLayer} className="w-full rounded-[10px] border border-dashed border-[#3F3F46] py-2.5 text-[13px] font-medium hover:border-now">
              Split into steps by layer
            </button>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
            <Segmented size="sm" label="Editor view" value={mode} onChange={setMode} options={[['layer', 'Layer'], ['3d', '3D']]} />
            <div className="flex items-center gap-1 rounded-[10px] border border-line bg-bedrock p-1">
              <button type="button" aria-label="Layer down" onClick={() => setY((v) => Math.max(0, v - 1))} className="grid h-7 w-7 place-items-center rounded-md hover:bg-raised">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[13px] text-now-light">Y {y}</span>
              <button type="button" aria-label="Layer up" onClick={() => setY((v) => v + 1)} className="grid h-7 w-7 place-items-center rounded-md hover:bg-raised">
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1 rounded-[10px] border border-line bg-bedrock p-1">
              {([['Mirror X', mirrorX, setMirrorX], ['Mirror Z', mirrorZ, setMirrorZ]] as const).map(([label, on, set]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set(!on)}
                  className={`rounded-[7px] px-2.5 py-1 text-[13px] font-semibold ${on ? 'bg-now/20 text-now-light' : 'text-muted hover:text-ink'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="ml-auto rounded-[8px] border border-line px-3 py-1.5 text-[13px] text-muted">
              {erase ? 'Erasing on' : 'Painting into'} <span className="font-semibold text-now-light">step {step.stageNumber}</span>
            </span>
          </div>
          {mode === 'layer' ? (
            <div className="cl-scroll dot-grid flex-1 overflow-auto p-4" onPointerUp={() => (painting.current = false)} onPointerLeave={() => (painting.current = false)}>
              <div className="mx-auto grid w-max select-none" style={{ gridTemplateColumns: `repeat(${range.length}, ${cell}px)`, gap: 1 }} role="grid" aria-label={`Layer Y ${y}`}>
                {range.map((z) =>
                  range.map((x) => {
                    const v = layer.get(`${x},${z}`);
                    const def = v ? VANILLA_BLOCKS[v.blockId] : null;
                    const other = v && v.stepId !== step.id;
                    return (
                      <button
                        key={`${x},${z}`}
                        type="button"
                        aria-label={`X ${x}, Z ${z}${def ? `: ${def.name}` : ''}`}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          painting.current = true;
                          paint(x, z);
                        }}
                        onPointerEnter={() => {
                          setCursor({ x, z });
                          if (painting.current) paint(x, z);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            paint(x, z);
                          }
                        }}
                        style={{ width: cell, height: cell, background: def?.color, opacity: other ? 0.45 : 1 }}
                        className={`rounded-[2px] ${def ? '' : below.has(`${x},${z}`) ? 'bg-white/[0.08]' : 'bg-white/[0.025] hover:bg-white/[0.08]'} ${
                          x === 0 && z === 0 && !def ? 'ring-1 ring-now/40' : ''
                        }`}
                      />
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="relative flex-1">
              {preview && (
                <ErrorBoundary fallbackTitle="The 3D view couldn't start">
                  <VoxelStage3D
                    bare
                    project={preview}
                    voxels={preview.buildVoxels()}
                    currentStep={preview.steps.find((s) => s.id === step.id) ?? preview.steps[0]}
                    currentStepBlocks={[]}
                    completedSteps={new Set()}
                    checkedSubSteps={new Set()}
                    highlightedBlockId={null}
                    theme="dark"
                    viewMode="ghost"
                    onChangeViewMode={() => undefined}
                    showPreviousSteps
                    onToggleShowPrevious={() => undefined}
                    isFocusMode={false}
                    onToggleFocusMode={() => undefined}
                    uiHidden={false}
                    onToggleUiHidden={() => undefined}
                    onToggleStepComplete={() => undefined}
                    onToggleSubStep={() => undefined}
                    onToggleHighlightBlock={() => undefined}
                    onClearHighlightedBlock={() => undefined}
                    onSelectStep={setStepId}
                  />
                </ErrorBoundary>
              )}
            </div>
          )}
          <div className="border-t border-line px-5 py-2.5 font-mono text-[12px] text-faint">
            {cursor ? `Cursor X ${cursor.x} · Z ${cursor.z} · ` : ''}
            {draft.voxels.length.toLocaleString()} blocks in manual
          </div>
        </main>

        <aside className="flex w-[320px] shrink-0 flex-col border-l border-line bg-panel">
          <div className="border-b border-line px-[18px] py-5">
            <Eyebrow>Blocks</Eyebrow>
            <label className="relative mt-3 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Any of ${Object.keys(VANILLA_BLOCKS).length.toLocaleString("en-US")} blocks`}
                aria-label="Find a block"
                className="h-10 w-full rounded-[10px] border border-line bg-bedrock pl-9 pr-3 text-[14px] placeholder:text-faint focus:border-now focus:outline-none"
              />
            </label>
            {!query && (
              <div className="mt-3 flex flex-wrap gap-1">
                {CHIPS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={chip === id}
                    onClick={() => setChip(id)}
                    className={`rounded-[7px] px-2.5 py-1 text-[13px] ${chip === id ? 'bg-raised font-semibold text-ink' : 'text-muted hover:text-ink'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div className="cl-scroll mt-3 grid max-h-[150px] grid-cols-8 gap-1.5 overflow-y-auto">
              <button
                type="button"
                aria-pressed={erase}
                aria-label="Eraser"
                title="Eraser"
                onClick={() => setErase((e) => !e)}
                className={`grid h-8 w-8 place-items-center rounded-[6px] border ${erase ? 'border-now bg-now/20 text-now-light' : 'border-line text-muted'}`}
              >
                <Eraser className="h-4 w-4" />
              </button>
              {palette.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  title={b.name}
                  aria-label={b.name}
                  aria-pressed={!erase && brush === b.id}
                  onClick={() => {
                    setBrush(b.id);
                    setErase(false);
                  }}
                  className={`rounded-[6px] p-0.5 ${!erase && brush === b.id ? 'ring-2 ring-now' : ''}`}
                >
                  <Swatch src={getBlockSwatchUrl(b.id)} size={28} />
                </button>
              ))}
            </div>
            <p className="m-0 mt-2.5 text-[13px] text-muted">
              {erase ? 'Eraser' : <>Brush: <span className="font-semibold text-ink">{VANILLA_BLOCKS[brush]?.name}</span></>}
            </p>
          </div>
          <div className="cl-scroll flex flex-1 flex-col gap-3 overflow-y-auto px-[18px] py-5">
            <Eyebrow>Step {step.stageNumber}</Eyebrow>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Name
              <input
                value={step.shortLabel}
                onChange={(e) => updateStep({ shortLabel: e.target.value, title: e.target.value })}
                className="h-10 rounded-[9px] border border-line bg-bedrock px-3 text-[15px] text-ink focus:border-now focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              What to do
              <textarea
                value={step.subtitle}
                onChange={(e) => updateStep({ subtitle: e.target.value })}
                rows={3}
                className="rounded-[9px] border border-line bg-bedrock px-3 py-2 text-[14px] leading-[1.5] text-ink focus:border-now focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] text-muted">
              Co-op job (optional)
              <input
                value={step.kidJob}
                onChange={(e) => updateStep({ kidJob: e.target.value })}
                className="h-10 rounded-[9px] border border-line bg-bedrock px-3 text-[14px] text-ink focus:border-now focus:outline-none"
              />
            </label>
            <Button className="border-now/60 bg-now/10 text-now-light hover:border-now" onClick={writeStepText} disabled={aiBusy}>
              <Sparkles className="h-4 w-4" />
              {aiBusy ? 'Writing…' : 'Write the step text with AI'}
            </Button>
            {aiError && (
              <p role="alert" className="m-0 text-[13px] text-[#FCA5A5]">
                {aiError}
              </p>
            )}
            <AllowanceNote />
          </div>
        </aside>
      </div>
      <Dialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share this manual"
        footer={
          <>
            <Button onClick={() => setShareOpen(false)}>Close</Button>
            <Button variant="primary" onClick={() => onExport(draft)}>
              Export file
            </Button>
          </>
        }
      >
        <p className="m-0 text-[14px] leading-[1.55] text-muted">
          Export a .cubelight.json file and send it to whoever you build with. They open Cubelight, choose New manual and drop the file
          in. It’s saved under My manuals on every device you sign in on.
        </p>
      </Dialog>
    </div>
  );
};
