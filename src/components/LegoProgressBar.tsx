import React from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ManualStep } from '../data/manualSteps';

interface LegoProgressBarProps {
  projectNumber: string;
  projectTitle: string;
  steps: ManualStep[];
  currentStepId: number;
  completedSteps: Set<number>;
  onSelectStep: (stepId: number) => void;
  onOpenLibrary: () => void;
}

export const LegoProgressBar: React.FC<LegoProgressBarProps> = ({
  projectNumber,
  projectTitle,
  steps,
  currentStepId,
  completedSteps,
  onSelectStep,
  onOpenLibrary,
}) => {
  const completedCount = completedSteps.size;
  const pct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;
  const currentIndex = steps.findIndex((s) => s.id === currentStepId);

  const gridColsClass =
    steps.length <= 3
      ? 'grid-cols-3'
      : steps.length <= 6
      ? 'grid-cols-3 sm:grid-cols-6'
      : steps.length <= 8
      ? 'grid-cols-4 sm:grid-cols-8'
      : 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-12';

  return (
    <section
      aria-label="Build manual progress"
      className="bg-white border-b border-[#DCE4EE]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3">
        {/* Top summary line */}
        <div className="flex items-center justify-between gap-4 mb-2.5">
          <div className="flex items-center gap-2.5 text-xs text-[#475569] min-w-0">
            <button
              type="button"
              onClick={onOpenLibrary}
              className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D9488] hover:underline shrink-0"
              title="Switch build project"
            >
              Project {projectNumber}
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#0F172A] truncate">{projectTitle}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="font-mono tabular-nums hidden sm:inline shrink-0">
              {completedCount} / {steps.length} built ({pct}%)
            </span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden lg:inline text-[#64748B] truncate">
              Click any step or use ← / → keys · F for full screen
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => currentIndex > 0 && onSelectStep(steps[currentIndex - 1].id)}
              disabled={currentIndex <= 0}
              aria-label="Previous step"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#DCE4EE] text-[#334155] hover:bg-[#F6F8FB] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              onClick={() => currentIndex < steps.length - 1 && onSelectStep(steps[currentIndex + 1].id)}
              disabled={currentIndex >= steps.length - 1}
              aria-label="Next step"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#DCE4EE] text-[#334155] hover:bg-[#F6F8FB] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Clickable LEGO Step Segments */}
        <div className={`grid ${gridColsClass} gap-1.5`}>
          {steps.map((step) => {
            const isActive = step.id === currentStepId;
            const isDone = completedSteps.has(step.id);
            const isBuilt = step.id <= currentStepId;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectStep(step.id)}
                aria-current={isActive ? 'step' : undefined}
                className={`group relative flex flex-col items-start px-2.5 py-1.5 rounded-lg border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                  isActive
                    ? 'bg-[#0D9488] border-[#0D9488] text-white shadow-xs'
                    : isDone
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] hover:border-[#0D9488]'
                    : isBuilt
                    ? 'bg-[#F1F5FA] border-[#CBD5E1] text-[#0F172A] hover:border-[#0D9488]'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      isActive ? 'text-white' : isDone ? 'text-[#059669]' : 'text-[#64748B]'
                    }`}
                  >
                    {String(step.id).padStart(2, '0')}
                  </span>
                  {isDone && (
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#059669]'}`}
                      aria-label="Completed"
                    />
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium truncate w-full mt-0.5 ${
                    isActive ? 'text-white' : 'text-current'
                  }`}
                >
                  {step.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
