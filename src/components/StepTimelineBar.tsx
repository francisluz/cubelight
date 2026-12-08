import React, { useEffect, useRef } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ManualStep } from '../data/manualSteps';

interface StepTimelineBarProps {
  steps: ManualStep[];
  currentStepId: number;
  completedSteps: Set<number>;
  onSelectStep: (stepId: number) => void;
  compact?: boolean;
}

export const StepTimelineBar: React.FC<StepTimelineBarProps> = ({
  steps,
  currentStepId,
  completedSteps,
  onSelectStep,
  compact = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.id === currentStepId)
  );

  // Keep active step node smoothly centered in the timeline track
  useEffect(() => {
    const container = trackRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLButtonElement>('[data-active-step="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentStepId]);

  const handlePrev = () => {
    if (currentIdx > 0) onSelectStep(steps[currentIdx - 1].id);
  };

  const handleNext = () => {
    if (currentIdx < steps.length - 1) onSelectStep(steps[currentIdx + 1].id);
  };

  return (
    <div
      className={`w-full shrink-0 select-none ${
        compact
          ? 'px-3 py-2.5'
          : 'frosted-panel px-4 py-2.5 border-t border-black/10 dark:border-white/[0.1] bg-white/74 dark:bg-[#141416]/72'
      }`}
    >
      {/* Connected Amber Step Node Track */}
      <div
        ref={trackRef}
        className="w-full overflow-x-auto pb-1.5 pt-1"
        aria-label="Construction steps timeline"
      >
        <div className="flex items-start w-max mx-auto px-2">
          {steps.map((step, idx) => {
            const isActive = step.id === currentStepId;
            const isDone = completedSteps.has(step.id);
            const isPast = idx < currentIdx;
            const lineCompleted = idx < currentIdx || isDone;

            return (
              <div key={step.id} className="flex items-start">
                <button
                  type="button"
                  data-active-step={isActive ? 'true' : undefined}
                  onClick={() => onSelectStep(step.id)}
                  title={`Step ${step.id}: ${step.title}`}
                  className="group flex flex-col items-center focus:outline-none w-10 shrink-0"
                >
                  <span
                    className={`relative flex items-center justify-center rounded-full transition-all ${
                      isActive
                        ? 'w-5 h-5 bg-amber-500 text-white ring-4 ring-amber-500/25 shadow-xs'
                        : isDone
                        ? 'w-4 h-4 mt-0.5 bg-amber-500 text-white group-hover:scale-110'
                        : isPast
                        ? 'w-4 h-4 mt-0.5 bg-amber-500/35 border border-amber-500 text-amber-600 dark:text-amber-300 group-hover:bg-amber-500/50'
                        : 'w-4 h-4 mt-0.5 bg-[#FFFFFF] dark:bg-[#222226] border border-[#A1A1AA] dark:border-[#52525B] group-hover:border-amber-500'
                    }`}
                  >
                    {isDone && !isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    {isActive && <span className="w-2 h-2 rounded-full bg-white" />}
                  </span>
                  <span
                    className={`mt-1 font-mono text-[11px] tabular-nums leading-none transition-colors ${
                      isActive
                        ? 'font-bold text-[#18181B] dark:text-[#F4F4F5]'
                        : isDone || isPast
                        ? 'text-[#4B5563] dark:text-[#B4B4BC]'
                        : 'text-[#6B7280] dark:text-[#787880] group-hover:text-[#18181B] dark:group-hover:text-[#E5E7EB]'
                    }`}
                  >
                    {step.id}
                  </span>
                </button>

                {idx < steps.length - 1 && (
                  <div
                    className={`h-[2px] w-4 sm:w-6 mt-[9px] shrink-0 transition-colors ${
                      lineCompleted
                        ? 'bg-amber-500'
                        : 'bg-[#D1D5DB] dark:bg-[#35353A]'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls Row: < Previous | Step X of Y | Next step > */}
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIdx <= 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.06] text-[#18181B] dark:text-[#E5E7EB] hover:bg-black/5 dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-[#B4B4BC] font-medium tabular-nums min-w-0">
          <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5] whitespace-nowrap">
            Step {currentIdx + 1} of {steps.length}
          </span>
          <span aria-hidden="true" className="hidden md:inline text-[#CBD5E1] dark:text-[#3E3E44]">·</span>
          <span className="hidden md:inline truncate max-w-[240px] text-[#6B7280] dark:text-[#A1A1AA]">
            {steps[currentIdx]?.shortLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNext}
          disabled={currentIdx >= steps.length - 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white border border-amber-500/80 disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-xs whitespace-nowrap"
        >
          <span>Next step</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
