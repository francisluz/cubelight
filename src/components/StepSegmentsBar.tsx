import React from 'react';
import type { ManualStep } from '../data/manualSteps';

interface StepSegmentsBarProps {
  steps: ManualStep[];
  currentStepId?: number;
  completedSteps: Set<number>;
  /** Makes each segment a button that jumps to its step. */
  onSelectStep?: (stepId: number) => void;
  height?: number;
  className?: string;
}

/**
 * The segmented step bar from the canvas: one segment a step,
 * green = placed, amber = the step you're on, graphite = still to come.
 */
export const StepSegmentsBar: React.FC<StepSegmentsBarProps> = ({
  steps,
  currentStepId,
  completedSteps,
  onSelectStep,
  height = 8,
  className = '',
}) => (
  <div className={`flex w-full gap-1 ${className}`} role={onSelectStep ? 'group' : 'img'} aria-label={`${completedSteps.size} of ${steps.length} steps done`}>
    {steps.map((step) => {
      const isCurrent = step.id === currentStepId;
      const isDone = completedSteps.has(step.id);
      const tone = isCurrent
        ? 'bg-now ring-2 ring-now/35'
        : isDone
          ? 'bg-placed'
          : 'bg-line';
      const style = { height };
      return onSelectStep ? (
        <button
          key={step.id}
          type="button"
          onClick={() => onSelectStep(step.id)}
          aria-label={`Step ${step.stageNumber ?? step.id}: ${step.shortLabel}${isDone ? ', done' : ''}`}
          aria-current={isCurrent ? 'step' : undefined}
          title={`${step.stageNumber ?? step.id} · ${step.shortLabel}`}
          style={style}
          className={`min-w-0 flex-1 rounded-[3px] transition-colors hover:opacity-80 ${tone}`}
        />
      ) : (
        <span key={step.id} style={style} className={`min-w-0 flex-1 rounded-[3px] ${tone}`} />
      );
    })}
  </div>
);
