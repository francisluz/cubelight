import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, Copy, Download, Maximize2, Smartphone } from 'lucide-react';
import { VoxelStage3D, type ViewportCameraHandle, type ViewportViewMode } from '../components/VoxelStage3D';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { StepSegmentsBar } from '../components/StepSegmentsBar';
import { StepToast, buzz, type StepToastState } from '../components/StepToast';
import { Dialog } from '../components/shell/Dialog';
import { Button, Eyebrow, ProgressBar, Swatch } from '../components/ui';
import { VANILLA_BLOCKS, getBlockSwatchUrl } from '../data/blocks';
import { tallyBlocks, type Voxel } from '../data/cathedralVoxels';
import type { ManualStep } from '../data/manualSteps';
import type { CubelightStore } from '../state/useCubelight';
import type { BuildProject, ProjectProgressState } from '../types/project';
import { shortTime } from './LibraryScreen';

/** "Phase 2 · Altar, Rose Window & Spires" → "Altar, Rose Window & Spires" */
export function phaseName(title: string) {
  return title.replace(/^Phase\s*\d+\s*[·:-]\s*/i, '');
}

export function stackLabel(count: number) {
  if (count < 64) return `${count}`;
  const st = Math.floor(count / 64);
  const rem = count % 64;
  return rem ? `${st} st + ${rem}` : `${st} st`;
}

export interface BuildContext {
  project: BuildProject;
  progress: ProjectProgressState;
  voxels: Voxel[];
  step: ManualStep;
  stepIndex: number;
  completed: Set<number>;
  checked: Set<string>;
  stepBlocks: { blockId: string; count: number }[];
}

export function useBuildContext(store: CubelightStore, project: BuildProject): BuildContext {
  const progress = store.getProgress(project.id);
  const voxels = useMemo(
    () => project.buildVoxels(project.supportsRoseCustomizer ? { roseOverrides: progress.roseOverrides } : undefined),
    [project, progress.roseOverrides]
  );
  const stepIndex = Math.max(0, project.steps.findIndex((s) => s.id === progress.currentStepId));
  const step = project.steps[stepIndex];
  const completed = useMemo(() => new Set(progress.completedSteps), [progress.completedSteps]);
  const checked = useMemo(() => new Set(progress.checkedSubSteps), [progress.checkedSubSteps]);
  const stepBlocks = useMemo(() => tallyBlocks(voxels, step.id), [voxels, step.id]);
  return { project, progress, voxels, step, stepIndex, completed, checked, stepBlocks };
}

const FOLD_KEY = 'cubelight-focus-folded';

interface BuildScreenProps {
  store: CubelightStore;
  ctx: BuildContext;
  theme: 'dark' | 'light';
  layout: 'desktop' | 'tablet' | 'phone';
  onBack: () => void;
  onExport: () => void;
  phoneLinkNote?: React.ReactNode;
  /** Renders the project top bar with these actions on the right. */
  topBar: (right: React.ReactNode) => React.ReactNode;
}

