import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Grid2x2,
  Image as ImageIcon,
  ShieldCheck,
  Smile,
} from 'lucide-react';
import { VANILLA_BLOCKS, formatStacks, getBlockSwatchUrl } from '../data/blocks';
import type { ManualStep } from '../data/manualSteps';

interface StepManualPanelProps {
  step: ManualStep;
  totalSteps: number;
  totalStages: number;
  hasReferences: boolean;
  stepBlocks: { blockId: string; count: number }[];
  isCompleted: boolean;
  checkedSubSteps: Set<string>;
  highlightedBlockId: string | null;
  kidModeFocused: boolean;
  onToggleStepComplete: (stepId: number) => void;
  onToggleSubStep: (key: string) => void;
  onToggleHighlightBlock: (blockId: string) => void;
  onNavigateStep: (stepId: number) => void;
  onOpenBlueprint: (blueprintId: string) => void;
  onOpenReference: (sheetIndex: number) => void;
}

export const StepManualPanel: React.FC<StepManualPanelProps> = ({
  step,
  totalSteps,
  totalStages,
  hasReferences,
  stepBlocks,
  isCompleted,
  checkedSubSteps,
  highlightedBlockId,
  kidModeFocused,
  onToggleStepComplete,
  onToggleSubStep,
  onToggleHighlightBlock,
  onNavigateStep,
  onOpenBlueprint,
  onOpenReference,
}) => {
  const totalBlocksInStep = stepBlocks.reduce((acc, b) => acc + b.count, 0);

  return (
    <aside className="bg-white border border-[#DCE4EE] rounded-xl flex flex-col overflow-hidden">
      {/* Page Header — Bold LEGO Manual Step Number + Metadata */}
      <div className="p-5 border-b border-[#E2E8F0]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#64748B] mb-1">
              <span>Phase {step.phase}</span>
              <span aria-hidden="true">·</span>
              <span>Stage {step.stageNumber} of {totalStages}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{step.dimensions}</span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-bold tracking-tight text-[#0D9488] tabular-nums">
                {String(step.id).padStart(2, '0')}
              </span>
              <h1 className="font-display text-xl font-bold text-[#0F172A] leading-snug">
                {step.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleStepComplete(step.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
              isCompleted
                ? 'bg-[#059669] border-[#059669] text-white hover:bg-[#047857]'
                : 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isCompleted ? 'Built' : 'Mark Built'}</span>
          </button>
        </div>

        <p className="mt-2 text-sm text-[#475569] leading-relaxed">{step.subtitle}</p>
      </div>

      {/* Scrollable Booklet Body */}
      <div className="p-5 space-y-5 overflow-y-auto flex-1">
        {/* Kid Co-op Job — Promoted to top when Co-op Mode is toggled */}
        {kidModeFocused && (
          <div className="rounded-lg border border-[#F5D0A9] bg-[#FFFBEB] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#92400E] mb-1">
              <Smile className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>6-Year-Old Co-op Job</span>
            </div>
            <p className="text-sm text-[#78350F] leading-relaxed">{step.kidJob}</p>
            <p className="mt-2 text-xs text-[#92400E]">
              <strong className="font-semibold">Symmetry tip:</strong> {step.symmetryTip}
            </p>
          </div>
        )}

        {/* LEGO Parts Callout Box */}
        <div className="rounded-lg bg-[#F1F5FA] border border-[#DCE4EE] p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="text-xs font-semibold text-[#0F172A]">
              Parts for Step {step.id}
            </h2>
            <span className="font-mono text-[11px] text-[#475569] tabular-nums">
              {totalBlocksInStep.toLocaleString()} blocks · click to locate in 3D
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {stepBlocks.map(({ blockId, count }) => {
              const def = VANILLA_BLOCKS[blockId];
              if (!def) return null;
              const isSelected = highlightedBlockId === blockId;
              return (
                <button
                  key={blockId}
                  type="button"
                  onClick={() => onToggleHighlightBlock(blockId)}
                  title={`${def.name} (${def.mcId}) — click to highlight in 3D`}
                  className={`flex items-center gap-2 p-2 rounded-md border text-left transition-colors ${
                    isSelected
                      ? 'bg-[#0F172A] border-[#0F172A] text-white'
                      : 'bg-white border-[#DCE4EE] text-[#0F172A] hover:border-[#0D9488]'
                  }`}
                >
                  <img
                    src={getBlockSwatchUrl(blockId)}
                    alt={def.name}
                    className="w-7 h-7 rounded-xs border border-black/10 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate leading-tight">{def.name}</p>
                    <p
                      className={`font-mono text-[11px] tabular-nums mt-0.5 ${
                        isSelected ? 'text-[#94A3B8]' : 'text-[#64748B]'
                      }`}
                    >
                      ×{count} ({formatStacks(count)})
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step-by-Step Build Instructions */}
        <div>
          <h2 className="text-xs font-semibold text-[#0F172A] mb-2.5">
            Build Sequence
          </h2>
          <ol className="space-y-2.5">
            {step.instructions.map((item, idx) => {
              const subKey = `${step.id}-${idx}`;
              const checked = checkedSubSteps.has(subKey);
              return (
                <li
                  key={subKey}
                  className={`rounded-lg border p-3 transition-colors ${
                    checked
                      ? 'bg-[#F8FAFC] border-[#E2E8F0] opacity-75'
                      : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleSubStep(subKey)}
                    className="w-full text-left flex items-start gap-2.5"
                  >
                    {checked ? (
                      <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            checked ? 'line-through text-[#64748B]' : 'text-[#0F172A]'
                          }`}
                        >
                          {idx + 1}. {item.title}
                        </span>
                        <span className="font-mono text-[11px] text-[#0D9488] tabular-nums">
                          {item.coords}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Kid Co-op Job (standard placement when Co-op Mode is not pinned) */}
        {!kidModeFocused && (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] mb-1">
              <Smile className="w-4 h-4 text-[#0D9488] shrink-0" />
              <span>6-Year-Old Co-op Job</span>
            </div>
            <p className="text-xs text-[#334155] leading-relaxed">{step.kidJob}</p>
            <p className="mt-2 text-xs text-[#64748B]">
              <strong className="font-medium text-[#334155]">Symmetry tip:</strong> {step.symmetryTip}
            </p>
          </div>
        )}

        {/* Vanilla Verification Fix Note (if draft notes had non-vanilla blocks) */}
        {step.vanillaFixNote && (
          <div className="rounded-lg border border-[#CBE8E4] bg-[#F0FDFA] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E] mb-1">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Vanilla Minecraft Fix</span>
            </div>
            <p className="text-xs text-[#115E59] leading-relaxed">{step.vanillaFixNote}</p>
          </div>
        )}

        {/* Contextual Links to 2D Blueprint or Reference Sheet */}
        {(step.blueprintId || (hasReferences && step.referenceSheetIndex !== undefined)) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {step.blueprintId && (
              <button
                type="button"
                onClick={() => onOpenBlueprint(step.blueprintId!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4EE] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-medium text-[#334155] transition-colors whitespace-nowrap"
              >
                <Grid2x2 className="w-3.5 h-3.5" />
                <span>Open 2D Block Grid</span>
              </button>
            )}
            {hasReferences && step.referenceSheetIndex !== undefined && (
              <button
                type="button"
                onClick={() => onOpenReference(step.referenceSheetIndex!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4EE] bg-white hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-medium text-[#334155] transition-colors whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Compare Reference Sheet</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Manual Page Turn Footer */}
      <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => step.id > 1 && onNavigateStep(step.id - 1)}
          disabled={step.id <= 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5FA] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Previous Step</span>
        </button>

        <span className="font-mono text-xs text-[#64748B] tabular-nums">
          Page {step.id} / {totalSteps}
        </span>

        <button
          type="button"
          onClick={() => {
            if (!isCompleted) onToggleStepComplete(step.id);
            if (step.id < totalSteps) onNavigateStep(step.id + 1);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors whitespace-nowrap"
        >
          <span>{step.id < totalSteps ? 'Complete & Next' : 'Finish Build'}</span>
          {step.id < totalSteps ? <ArrowRight className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
        </button>
      </div>
    </aside>
  );
};
