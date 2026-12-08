import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Grid2x2,
  PanelRightClose,
  Users,
} from 'lucide-react';
import { VANILLA_BLOCKS, formatStacks, getBlockSwatchUrl } from '../data/blocks';
import type { ManualStep } from '../data/manualSteps';

interface WorkspaceSidebarRightProps {
  step: ManualStep;
  stepBlocks: { blockId: string; count: number }[];
  isCompleted: boolean;
  showPreviousSteps: boolean;
  checkedSubSteps: Set<string>;
  highlightedBlockId: string | null;
  onToggleStepComplete: (stepId: number) => void;
  onToggleShowPrevious: () => void;
  onToggleSubStep: (key: string) => void;
  onToggleHighlightBlock: (blockId: string) => void;
  onOpenBlueprint: (blueprintId: string) => void;
  onCollapse?: () => void;
}

export const WorkspaceSidebarRight: React.FC<WorkspaceSidebarRightProps> = ({
  step,
  stepBlocks,
  isCompleted,
  showPreviousSteps,
  checkedSubSteps,
  highlightedBlockId,
  onToggleStepComplete,
  onToggleShowPrevious,
  onToggleSubStep,
  onToggleHighlightBlock,
  onOpenBlueprint,
  onCollapse,
}) => {
  const [coordsOpen, setCoordsOpen] = useState<boolean>(true);
  const [coopOpen, setCoopOpen] = useState<boolean>(false);

  return (
    <aside className="frosted-panel h-full flex flex-col bg-white/75 dark:bg-[#151517]/76 border-l border-black/10 dark:border-white/[0.09] overflow-hidden">
      {/* Step Header & Description (matches Blockplan mockup) */}
      <div className="p-4 border-b border-black/8 dark:border-white/[0.08] shrink-0">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight text-[#18181B] dark:text-[#F4F4F5] leading-snug">
            <span className="text-amber-600 dark:text-amber-400 tabular-nums">{step.id}</span>
            <span className="text-[#9CA3AF] dark:text-[#63636B] mx-1.5">/</span>
            <span>{step.shortLabel}</span>
          </h2>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="Collapse inspector"
              className="p-1 rounded text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-[#EBEBED] dark:hover:bg-[#222226] transition-colors shrink-0"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <p className="mt-1 text-xs font-medium text-[#4B5563] dark:text-[#B4B4BC]">
          {step.title}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[#374151] dark:text-[#D4D4D8]">
          {step.subtitle}
        </p>
      </div>

      {/* Scrollable Body: Required Blocks + Toggles + Placement Coordinates */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* REQUIRED BLOCKS (stacked tactile cards matching mockup) */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Required Blocks
            </h3>
            <span className="text-[10px] text-[#6B7280] dark:text-[#8A8A93]">
              Click to highlight
            </span>
          </div>

          <div className="space-y-2">
            {stepBlocks.map(({ blockId, count }) => {
              const def = VANILLA_BLOCKS[blockId];
              if (!def) return null;
              const isHighlighted = highlightedBlockId === blockId;
              return (
                <button
                  key={blockId}
                  type="button"
                  onClick={() => onToggleHighlightBlock(blockId)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-lg border text-left transition-all ${
                    isHighlighted
                      ? 'bg-amber-500/15 border-amber-500 shadow-xs'
                      : 'bg-white/65 dark:bg-white/[0.04] border-black/10 dark:border-white/[0.09] hover:border-amber-500/60'
                  }`}
                >
                  <img
                    src={getBlockSwatchUrl(blockId)}
                    alt={def.name}
                    className="w-9 h-9 rounded border border-black/15 dark:border-black/40 shrink-0 shadow-xs"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold truncate ${
                        isHighlighted
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-[#18181B] dark:text-[#F4F4F5]'
                      }`}
                    >
                      <span className="font-mono tabular-nums">{count} ×</span> {def.name}
                    </p>
                    <p className="text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA] truncate">
                      {count >= 64 ? `${formatStacks(count)} · ` : ''}
                      {def.mcId}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Primary Step Controls (Matches Mockup: Mark Complete + Show Previous Toggle) */}
        <section className="pt-4 border-t border-[#E5E7EB] dark:border-[#2B2B30] space-y-3.5">
          <button
            type="button"
            onClick={() => onToggleStepComplete(step.id)}
            className="w-full flex items-center justify-between gap-3 text-left group"
          >
            <span className="flex items-center gap-2.5">
              <span
                className={`w-4 h-4 rounded-xs flex items-center justify-center border transition-colors ${
                  isCompleted
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'bg-white dark:bg-[#1E1E21] border-[#9CA3AF] dark:border-[#4B5563] group-hover:border-amber-500'
                }`}
              >
                {isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span className="text-xs font-medium text-[#18181B] dark:text-[#E5E7EB]">
                Mark step as complete
              </span>
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EBEBED] dark:bg-[#222226] text-[#6B7280] dark:text-[#A1A1AA] border border-[#DCDCE0] dark:border-[#38383E]">
              Space
            </kbd>
          </button>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#18181B] dark:text-[#E5E7EB]">
              Show previous steps
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showPreviousSteps}
              onClick={onToggleShowPrevious}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus:outline-none ${
                showPreviousSteps
                  ? 'bg-amber-500'
                  : 'bg-[#CBD5E1] dark:bg-[#38383E]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                  showPreviousSteps ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Collapsible Placement Coordinates Checklist */}
        {step.instructions.length > 0 && (
          <section className="pt-4 border-t border-[#E5E7EB] dark:border-[#2B2B30]">
            <button
              type="button"
              onClick={() => setCoordsOpen((o) => !o)}
              className="w-full flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] mb-2"
            >
              <span>Placement Coordinates ({step.instructions.length})</span>
              {coordsOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>

            {coordsOpen && (
              <div className="space-y-1.5">
                {step.instructions.map((item, idx) => {
                  const key = `${step.id}-${idx}`;
                  const checked = checkedSubSteps.has(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onToggleSubStep(key)}
                      className={`w-full flex items-start gap-2.5 p-2 rounded-md border text-left transition-colors ${
                        checked
                          ? 'bg-emerald-500/10 border-emerald-500/30 opacity-75'
                          : 'bg-white/65 dark:bg-white/[0.04] border-black/10 dark:border-white/[0.08] hover:border-amber-500/50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-3.5 h-3.5 rounded-xs flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-[#9CA3AF] dark:border-[#4B5563]'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-medium ${
                            checked
                              ? 'line-through text-[#6B7280] dark:text-[#8A8A93]'
                              : 'text-[#18181B] dark:text-[#F4F4F5]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 leading-snug">
                          {item.detail}
                        </p>
                        <p className="font-mono text-[10px] text-amber-700 dark:text-amber-400 mt-1">
                          {item.coords}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Collapsible Alignment Tip & Co-op Task */}
        {(step.symmetryTip || step.kidJob) && (
          <section className="pt-4 border-t border-[#E5E7EB] dark:border-[#2B2B30]">
            <button
              type="button"
              onClick={() => setCoopOpen((o) => !o)}
              className="w-full flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3 h-3" />
                <span>Alignment & Co-op Notes</span>
              </span>
              {coopOpen ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>

            {coopOpen && (
              <div className="mt-2 space-y-2 text-xs">
                {step.symmetryTip && (
                  <div className="p-2.5 rounded-md bg-white dark:bg-[#1E1E21] border border-[#E5E7EB] dark:border-[#2F2F34]">
                    <p className="font-semibold text-[#18181B] dark:text-[#F4F4F5] flex items-center gap-1.5 mb-1">
                      <Compass className="w-3.5 h-3.5 text-amber-500" />
                      <span>Alignment Tip</span>
                    </p>
                    <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      {step.symmetryTip}
                    </p>
                  </div>
                )}
                {step.kidJob && (
                  <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/30">
                    <p className="font-semibold text-amber-800 dark:text-amber-300 mb-1">
                      Co-op Builder Task
                    </p>
                    <p className="text-[11px] text-amber-900/90 dark:text-amber-100/90 leading-relaxed">
                      {step.kidJob}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Footer Quick Link to 2D Blueprints */}
      <div className="p-3 border-t border-black/8 dark:border-white/[0.08] bg-black/[0.025] dark:bg-white/[0.03] flex items-center justify-between gap-2 shrink-0">
        <span className="font-mono text-[10px] text-[#6B7280] dark:text-[#A1A1AA] truncate">
          {step.dimensions}
        </span>
        <button
          type="button"
          onClick={() => onOpenBlueprint(step.blueprintId ?? 'floorplan')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/70 dark:bg-white/[0.06] border border-black/10 dark:border-white/12 text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors whitespace-nowrap"
        >
          <Grid2x2 className="w-3.5 h-3.5" />
          <span>2D Layer Grid</span>
        </button>
      </div>
    </aside>
  );
};