export const BuildScreen: React.FC<BuildScreenProps> = ({ store, ctx, theme, layout, onBack, onExport, phoneLinkNote, topBar }) => {
  const { project, step, stepIndex, completed, checked, stepBlocks, voxels } = ctx;
  const { actions } = store;
  const [viewMode, setViewMode] = useState<ViewportViewMode>('current-step');
  const [focus, setFocus] = useState(false);
  const [uiHidden, setUiHidden] = useState(false);
  const [lit, setLit] = useState<string | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [toast, setToast] = useState<StepToastState | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [folded, setFolded] = useState(() => {
    try {
      return localStorage.getItem(FOLD_KEY) === '1';
    } catch {
      return false;
    }
  });
  const toggleFold = useCallback(() => {
    setFolded((f) => {
      try {
        localStorage.setItem(FOLD_KEY, f ? '0' : '1');
      } catch {
        /* private mode */
      }
      return !f;
    });
  }, []);
  const cameraRef = useRef<ViewportCameraHandle | null>(null);

  const select = useCallback(
    (stepId: number) => {
      actions.setStep(project.id, stepId);
      setLit(null);
    },
    [actions, project.id]
  );
  const goBy = useCallback(
    (delta: number) => {
      const next = project.steps[stepIndex + delta];
      if (next) select(next.id);
    },
    [project.steps, stepIndex, select]
  );
  const doneAndNext = useCallback(() => {
    const wasDone = completed.has(step.id);
    const isLast = stepIndex >= project.steps.length - 1;
    actions.completeAndAdvance(project, step.id);
    setLit(null);
    buzz();
    setToast({
      id: Date.now(),
      text: isLast ? `All ${project.steps.length} steps done` : `Step ${step.stageNumber ?? stepIndex + 1} done · ${step.shortLabel}`,
      onUndo: () => {
        if (!wasDone) actions.toggleStepDone(project.id, step.id);
        actions.setStep(project.id, step.id);
      },
    });
  }, [actions, project, step, stepIndex, completed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const k = e.key.toLowerCase();
      if (e.key === 'Escape') {
        if (uiHidden) setUiHidden(false);
        else if (focus) setFocus(false);
        else if (lit) setLit(null);
        return;
      }
      if (k === 'f') {
        e.preventDefault();
        setFocus((f) => !f);
      } else if (k === 'h') setUiHidden((h) => !h);
      else if (k === 'c' && focus) toggleFold();
      else if (k === 'l') setViewMode((m) => (m === 'layer' ? 'current-step' : 'layer'));
      else if (k === 'g') setViewMode((m) => (m === 'ghost' ? 'current-step' : 'ghost'));
      else if (e.key === '0') cameraRef.current?.snapView('reset');
      else if (e.key === '1') cameraRef.current?.snapView('front');
      else if (e.key === '2') cameraRef.current?.snapView('side');
      else if (e.key === '3') cameraRef.current?.snapView('top');
      else if (e.key === '4') cameraRef.current?.snapView('inside');
      else if (e.key === ' ') {
        e.preventDefault();
        doneAndNext();
      } else if (e.key === 'ArrowRight') goBy(1);
      else if (e.key === 'ArrowLeft') goBy(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, uiHidden, lit, doneAndNext, goBy, toggleFold]);

  const stage = (
    <ErrorBoundary fallbackTitle="The 3D view couldn't start">
      <VoxelStage3D
        project={project}
        voxels={voxels}
        currentStep={step}
        currentStepBlocks={stepBlocks}
        completedSteps={completed}
        checkedSubSteps={checked}
        highlightedBlockId={lit}
        theme={theme}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        showPreviousSteps
        onToggleShowPrevious={() => undefined}
        isFocusMode={focus}
        onToggleFocusMode={() => setFocus((f) => !f)}
        uiHidden={uiHidden}
        onToggleUiHidden={() => setUiHidden((h) => !h)}
        onToggleStepComplete={(id) => actions.toggleStepDone(project.id, id)}
        onToggleSubStep={(key) => actions.toggleSubStep(project.id, key)}
        onToggleHighlightBlock={(id) => setLit((cur) => (cur === id ? null : id))}
        onClearHighlightedBlock={() => setLit(null)}
        onSelectStep={select}
        onDoneNext={doneAndNext}
        focusFolded={folded}
        onToggleFocusFolded={toggleFold}
        cameraHandleRef={cameraRef}
        compact={layout === 'phone'}
      />
    </ErrorBoundary>
  );

  const toastAt: React.CSSProperties =
    layout === 'phone'
      ? focus
        ? { top: 'calc(max(12px, env(safe-area-inset-top)) + 56px)' }
        : { bottom: 'calc(max(16px, env(safe-area-inset-bottom)) + 84px)' }
      : { top: focus ? 64 : 118 };
  const stepToast = <StepToast toast={toast} onClose={closeToast} style={toastAt} />;

  if (layout === 'phone') {
    return (
      <>
        <PhoneBuild ctx={ctx} stage={stage} onBack={onBack} onSelect={select} onDoneNext={doneAndNext} onPrev={() => goBy(-1)} store={store} />
        {stepToast}
      </>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bedrock text-ink">
      {topBar(
        <>
          <Button size="sm" className="h-9" onClick={() => setPhoneOpen(true)}>
            <Smartphone className="h-4 w-4" />
            Open on phone
          </Button>
          <Button size="sm" className="h-9" onClick={() => setFocus(true)} title="Focus mode (F)" aria-keyshortcuts="F">
            <Maximize2 className="h-4 w-4" />
            Focus <kbd className="font-mono text-[11px] text-faint">F</kbd>
          </Button>
        </>
      )}
    <div className="flex min-h-0 flex-1">
      {layout === 'desktop' && <BuildLeftPanel ctx={ctx} onSelect={select} onToggleDone={(id) => actions.toggleStepDone(project.id, id)} onExport={onExport} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">{stage}</div>
        <BuildBottomBar ctx={ctx} onSelect={select} onPrev={() => goBy(-1)} onNext={() => goBy(1)} />
      </div>
      <BuildInspector
        ctx={ctx}
        lit={lit}
        onLight={(id) => setLit((cur) => (cur === id ? null : id))}
        onToggleSub={(key) => actions.toggleSubStep(project.id, key)}
        onDone={() => (completed.has(step.id) ? actions.toggleStepDone(project.id, step.id) : doneAndNext())}
        narrow={layout === 'tablet'}
      />
      <OpenOnPhoneDialog open={phoneOpen} onClose={() => setPhoneOpen(false)} title={project.title} note={phoneLinkNote} />
    </div>
    {stepToast}
    </div>
  );
};

const BuildLeftPanel: React.FC<{
  ctx: BuildContext;
  onSelect: (id: number) => void;
  onToggleDone: (id: number) => void;
  onExport: () => void;
}> = ({ ctx, onSelect, onToggleDone, onExport }) => {
  const { project, step, completed, voxels } = ctx;
  const placed = useMemo(() => voxels.filter((v) => completed.has(v.stepId)).length, [voxels, completed]);
  const currentRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest' });
  }, [step.id]);
  return (
    <aside className="cl-scroll flex w-[256px] shrink-0 flex-col overflow-y-auto border-r border-line bg-panel" aria-label="Phases and steps">
      <div className="border-b border-line px-4 pb-4 pt-5">
        <Eyebrow>Progress</Eyebrow>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-display text-[30px] font-bold leading-none">{completed.size}</span>
          <span className="text-[13px] leading-[1.3] text-muted">
            of {project.steps.length} steps · {placed.toLocaleString()} of {voxels.length.toLocaleString()} blocks
          </span>
        </div>
        <ProgressBar className="mt-3" value={(completed.size / Math.max(1, project.steps.length)) * 100} />
        <details className="group mt-3.5 text-[13px]">
          <summary className="cursor-pointer list-none text-muted hover:text-ink">
            <span className="group-open:hidden">About this build</span>
            <span className="hidden group-open:inline">Hide details</span>
          </summary>
          <div className="mt-2.5 flex flex-col gap-2 text-muted">
            <p className="m-0 leading-[1.5]">{project.tagline}</p>
            <p className="m-0 font-mono text-[12px] text-faint">
              {project.dimensionsLabel} · {project.difficulty} · {shortTime(project.estimatedTime)} · {project.mcVersion}
            </p>
            <button type="button" onClick={onExport} className="inline-flex items-center gap-1.5 self-start text-ink hover:text-now-light">
              <Download className="h-3.5 w-3.5" /> Export file
            </button>
          </div>
        </details>
      </div>
      <div className="flex flex-col gap-4 px-2 py-4">
        {project.phases.map((phase) => {
          const steps = project.steps.filter((s) => s.phase === phase.id);
          if (steps.length === 0) return null;
          return (
            <div key={phase.id} className="flex flex-col gap-0.5">
              <Eyebrow className="px-2 pb-1.5 leading-[1.4]">
                Phase {phase.id} · {phaseName(phase.title)}
              </Eyebrow>
              {steps.map((s) => {
                const isCurrent = s.id === step.id;
                const isDone = completed.has(s.id);
                return (
                  <div key={s.id} className={`flex items-center gap-2 rounded-[8px] pl-2 ${isCurrent ? 'bg-now/15' : 'hover:bg-raised'}`}>
                    <button
                      type="button"
                      onClick={() => onToggleDone(s.id)}
                      aria-label={isDone ? `Mark step ${s.stageNumber} not done` : `Mark step ${s.stageNumber} done`}
                      aria-pressed={isDone}
                      className="grid h-6 w-6 shrink-0 place-items-center"
                    >
                      {isDone ? (
                        <Check className="h-4 w-4 text-placed" strokeWidth={2.5} />
                      ) : isCurrent ? (
                        <span className="h-3.5 w-3.5 rounded-[3px] bg-now" />
                      ) : (
                        <span className="h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-[#52525B]" />
                      )}
                    </button>
                    <button
                      ref={isCurrent ? currentRef : undefined}
                      type="button"
                      onClick={() => onSelect(s.id)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`min-w-0 flex-1 truncate py-1.5 pr-2 text-left text-[14px] ${
                        isCurrent ? 'font-semibold text-now-light' : isDone ? 'text-ink' : 'text-ink/90'
                      }`}
                    >
                      {s.stageNumber} · {s.shortLabel}
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </aside>
  );
};

const BuildBottomBar: React.FC<{ ctx: BuildContext; onSelect: (id: number) => void; onPrev: () => void; onNext: () => void }> = ({
  ctx,
  onSelect,
  onPrev,
  onNext,
}) => {
  const { project, step, stepIndex, completed } = ctx;
  const first = project.phases[0];
  const last = project.phases[project.phases.length - 1];
  return (
    <div className="flex h-[92px] shrink-0 items-center gap-4 border-t border-line bg-panel px-5">
      <Button onClick={onPrev} disabled={stepIndex === 0} data-key="←" aria-keyshortcuts="ArrowLeft">
        Previous
      </Button>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <StepSegmentsBar steps={project.steps} currentStepId={step.id} completedSteps={completed} onSelectStep={onSelect} height={14} />
        <div className="flex items-center justify-between gap-3 text-[13px]">
          <span className="truncate text-faint">{first ? `Phase ${first.id}` : ''}</span>
          <span className="truncate font-semibold text-ink">
            Step {step.stageNumber} of {project.steps.length} · {step.shortLabel}
          </span>
          <span className="truncate text-faint">{last && last !== first ? `Phase ${last.id}` : ''}</span>
        </div>
      </div>
      <Button variant="primary" onClick={onNext} disabled={stepIndex >= project.steps.length - 1} data-key="→" aria-keyshortcuts="ArrowRight">
        Next step
      </Button>
    </div>
  );
};

const BuildInspector: React.FC<{
  ctx: BuildContext;
  lit: string | null;
  onLight: (blockId: string) => void;
  onToggleSub: (key: string) => void;
  onDone: () => void;
  narrow?: boolean;
}> = ({ ctx, lit, onLight, onToggleSub, onDone, narrow }) => {
  const { step, stepBlocks, checked, completed } = ctx;
  const total = stepBlocks.reduce((a, b) => a + b.count, 0);
  const subDone = step.instructions.filter((_, i) => checked.has(`${step.id}-${i}`)).length;
  const isDone = completed.has(step.id);
  return (
    <aside className={`flex shrink-0 flex-col border-l border-line bg-panel ${narrow ? 'w-[300px]' : 'w-[344px]'}`} aria-label="This step">
      <div className="cl-scroll flex-1 overflow-y-auto">
        <div className="border-b border-line px-[18px] pb-4 pt-5">
          <Eyebrow tone="now">
            Step {step.stageNumber} · Phase {step.phase}
          </Eyebrow>
          <h2 className="m-0 mt-1.5 font-display text-[28px] font-bold leading-[1.05] tracking-[-0.03em]">{step.shortLabel}</h2>
          <p className="m-0 mt-2 text-[14px] leading-[1.5] text-muted">{step.subtitle}</p>
        </div>
        <div className="border-b border-line px-[18px] py-4">
          <div className="mb-2.5 flex items-center justify-between">
            <Eyebrow>Blocks · {total.toLocaleString()}</Eyebrow>
            <span className="text-[13px] text-faint">Click to light up</span>
          </div>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {stepBlocks.map(({ blockId, count }) => {
              const def = VANILLA_BLOCKS[blockId];
              const on = lit === blockId;
              return (
                <li key={blockId}>
                  <button
                    type="button"
                    onClick={() => onLight(blockId)}
                    aria-pressed={on}
                    className={`flex w-full items-center gap-3 rounded-[9px] px-2.5 py-2 text-left ${
                      on ? 'bg-now/15 ring-1 ring-now/50' : 'bg-raised hover:bg-[#232327]'
                    }`}
                  >
                    <Swatch src={getBlockSwatchUrl(blockId)} size={24} />
                    <span className="min-w-0 flex-1 truncate text-[14px]">{def?.name ?? blockId}</span>
                    <span className="font-mono text-[13px] font-semibold tabular-nums">{count.toLocaleString()}</span>
                    {count >= 64 && <span className="w-[72px] text-right font-mono text-[11px] text-faint">{stackLabel(count)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        {step.instructions.length > 0 && (
          <div className="px-[18px] py-4">
            <Eyebrow className="mb-3 block">
              Place · {subDone} of {step.instructions.length} done
            </Eyebrow>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {step.instructions.map((ins, i) => {
                const key = `${step.id}-${i}`;
                const on = checked.has(key);
                return (
                  <li key={key}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" className="cl-check cl-placed mt-0.5" checked={on} onChange={() => onToggleSub(key)} />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className={`text-[14px] leading-[1.35] ${on ? 'text-faint line-through' : 'text-ink'}`}>{ins.title}</span>
                        {!on && ins.detail && <span className="text-[13px] leading-[1.45] text-muted">{ins.detail}</span>}
                        {ins.coords && <span className="font-mono text-[12px] text-now-light">{ins.coords}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            {step.kidJob && (
              <p className="m-0 mt-4 rounded-[10px] border border-line px-3.5 py-3 text-[13px] leading-[1.5] text-muted">
                <span className="font-semibold text-ink">Co-op job:</span> {step.kidJob}
              </p>
            )}
            {step.symmetryTip && (
              <p className="m-0 mt-2.5 text-[13px] leading-[1.5] text-faint">
                <span className="font-semibold text-muted">Tip:</span> {step.symmetryTip}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="border-t border-line p-[18px]">
        <Button variant="placed" size="lg" className="w-full" onClick={onDone} aria-keyshortcuts="Space">
          {isDone ? `Step ${step.stageNumber} done · undo` : `Mark step ${step.stageNumber} done`}
          {!isDone && <kbd className="font-mono text-[11px] font-normal text-placed/70">Space</kbd>}
        </Button>
      </div>
    </aside>
  );
};

const PhoneBuild: React.FC<{
  ctx: BuildContext;
  stage: React.ReactNode;
  store: CubelightStore;
  onBack: () => void;
  onSelect: (id: number) => void;
  onDoneNext: () => void;
  onPrev: () => void;
}> = ({ ctx, stage, store, onBack, onSelect, onDoneNext, onPrev }) => {
  const { project, step, stepIndex, completed, checked, stepBlocks } = ctx;
  const total = stepBlocks.reduce((a, b) => a + b.count, 0);
  const isLast = stepIndex >= project.steps.length - 1;
  return (
    <div className="flex min-h-dvh flex-col bg-bedrock">
      <header className="cl-titlebar sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-bedrock ">
        <button type="button" onClick={onBack} aria-label="Back to the library" className="grid h-10 w-10 place-items-center text-ink">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h1 className="m-0 min-w-0 flex-1 truncate font-display text-[17px] font-bold">{project.title}</h1>
        <span className="mr-2 rounded-full border border-line bg-panel px-2.5 py-1 font-mono text-[12px] text-now-light">
          {step.stageNumber} / {project.steps.length}
        </span>
      </header>
      <div className="relative h-[42dvh] min-h-[260px] border-b border-line">{stage}</div>
      <div className="flex flex-1 flex-col gap-4 px-4 pb-28 pt-4">
        <StepSegmentsBar steps={project.steps} currentStepId={step.id} completedSteps={completed} onSelectStep={onSelect} height={6} />
        <div>
          <Eyebrow tone="now">
            Step {step.stageNumber} · {total.toLocaleString()} blocks
          </Eyebrow>
          <h2 className="m-0 mt-1 font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em]">{step.shortLabel}</h2>
          <p className="m-0 mt-1.5 text-[15px] leading-[1.45] text-muted">{step.subtitle}</p>
        </div>
        <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
          {stepBlocks.slice(0, 9).map(({ blockId, count }) => (
            <li key={blockId} className="flex flex-col gap-1 rounded-[10px] bg-panel p-2.5">
              <Swatch src={getBlockSwatchUrl(blockId)} size={22} />
              <span className="font-mono text-[14px] font-semibold">{count.toLocaleString()}</span>
              <span className="truncate text-[12px] text-muted">{VANILLA_BLOCKS[blockId]?.name ?? blockId}</span>
            </li>
          ))}
        </ul>
        {stepBlocks.length > 9 && <p className="m-0 -mt-2 text-[12px] text-faint">+{stepBlocks.length - 9} more block types</p>}
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {step.instructions.map((ins, i) => {
            const key = `${step.id}-${i}`;
            const on = checked.has(key);
            return (
              <li key={key}>
                <label className="cl-row -mx-2 flex min-h-11 cursor-pointer items-start gap-3 rounded-[10px] px-2 py-1.5">
                  <input
                    type="checkbox"
                    className="cl-check cl-placed mt-0.5 h-[22px] w-[22px]"
                    checked={on}
                    onChange={() => store.actions.toggleSubStep(project.id, key)}
                  />
                  <span className={`text-[15px] leading-[1.4] ${on ? 'text-faint line-through' : 'text-ink'}`}>
                    {ins.title} {ins.coords && <span className="whitespace-nowrap font-mono text-[12px] text-now-light">{ins.coords}</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        {step.kidJob && (
          <p className="m-0 rounded-[10px] border border-line px-3.5 py-3 text-[14px] leading-[1.5] text-muted">
            <span className="font-semibold text-ink">Co-op job:</span> {step.kidJob}
          </p>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t border-line bg-bedrock px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
        <Button size="lg" className="h-14 px-5" onClick={onPrev} disabled={stepIndex === 0}>
          Back
        </Button>
        <Button variant="primary" size="lg" className="h-14 flex-1 text-[17px]" onClick={onDoneNext}>
          {isLast ? (completed.has(step.id) ? 'All steps done' : 'Done · last step') : 'Done · next step'}
        </Button>
      </div>
    </div>
  );
};

const OpenOnPhoneDialog: React.FC<{ open: boolean; onClose: () => void; title: string; note?: React.ReactNode }> = ({
  open,
  onClose,
  title,
  note,
}) => {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Open on your phone"
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <p className="m-0 text-[14px] leading-[1.55] text-muted">
        Open this link on a phone or tablet next to the game. It opens {title} at this step, with a big “Done · next step” button.
      </p>
      <div className="mt-3.5 flex gap-2">
        <input readOnly value={url} aria-label="Link to this build" className="h-10 min-w-0 flex-1 rounded-[9px] border border-line bg-bedrock px-3 font-mono text-[12px] text-ink" onFocus={(e) => e.currentTarget.select()} />
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            } catch {
              /* clipboard refused */
            }
          }}
        >
          <Copy className="h-4 w-4" />
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      {note && <div className="mt-3.5 text-[13px] leading-[1.5] text-faint">{note}</div>}
    </Dialog>
  );
};
