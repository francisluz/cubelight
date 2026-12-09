import React, { useCallback, useEffect, useRef } from 'react';
import { ChevronDown, ChevronLeft, ChevronUp, EyeOff, LocateFixed, Minimize2, X } from 'lucide-react';
import type { ManualStep } from '../data/manualSteps';
import type { BuildProject } from '../types/project';
import { VANILLA_BLOCKS, getBlockSwatchUrl } from '../data/blocks';
import { CubelightMarkSmall } from './brand/CubelightMark';
import { StepSegmentsBar } from './StepSegmentsBar';
import { Swatch } from './ui';
import type { ViewportViewMode } from './VoxelStage3D';

type CameraView = 'front' | 'side' | 'top' | 'inside';

export interface FocusHudProps {
  compact: boolean;
  /** Panels faded after a few idle seconds (desktop only). */
  faded: boolean;
  project: BuildProject;
  currentStep: ManualStep;
  currentStepBlocks: { blockId: string; count: number }[];
  completedSteps: Set<number>;
  checkedSubSteps: Set<string>;
  highlightedBlockId: string | null;
  viewMode: ViewportViewMode;
  onChangeViewMode: (mode: ViewportViewMode) => void;
  onToggleHighlightBlock: (blockId: string) => void;
  onToggleSubStep: (key: string) => void;
  onSelectStep: (stepId: number) => void;
  onDoneNext: () => void;
  onExit: () => void;
  onHide: () => void;
  folded: boolean;
  onToggleFold: () => void;
  cameraViews: [CameraView, string][];
  onSnap: (view: CameraView) => void;
  /** Glide the camera back to where this step's view starts. */
  onRecenter: () => void;
  layer: { min: number; max: number; value: number; onChange: (y: number) => void } | null;
  onHudHover: (hovering: boolean) => void;
  /** Report how much of the view the panels cover (px from the top and bottom), so the build is framed above the step card. */
  onFrame?: (top: number, bottom: number) => void;
}

/** Watch the bottom panel's height and report the covered strips; clear them when Focus mode ends. */
function useFrameInsets(onFrame: FocusHudProps['onFrame'], top: number, gap: number) {
  const report = useRef(onFrame);
  report.current = onFrame;
  const observer = useRef<ResizeObserver | null>(null);
  useEffect(
    () => () => {
      observer.current?.disconnect();
      report.current?.(0, 0);
    },
    []
  );
  // A callback ref, so folding (which swaps the card for the slim bar) re-measures.
  return useCallback(
    (el: HTMLElement | null) => {
      observer.current?.disconnect();
      if (!el) return;
      const send = () => report.current?.(top, Math.round(el.getBoundingClientRect().height) + gap);
      send();
      observer.current = new ResizeObserver(send);
      observer.current.observe(el);
    },
    [top, gap]
  );
}

const PANEL = 'border border-line bg-panel/95 backdrop-blur-sm';

const VIEW_MODES: Record<'wide' | 'compact', readonly (readonly [ViewportViewMode, string])[]> = {
  wide: [
    ['current-step', 'This step'],
    ['ghost', 'Ghost the rest'],
    ['layer', 'One layer'],
    ['completed', 'Finished build'],
  ],
  compact: [
    ['current-step', 'This step'],
    ['ghost', 'Ghost'],
    ['layer', 'Layer'],
    ['completed', 'Finished'],
  ],
};

/** Focus mode: just the build, with a few fixed, quiet controls (canvas: Focus mode, redesign). */
export const FocusHud: React.FC<FocusHudProps> = (props) => (props.compact ? <PhoneFocus {...props} /> : <DesktopFocus {...props} />);

