import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Minus, MoreHorizontal, Plus, RotateCw, Search, X } from 'lucide-react';
import { TopBar } from '../components/shell/TopBar';
import { VoxelStage3D } from '../components/VoxelStage3D';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { IsoThumb } from '../components/IsoThumb';
import { Button, DifficultyPill, Eyebrow } from '../components/ui';
import type { CubelightStore } from '../state/useCubelight';
import type { Route } from '../state/router';
import type { BuildProject, PackItem, SavedPack } from '../types/project';
import { bounds, nextSpot, type Turn } from '../format/cubelight';
import { downloadText, megabuildProject, newItemKey, packEntries, packFileText, packMembers } from '../format/appFiles';

interface PackScreenProps {
  store: CubelightStore;
  pack: SavedPack;
  go: (r: Route) => void;
  phone: boolean;
}

const TURNS: Turn[] = [0, 90, 180, 270];

/** A pack: its builds placed together as one Megabuild, each with its own steps. */
export const PackScreen: React.FC<PackScreenProps> = ({ store, pack, go, phone }) => {
  const { actions, getProject, getProgress, rawById } = store;
  const entries = useMemo(() => packEntries(pack, getProject), [pack, getProject]);
  const members = useMemo(() => packMembers(entries), [entries]);
  const mega = useMemo(() => megabuildProject(pack.id, pack.title, members), [pack.id, pack.title, members]);
  const voxels = useMemo(() => mega.buildVoxels(), [mega]);
  const [selected, setSelected] = useState<string | null>(entries[0]?.item.key ?? null);
  const [allLit, setAllLit] = useState(false);
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  // A library pack comes with Cubelight: it can be explored and followed, not changed.
  const readOnly = !!pack.library;
  const selIndex = entries.findIndex((e) => e.item.key === selected);
  const sel = selIndex >= 0 ? entries[selIndex] : null;

  // Steps done across every build.
  const progress = useMemo(
    () =>
      entries.map(({ project }) => {
        const p = getProgress(project.id);
        const done = project.steps.filter((s) => p.completedSteps.includes(s.id)).length;
        return { done, total: project.steps.length, current: p.currentStepId };
      }),
    [entries, getProgress]
  );
  const doneAll = progress.reduce((s, p) => s + p.done, 0);
  const totalAll = progress.reduce((s, p) => s + p.total, 0);
  const nextIdx = progress.findIndex((p) => p.done < p.total);

  const move = (key: string, change: Partial<Omit<PackItem, 'key'>>) => actions.updatePackItem(pack.id, key, change);
  const nudge = (axis: 0 | 1 | 2, by: number) => {
    if (!sel) return;
    const at = [...sel.item.at] as [number, number, number];
    at[axis] += by;
    move(sel.item.key, { at });
  };
  const turn = () => sel && move(sel.item.key, { turn: TURNS[(TURNS.indexOf(sel.item.turn) + 1) % 4] });

  // Arrow keys nudge the lit build; Page Up/Down raise and lower it; R turns it.
  const keysRef = useRef({ nudge, turn });
  keysRef.current = { nudge, turn };
  const readOnlyRef = useRef(readOnly);
  readOnlyRef.current = readOnly;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (readOnlyRef.current || t.closest('input, textarea, select, [role="dialog"]') || e.metaKey || e.ctrlKey || e.altKey) return;
      const step = e.shiftKey ? 5 : 1;
      const k = keysRef.current;
      if (e.key === 'ArrowLeft') k.nudge(0, -step);
      else if (e.key === 'ArrowRight') k.nudge(0, step);
      else if (e.key === 'ArrowUp') k.nudge(2, -step);
      else if (e.key === 'ArrowDown') k.nudge(2, step);
      else if (e.key === 'PageUp') k.nudge(1, step);
      else if (e.key === 'PageDown') k.nudge(1, -step);
      else if (e.key === 'r' || e.key === 'R') k.turn();
      else if (e.key === 'Escape') go({ name: 'library' });
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const addBuild = (project: BuildProject) => {
    const at = nextSpot(members, project.buildVoxels());
    const key = newItemKey();
    actions.updatePack(pack.id, (p) => ({ ...p, items: [...p.items, { key, projectId: project.id, at, turn: 0 }] }));
    setSelected(key);
    setPicker(false);
  };

  const exportPack = () => {
    const f = packFileText(pack, entries, rawById);
    downloadText(f.name, f.text);
  };

  const open = (projectId: string) => go({ name: 'build', projectId, packId: pack.id });
  const b = bounds(voxels);
  const empty = entries.length === 0;

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink md:h-dvh md:overflow-hidden">
      <TopBar
        onHome={() => go({ name: 'library' })}
        crumbs={phone ? [] : [{ label: 'Library', onClick: () => go({ name: 'library' }) }, { label: 'Packs', onClick: () => go({ name: 'library' }) }, { label: pack.title }]}
        right={
          <>
            <Button size="sm" className="h-9" onClick={exportPack} disabled={empty}>
              <Download className="h-4 w-4" />
              <span className={phone ? 'sr-only' : ''}>Export pack</span>
            </Button>
            {!readOnly && (
            <div className="relative">
              <button
                type="button"
                aria-label="More for this pack"
                aria-expanded={menu}
                onClick={() => setMenu((m) => !m)}
                className="grid h-9 w-9 place-items-center rounded-[9px] border border-line text-muted hover:text-ink"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 top-11 z-40 w-48 overflow-hidden rounded-[10px] border border-line bg-raised py-1 text-[14px] shadow-xl">
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3.5 py-2 text-left text-[#F87171] hover:bg-panel"
                    onClick={() => {
                      setMenu(false);
                      if (window.confirm(`Delete the pack “${pack.title}”? Its builds stay in your library.`)) {
                        actions.deletePack(pack.id);
                        go({ name: 'library' });
                      }
                    }}
                  >
                    Delete pack
                  </button>
                </div>
              )}
            </div>
            )}
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <section aria-label="Megabuild" className={`relative min-w-0 flex-1 ${phone ? 'h-[46vh] flex-none' : ''}`}>
          {empty ? (
            <div className="grid h-full place-items-center p-8 text-center">
              <div className="flex max-w-[360px] flex-col items-center gap-3">
                <h2 className="m-0 font-display text-[22px] font-bold">An empty Megabuild</h2>
                <p className="m-0 text-[14px] text-muted">Add builds from your library. Each one goes beside the last, and you can move and turn it.</p>
                <Button variant="primary" onClick={() => setPicker(true)}>
                  <Plus className="h-4 w-4" /> Add a build
                </Button>
              </div>
            </div>
          ) : (
            <>
              <ErrorBoundary fallbackTitle="The 3D preview couldn't start">
                <VoxelStage3D
                  bare
                  project={mega}
                  voxels={voxels}
                  currentStep={mega.steps[Math.max(0, selIndex)] ?? mega.steps[0]}
                  currentStepBlocks={[]}
                  completedSteps={new Set()}
                  checkedSubSteps={new Set()}
                  highlightedBlockId={null}
                  theme="dark"
                  viewMode={allLit || selIndex < 0 ? 'completed' : 'spotlight'}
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
                  onSelectStep={() => undefined}
                  holdCamera
                  onPickStep={(stepId) => {
                    const e = entries[stepId - 1];
                    if (e) {
                      setSelected(e.item.key);
                      setAllLit(false);
                    }
                  }}
                />
              </ErrorBoundary>
              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2.5 rounded-[10px] border border-line bg-panel/90 px-3.5 py-2">
                <Eyebrow tone="now">Megabuild</Eyebrow>
                <span className="font-mono text-[12px] text-muted">
                  {b.x2 - b.x1 + 1} × {b.z2 - b.z1 + 1} × {b.y2 - b.y1 + 1}
                  {!phone && ` · ${voxels.length.toLocaleString()} blocks · ${entries.length} build${entries.length === 1 ? '' : 's'}`}
                </span>
              </div>
              <div role="radiogroup" aria-label="Lighting" className={`absolute right-4 ${phone ? 'bottom-4' : 'top-4'} flex gap-0.5 rounded-[10px] border border-line bg-panel/90 p-[3px]`}>
                {(
                  [
                    [false, 'Light one'],
                    [true, 'All lit'],
                  ] as const
                ).map(([v, label]) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={allLit === v}
                    onClick={() => setAllLit(v)}
                    className={`h-[30px] rounded-[7px] px-3 text-[12px] font-medium ${allLit === v ? 'bg-line text-ink' : 'text-muted hover:text-ink'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {!phone && (
                <span className="pointer-events-none absolute bottom-4 left-4 rounded-[8px] border border-line bg-panel/90 px-3 py-2 text-[13px] text-muted">
                  {readOnly ? 'Click a build here or in the list to light it' : 'Click a build here or in the list to light it · arrow keys move it · R turns it'}
                </span>
              )}
            </>
          )}
        </section>

        <aside className={`flex shrink-0 flex-col border-line bg-panel ${phone ? 'border-t' : 'w-[420px] border-l'}`}>
          <div className="flex flex-col gap-1.5 px-5 pb-3.5 pt-5">
            <Eyebrow tone="now">{readOnly ? 'Cubelight pack' : 'Pack'}</Eyebrow>
            {readOnly ? (
              <h1 className="m-0 font-display text-[28px] font-bold leading-[1.15] tracking-[-0.03em]">{pack.title}</h1>
            ) : (
            <input
              aria-label="Pack name"
              value={pack.title}
              onChange={(e) => actions.updatePack(pack.id, (p) => ({ ...p, title: e.target.value }))}
              onBlur={(e) => !e.target.value.trim() && actions.updatePack(pack.id, (p) => ({ ...p, title: 'Untitled pack' }))}
              className="-mx-1.5 rounded-[8px] border border-transparent bg-transparent px-1.5 font-display text-[28px] font-bold leading-[1.15] tracking-[-0.03em] text-ink hover:border-line focus:border-now focus:outline-none"
            />
            )}
            {pack.tagline && <p className="m-0 text-[14px] text-muted">{pack.tagline}</p>}
            {totalAll > 0 && (
              <>
                <div className="mt-1.5 flex gap-[3px]" aria-hidden="true">
                  {progress.flatMap((p, i) =>
                    Array.from({ length: p.total }, (_, k) => (
                      <span key={`${i}-${k}`} className={`h-1.5 min-w-0 flex-1 rounded-[2px] ${k < p.done ? 'bg-placed' : i === nextIdx && k === p.done ? 'bg-now' : 'bg-line'}`} />
                    ))
                  )}
                </div>
                <span className="font-mono text-[12px] text-faint">
                  {doneAll} of {totalAll} steps done across {entries.length} build{entries.length === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
          <ol className="cl-scroll m-0 flex min-h-0 flex-1 list-none flex-col gap-1 overflow-y-auto border-t border-line px-3 py-2">
            {entries.map(({ item, project }, i) => {
              const on = item.key === selected;
              const p = progress[i];
              return (
                <li key={item.key}>
                  {on ? (
                    <div className="flex flex-col gap-2.5 rounded-[10px] border border-now bg-now/[0.07] p-2.5">
                      <RowHead project={project} done={p.done} total={p.total} lit sub={allLit ? 'Selected' : 'Lit in the Megabuild'} onClick={() => setSelected(null)} />
                      {readOnly ? (
                        <span className="font-mono text-[12px] text-muted">
                          Its 0, 0, 0 sits at {item.at.join(', ')}{item.turn ? ` · turned ${item.turn}°` : ''}
                        </span>
                      ) : (
                      <>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[12px] text-muted">Where its 0, 0, 0 sits</span>
                        <div className="flex gap-1.5">
                          {(['X', 'Y', 'Z'] as const).map((axis, ai) => (
                            <CoordField key={axis} label={axis} value={item.at[ai]} onChange={(v) => {
                              const at = [...item.at] as [number, number, number];
                              at[ai] = v;
                              move(item.key, { at });
                            }} />
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <span className="flex items-center gap-1.5 text-[12px] text-muted">
                          <RotateCw className="h-3.5 w-3.5" /> Turn, clockwise from above
                        </span>
                        <div role="radiogroup" aria-label="Turn" className="flex gap-0.5 rounded-[8px] border border-line bg-bedrock p-0.5">
                          {TURNS.map((t) => (
                            <button
                              key={t}
                              type="button"
                              role="radio"
                              aria-checked={item.turn === t}
                              onClick={() => move(item.key, { turn: t })}
                              className={`h-[30px] flex-1 rounded-[6px] font-mono text-[12px] ${item.turn === t ? 'bg-now font-semibold text-[#1A1206]' : 'text-ink hover:bg-raised'}`}
                            >
                              {t}°
                            </button>
                          ))}
                        </div>
                      </div>
                      </>
                      )}
                      <div className="flex gap-2">
                        <Button size="sm" variant="primary" className="h-9 flex-1" onClick={() => open(project.id)}>
                          {p.done === 0 ? 'Open its steps' : p.done < p.total ? `Continue at step ${p.done + 1}` : 'Open its steps'}
                        </Button>
                        {!readOnly && (
                        <Button
                          size="sm"
                          className="h-9"
                          onClick={() => {
                            actions.updatePack(pack.id, (pk) => ({ ...pk, items: pk.items.filter((it) => it.key !== item.key) }));
                            setSelected(null);
                          }}
                        >
                          Remove
                        </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <RowHead
                      project={project}
                      done={p.done}
                      total={p.total}
                      sub={`${item.at.join(', ')}${item.turn ? ` · ${item.turn}°` : ''}${project.isCustom || readOnly ? '' : ' · library'}`}
                      onClick={() => {
                        setSelected(item.key);
                        setAllLit(false);
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ol>
          <div className="flex gap-2.5 border-t border-line p-5">
            {!readOnly && (
            <Button size="lg" className="flex-1" onClick={() => setPicker(true)}>
              <Plus className="h-4 w-4" /> Add a build
            </Button>
            )}
            {nextIdx >= 0 && (
              <Button size="lg" variant="primary" className="min-w-0 flex-[1.3]" onClick={() => open(entries[nextIdx].project.id)}>
                <span className="truncate">Continue: {entries[nextIdx].project.shortTitle}</span>
              </Button>
            )}
          </div>
        </aside>
      </div>
      {picker && <BuildPicker store={store} exclude={new Set(pack.items.map((i) => i.projectId))} onPick={addBuild} onClose={() => setPicker(false)} />}
    </div>
  );
};

const RowHead: React.FC<{ project: BuildProject; done: number; total: number; sub: string; lit?: boolean; onClick: () => void }> = ({ project, done, total, sub, lit, onClick }) => (
  <button type="button" onClick={onClick} aria-expanded={lit} className={`flex w-full items-center gap-2.5 rounded-[8px] text-left ${lit ? '' : 'px-2.5 py-2 hover:bg-raised'}`}>
    <IsoThumb project={project} width={104} height={84} className="h-[42px] w-[52px] shrink-0 overflow-hidden rounded-[6px] bg-bedrock" />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className={`truncate text-[14px] font-semibold ${lit ? 'text-now-light' : ''}`}>{project.title}</span>
      <span className="truncate font-mono text-[11.5px] text-faint">{sub}</span>
    </span>
    <span className={`whitespace-nowrap font-mono text-[12px] ${lit ? 'text-now-light' : done === total && total > 0 ? 'text-placed' : 'text-faint'}`}>
      {done} / {total}
    </span>
  </button>
);

const CoordField: React.FC<{ label: string; value: number; onChange: (v: number) => void }> = ({ label, value, onChange }) => {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <label className="flex h-[34px] min-w-0 flex-1 items-center overflow-hidden rounded-[8px] border border-line bg-bedrock focus-within:border-now">
      <span className="w-[26px] border-r border-line text-center font-mono text-[12px] leading-[34px] text-faint">{label}</span>
      <button type="button" aria-label={`${label} minus one`} onClick={() => onChange(value - 1)} className="grid h-full w-[26px] place-items-center text-muted hover:text-ink">
        <Minus className="h-3 w-3" />
      </button>
      <input
        aria-label={label}
        inputMode="numeric"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isInteger(n)) onChange(Math.max(-1000, Math.min(1000, n)));
        }}
        onBlur={() => setText(String(value))}
        className="w-full min-w-0 border-0 bg-transparent text-center font-mono text-[13px] text-ink focus:outline-none"
      />
      <button type="button" aria-label={`${label} plus one`} onClick={() => onChange(value + 1)} className="grid h-full w-[26px] place-items-center text-muted hover:text-ink">
        <Plus className="h-3 w-3" />
      </button>
    </label>
  );
};

/** Pick a build from the library to add to a pack. */
const BuildPicker: React.FC<{ store: CubelightStore; exclude: Set<string>; onPick: (p: BuildProject) => void; onClose: () => void }> = ({ store, exclude, onPick, onClose }) => {
  const [q, setQ] = useState('');
  const list = store.allProjects.filter((p) => !exclude.has(p.id) && `${p.title} ${p.tagline}`.toLowerCase().includes(q.trim().toLowerCase()));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Add a build" className="flex max-h-[80vh] w-full max-w-[560px] flex-col overflow-hidden rounded-[14px] border border-line bg-panel shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="m-0 flex-1 font-display text-[20px] font-bold">Add a build</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-[8px] border border-line text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="relative mx-5 mt-4 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            autoFocus
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search your library"
            className="h-10 w-full rounded-[9px] border border-line bg-bedrock pl-9 pr-3 text-[14px] text-ink placeholder:text-faint focus:border-now focus:outline-none"
          />
        </label>
        <ul className="cl-scroll m-0 flex list-none flex-col gap-1 overflow-y-auto p-3">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onPick(p)} className="flex w-full items-center gap-3 rounded-[10px] p-2 text-left hover:bg-raised">
                <IsoThumb project={p} width={128} height={96} className="h-12 w-16 shrink-0 overflow-hidden rounded-[6px] bg-bedrock" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[15px] font-semibold">{p.title}</span>
                  <span className="font-mono text-[12px] text-faint">
                    {p.dimensionsLabel.replace(/ × /g, '×')} · {p.steps.length} steps
                  </span>
                </span>
                <DifficultyPill difficulty={p.difficulty} />
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="p-4 text-[14px] text-muted">Nothing left to add.</li>}
        </ul>
      </div>
    </div>
  );
};