const ViewSwitch: React.FC<{ value: ViewportViewMode; onChange: (m: ViewportViewMode) => void; compact: boolean; className?: string }> = ({
  value,
  onChange,
  compact,
  className = '',
}) => (
  <div role="group" aria-label="What the stage shows" className={`flex items-center gap-0.5 rounded-[12px] p-1 ${PANEL} ${className}`}>
    {VIEW_MODES[compact ? 'compact' : 'wide'].map(([mode, label]) => (
      <button
        key={mode}
        type="button"
        aria-pressed={value === mode}
        onClick={() => onChange(mode)}
        className={`rounded-[8px] text-[13px] transition-colors ${compact ? 'h-10 px-2.5' : 'h-[30px] px-3'} ${
          value === mode ? 'bg-raised font-semibold text-ink' : 'font-medium text-muted hover:text-ink'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
);

const LayerSlider: React.FC<{ layer: NonNullable<FocusHudProps['layer']>; className: string }> = ({ layer, className }) => (
  <div className={`flex w-11 flex-col items-center gap-2 rounded-[12px] px-1.5 py-2.5 ${PANEL} ${className}`}>
    <span className="font-mono text-[11px] text-faint">Y</span>
    <input
      type="range"
      min={layer.min}
      max={layer.max}
      value={layer.value}
      onChange={(e) => layer.onChange(Number(e.target.value))}
      aria-label="Layer height"
      className="cl-vslider flex-1"
    />
    <span className="font-mono text-[12px] tabular-nums text-now-light">{layer.value}</span>
  </div>
);

function useStepFacts(p: FocusHudProps) {
  const steps = p.project.steps;
  const index = Math.max(0, steps.findIndex((s) => s.id === p.currentStep.id));
  const stepNo = p.currentStep.stageNumber ?? index + 1;
  const total = p.currentStepBlocks.reduce((a, b) => a + b.count, 0);
  const placed = p.currentStep.instructions.filter((_, i) => p.checkedSubSteps.has(`${p.currentStep.id}-${i}`)).length;
  const isLast = index >= steps.length - 1;
  const pct = Math.round((p.completedSteps.size / Math.max(1, steps.length)) * 100);
  const prev = index > 0 ? steps[index - 1] : null;
  return { steps, index, stepNo, total, placed, isLast, pct, prev };
}

const DesktopFocus: React.FC<FocusHudProps> = (p) => {
  const f = useStepFacts(p);
  const frameRef = useFrameInsets(p.onFrame, 64, 32);
  const hover = {
    onMouseEnter: () => p.onHudHover(true),
    onMouseLeave: () => p.onHudHover(false),
  };
  const fade = `transition-opacity duration-300 ${p.faded ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'}`;
  const doneLabel = f.isLast ? (p.completedSteps.has(p.currentStep.id) ? 'All steps done' : 'Done, last step') : 'Done, next step';

  return (
    <>
      <div
        {...hover}
        className={`absolute top-3 z-20 flex h-10 max-w-[30vw] items-center gap-3 rounded-[10px] pl-2.5 pr-3.5 ${PANEL} ${fade}`}
        style={{ left: 'calc(var(--cl-tb-left) + 12px)' }}
      >
        <CubelightMarkSmall size={20} />
        <span className="min-w-0 truncate text-[14px] font-semibold text-ink">{p.project.title}</span>
        <span className="h-1 w-16 shrink-0 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <span className="block h-1 rounded-full bg-placed" style={{ width: `${f.pct}%` }} />
        </span>
        <span className="shrink-0 font-mono text-[12px] tabular-nums text-muted">{f.pct}%</span>
      </div>

      <div {...hover} className={`absolute left-1/2 top-3 z-20 -translate-x-1/2 ${fade}`}>
        <ViewSwitch value={p.viewMode} onChange={p.onChangeViewMode} compact={false} />
      </div>

      <div {...hover} className={`absolute top-3 z-20 flex gap-2 ${fade}`} style={{ right: 'calc(var(--cl-tb-right) + 16px)' }}>
        <button
          type="button"
          onClick={p.onHide}
          className={`inline-flex h-10 items-center gap-2 rounded-[10px] px-3 text-[13px] font-medium text-ink/90 hover:text-ink ${PANEL}`}
        >
          <EyeOff className="h-4 w-4" />
          Hide panels <kbd className="font-mono text-[11px] text-faint">H</kbd>
        </button>
        <button
          type="button"
          onClick={p.onExit}
          className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-now/45 bg-now/15 px-3 text-[13px] font-semibold text-now-light backdrop-blur-sm hover:bg-now/25"
        >
          <Minimize2 className="h-4 w-4" />
          Exit focus <kbd className="font-mono text-[11px] font-normal text-now-light/70">Esc</kbd>
        </button>
      </div>

      {p.layer && (
        <div {...hover} className={`absolute right-4 top-[72px] z-20 ${p.folded ? 'bottom-[96px]' : 'bottom-[300px]'} ${fade}`}>
          <LayerSlider layer={p.layer} className="h-full" />
        </div>
      )}

      <div
        {...hover}
        role="group"
        aria-label="Camera"
        className={`absolute left-4 z-20 flex items-center gap-0.5 rounded-[10px] p-1 font-mono text-[12px] max-[1639px]:top-[64px] min-[1640px]:bottom-5 ${PANEL} ${fade}`}
      >
        <button type="button" onClick={p.onRecenter} title="Back to the starting view (0)" className="inline-flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-ink hover:bg-raised">
          <LocateFixed className="h-3.5 w-3.5" />
          Recenter
        </button>
        <span className="mx-0.5 h-5 w-px bg-line" aria-hidden="true" />
        {p.cameraViews.map(([view, label]) => (
          <button key={view} type="button" onClick={() => p.onSnap(view)} className="h-8 rounded-[7px] px-2.5 text-ink hover:bg-raised">
            {label}
          </button>
        ))}
      </div>

      {p.folded ? (
        <section
          ref={frameRef}
          {...hover}
          aria-label={`Step ${f.stepNo} of ${f.steps.length}`}
          className={`absolute bottom-5 left-1/2 z-20 flex h-[52px] w-[min(520px,calc(100vw-32px))] -translate-x-1/2 items-center gap-4 rounded-[14px] pl-[18px] pr-2 ${PANEL} ${fade}`}
        >
          <span className="flex min-w-0 shrink items-baseline gap-2 text-[13px]">
            <span className="shrink-0 font-mono text-[12px] text-now-light">
              {f.stepNo} / {f.steps.length}
            </span>
            <span className="truncate font-semibold text-ink">{p.currentStep.shortLabel}</span>
          </span>
          <StepSegmentsBar
            steps={f.steps}
            currentStepId={p.currentStep.id}
            completedSteps={p.completedSteps}
            onSelectStep={p.onSelectStep}
            height={8}
            className="min-w-[120px] flex-1"
          />
          <button
            type="button"
            onClick={p.onToggleFold}
            aria-label="Show the step (C)"
            aria-expanded={false}
            title="Show the step (C)"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] border border-line text-ink hover:bg-raised"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </section>
      ) : (
        <section
          ref={frameRef}
          {...hover}
          aria-label={`Step ${f.stepNo}`}
          className={`absolute bottom-5 left-1/2 z-20 flex w-[min(760px,calc(100vw-32px))] -translate-x-1/2 flex-col gap-3.5 rounded-[14px] px-5 py-4 ${PANEL} ${fade}`}
        >
          <div className="flex gap-6">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-now-light">
                Step {f.stepNo} of {f.steps.length} · Phase {p.currentStep.phase}
              </span>
              <h2 className="m-0 font-display text-[24px] font-bold leading-[1.1] tracking-[-0.02em] text-ink">{p.currentStep.shortLabel}</h2>
              {p.currentStep.instructions.length > 0 ? (
                <ul className="cl-scroll m-0 flex max-h-[min(24vh,168px)] list-none flex-col gap-1.5 overflow-y-auto p-0 pr-1">
                  {p.currentStep.instructions.map((ins, i) => {
                    const key = `${p.currentStep.id}-${i}`;
                    const on = p.checkedSubSteps.has(key);
                    return (
                      <li key={key}>
                        <label className="cl-row -mx-1.5 flex cursor-pointer items-start gap-2.5 rounded-[8px] px-1.5 py-0.5">
                          <input type="checkbox" className="cl-check cl-placed mt-0.5" checked={on} onChange={() => p.onToggleSubStep(key)} />
                          <span className={`text-[13px] leading-[1.45] ${on ? 'text-faint line-through' : 'text-ink'}`}>
                            {ins.title}
                            {!on && ins.coords && <span className="ml-1.5 whitespace-nowrap font-mono text-[12px] text-now-light">{ins.coords}</span>}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="m-0 text-[13px] leading-[1.45] text-muted">{p.currentStep.subtitle}</p>
              )}
            </div>
            <div className="flex w-[236px] shrink-0 flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-faint">Blocks · {f.total.toLocaleString()}</span>
                <button
                  type="button"
                  onClick={p.onToggleFold}
                  aria-label="Fold to progress (C)"
                  aria-expanded
                  title="Fold to progress (C)"
                  className="-my-1.5 -mr-1.5 grid h-8 w-8 place-items-center rounded-[8px] border border-line text-muted hover:text-ink"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
              <ul className="cl-scroll m-0 flex max-h-[min(24vh,168px)] list-none flex-col gap-1.5 overflow-y-auto p-0 pr-0.5">
              {p.currentStepBlocks.map(({ blockId, count }) => {
                const on = p.highlightedBlockId === blockId;
                return (
                  <li key={blockId}>
                  <button
                    type="button"
                    onClick={() => p.onToggleHighlightBlock(blockId)}
                    aria-pressed={on}
                    className={`flex h-8 w-full items-center gap-2.5 rounded-[8px] px-2 text-left text-[13px] ${on ? 'bg-now/15 ring-1 ring-now/50' : 'bg-raised hover:bg-[#232327]'}`}
                  >
                    <Swatch src={getBlockSwatchUrl(blockId)} size={20} />
                    <span className="min-w-0 flex-1 truncate text-ink">{VANILLA_BLOCKS[blockId]?.name ?? blockId}</span>
                    <span className="font-mono text-[12px] tabular-nums text-ink">{count.toLocaleString()}</span>
                  </button>
                  </li>
                );
              })}
              </ul>
            </div>
          </div>
          <div className="flex items-center gap-4 border-t border-line pt-3.5">
            <button
              type="button"
              disabled={!f.prev}
              onClick={() => f.prev && p.onSelectStep(f.prev.id)}
              className="h-10 rounded-[9px] border border-line px-3.5 text-[14px] font-medium text-ink/90 hover:text-ink disabled:opacity-40"
            >
              Previous
            </button>
            <StepSegmentsBar
              steps={f.steps}
              currentStepId={p.currentStep.id}
              completedSteps={p.completedSteps}
              onSelectStep={p.onSelectStep}
              height={10}
              className="flex-1"
            />
            <button
              type="button"
              onClick={p.onDoneNext}
              className="inline-flex h-10 items-center gap-2.5 rounded-[9px] bg-now px-4 text-[14px] font-semibold text-[#1A1206] hover:bg-now-light"
            >
              {doneLabel} <kbd className="font-mono text-[11px] font-normal text-[#5C3B06]">Space</kbd>
            </button>
          </div>
        </section>
      )}
    </>
  );
};

const PhoneFocus: React.FC<FocusHudProps> = (p) => {
  const f = useStepFacts(p);
  const frameRef = useFrameInsets(p.onFrame, 68, 8);
  const doneLabel = f.isLast ? (p.completedSteps.has(p.currentStep.id) ? 'All steps done' : 'Done, last step') : 'Done, next step';
  return (
    <>
      <div className="pointer-events-auto absolute inset-x-3 z-20 flex items-center justify-between" style={{ top: 'max(12px, env(safe-area-inset-top))' }}>
        <button type="button" onClick={p.onExit} aria-label="Exit focus" className={`grid h-11 w-11 place-items-center rounded-[12px] text-ink ${PANEL}`}>
          <X className="h-[18px] w-[18px]" />
        </button>
        <div className={`flex h-9 items-center gap-2.5 rounded-full px-3 ${PANEL}`} aria-label={`Step ${f.stepNo} of ${f.steps.length}, ${f.pct}% built`}>
          <span className="font-mono text-[12px] text-now-light">
            {f.stepNo} / {f.steps.length}
          </span>
          <span className="h-1 w-14 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <span className="block h-1 rounded-full bg-placed" style={{ width: `${f.pct}%` }} />
          </span>
        </div>
        <button type="button" onClick={p.onHide} aria-label="Hide panels" className={`grid h-11 w-11 place-items-center rounded-[12px] text-ink ${PANEL}`}>
          <EyeOff className="h-[18px] w-[18px]" />
        </button>
      </div>

      {p.layer && <LayerSlider layer={p.layer} className="pointer-events-auto absolute right-3 top-[72px] z-20 h-[38dvh]" />}

      <div ref={frameRef} className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5">
        <div className="flex w-full items-center justify-center gap-2 px-3">
          <ViewSwitch value={p.viewMode} onChange={p.onChangeViewMode} compact />
          <button
            type="button"
            onClick={p.onRecenter}
            aria-label="Recenter the view"
            className={`grid h-[50px] w-11 shrink-0 place-items-center rounded-[12px] text-ink ${PANEL}`}
          >
            <LocateFixed className="h-[18px] w-[18px]" />
          </button>
        </div>
        <section
          aria-label={`Step ${f.stepNo}`}
          className="flex w-full flex-col gap-2.5 rounded-t-[18px] border-t border-line bg-panel px-4 pt-1"
          style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onClick={p.onToggleFold}
            aria-expanded={!p.folded}
            aria-label={p.folded ? 'Show the step' : 'Fold to progress'}
            className="-mx-4 flex h-6 items-center justify-center"
          >
            <span className="h-1 w-10 rounded-full bg-[#3F3F46]" />
          </button>
          {p.folded ? (
            <div className="flex items-center gap-3 pb-1">
              <span className="flex min-w-0 shrink items-baseline gap-2 text-[14px]">
                <span className="shrink-0 font-mono text-[12px] text-now-light">
                  {f.stepNo} / {f.steps.length}
                </span>
                <span className="truncate font-semibold text-ink">{p.currentStep.shortLabel}</span>
              </span>
              <StepSegmentsBar steps={f.steps} currentStepId={p.currentStep.id} completedSteps={p.completedSteps} height={6} className="min-w-[96px] flex-1" />
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="m-0 min-w-0 truncate font-display text-[22px] font-bold tracking-[-0.02em] text-ink">{p.currentStep.shortLabel}</h2>
                {p.currentStep.instructions.length > 0 && (
                  <span className="shrink-0 font-mono text-[12px] text-faint">
                    {f.placed} of {p.currentStep.instructions.length} placed
                  </span>
                )}
              </div>
              <div className="cl-scroll-x -mx-4 flex gap-1.5 overflow-x-auto px-4">
                {p.currentStepBlocks.map(({ blockId, count }) => {
                  const on = p.highlightedBlockId === blockId;
                  return (
                    <button
                      key={blockId}
                      type="button"
                      onClick={() => p.onToggleHighlightBlock(blockId)}
                      aria-pressed={on}
                      aria-label={`${VANILLA_BLOCKS[blockId]?.name ?? blockId}, ${count}`}
                      className={`flex h-[38px] min-w-[calc((100%-12px)/3.3)] shrink-0 grow items-center gap-2 rounded-[9px] px-2 font-mono text-[13px] text-ink ${
                        on ? 'bg-now/15 ring-1 ring-now/50' : 'bg-raised'
                      }`}
                    >
                      <Swatch src={getBlockSwatchUrl(blockId)} size={18} />
                      {count.toLocaleString()}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={!f.prev}
                  onClick={() => f.prev && p.onSelectStep(f.prev.id)}
                  aria-label="Previous step"
                  className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[12px] border border-line text-ink disabled:opacity-40"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button type="button" onClick={p.onDoneNext} className="h-[52px] flex-1 rounded-[12px] bg-now text-[16px] font-semibold text-[#1A1206]">
                  {doneLabel}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
};
