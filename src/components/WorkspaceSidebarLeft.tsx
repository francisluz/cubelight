import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  MoreHorizontal,
  PanelLeftClose,
} from 'lucide-react';
import { getBlockSwatchUrl } from '../data/blocks';
import type { BuildProject } from '../types/project';

interface WorkspaceSidebarLeftProps {
  project: BuildProject;
  currentStepId: number;
  completedSteps: Set<number>;
  onSelectStep: (stepId: number) => void;
  onToggleStepComplete: (stepId: number) => void;
  onOpenOverview: () => void;
  onCollapse?: () => void;
}

/**
 * Tactile material-mosaic thumbnail preview rendered from the project's actual Vanilla block palette.
 */
const ProjectPreviewThumbnail: React.FC<{ project: BuildProject; onClick: () => void }> = ({
  project,
  onClick,
}) => {
  const palette = project.heroPalette.slice(0, 5);
  return (
    <button
      type="button"
      onClick={onClick}
      title="Open Build Overview"
      className="group relative w-full h-[112px] rounded-lg overflow-hidden border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/[0.04] text-left focus:outline-none focus:ring-2 focus:ring-amber-500/50"
    >
      {/* Subtle architectural CAD grid backdrop */}
      <div
        className="absolute inset-0 opacity-35 dark:opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(161,161,170,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(161,161,170,0.35) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />

      {/* Stylized layered voxel silhouette composed of the project's real Minecraft textures */}
      <div className="relative h-full flex items-center justify-center pt-1 pb-5">
        <div className="relative flex items-end gap-1 transform group-hover:scale-105 transition-transform duration-200">
          {palette.map((blockId, idx) => {
            const heights = [30, 44, 58, 42, 28];
            const h = heights[idx % heights.length];
            return (
              <div
                key={`${blockId}-${idx}`}
                style={{ height: `${h}px` }}
                className="w-7 rounded-xs overflow-hidden border border-black/25 dark:border-black/50 shadow-sm flex flex-col"
              >
                <img
                  src={getBlockSwatchUrl(blockId)}
                  alt=""
                  className="w-full h-full object-cover"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom architectural spec strip */}
      <div className="absolute inset-x-0 bottom-0 px-2.5 py-1 bg-white/80 dark:bg-[#121214]/80 backdrop-blur-md border-t border-black/10 dark:border-white/10 flex items-center justify-between text-[10px] font-mono text-[#4B5563] dark:text-[#A1A1AA]">
        <span className="truncate">{project.dimensionsLabel}</span>
        <span className="text-amber-600 dark:text-amber-400 font-semibold shrink-0 ml-1">
          Overview →
        </span>
      </div>
    </button>
  );
};

export const WorkspaceSidebarLeft: React.FC<WorkspaceSidebarLeftProps> = ({
  project,
  currentStepId,
  completedSteps,
  onSelectStep,
  onToggleStepComplete,
  onOpenOverview,
  onCollapse,
}) => {
  const phaseGroups = useMemo(() => {
    return project.phases
      .map((phase) => {
        const items = project.steps.filter((s) => s.phase === phase.id);
        const firstId = items[0]?.id ?? 1;
        const lastId = items[items.length - 1]?.id ?? firstId;
        const allDone = items.length > 0 && items.every((s) => completedSteps.has(s.id));
        const hasActive = items.some((s) => s.id === currentStepId);
        return { phase, items, firstId, lastId, allDone, hasActive };
      })
      .filter((g) => g.items.length > 0);
  }, [project.phases, project.steps, completedSteps, currentStepId]);

  // Expand the phase containing the active step by default
  const [expandedPhases, setExpandedPhases] = useState<Set<number>>(() => {
    const activePhase = project.steps.find((s) => s.id === currentStepId)?.phase ?? 1;
    return new Set([activePhase]);
  });

  useEffect(() => {
    const activePhase = project.steps.find((s) => s.id === currentStepId)?.phase;
    if (activePhase !== undefined) {
      setExpandedPhases((prev) => {
        if (prev.has(activePhase)) return prev;
        const next = new Set(prev);
        next.add(activePhase);
        return next;
      });
    }
  }, [project.id, project.steps, currentStepId]);

  const togglePhase = (phaseId: number) => {
    setExpandedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phaseId)) next.delete(phaseId);
      else next.add(phaseId);
      return next;
    });
  };

  return (
    <aside className="frosted-panel h-full flex flex-col bg-white/75 dark:bg-[#151517]/76 border-r border-black/10 dark:border-white/[0.09] select-none overflow-hidden">
      {/* Project Title Header + Thumbnail */}
      <div className="p-3 border-b border-black/8 dark:border-white/[0.08] shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5] truncate">
            {project.title}
          </h2>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onOpenOverview}
              title="Project Overview"
              className="p-1 rounded text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-[#EBEBED] dark:hover:bg-[#222226] transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {onCollapse && (
              <button
                type="button"
                onClick={onCollapse}
                title="Collapse sidebar"
                className="p-1 rounded text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-[#EBEBED] dark:hover:bg-[#222226] transition-colors"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <ProjectPreviewThumbnail project={project} onClick={onOpenOverview} />
      </div>

      {/* Build Phases & Individual Steps Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2.5">
        <div className="px-1.5 mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
            Build Phases
          </span>
          <span className="font-mono text-[10px] tabular-nums text-[#6B7280] dark:text-[#A1A1AA]">
            {completedSteps.size}/{project.steps.length}
          </span>
        </div>

        <div className="space-y-1">
          {phaseGroups.map(({ phase, items, firstId, lastId, allDone, hasActive }) => {
            const isOpen = expandedPhases.has(phase.id);
            const cleanPhaseTitle = phase.title.replace(/^Phase\s+\d+\s*[·:-]\s*/i, '');

            return (
              <div key={phase.id}>
                {/* Phase Accordion Header */}
                <button
                  type="button"
                  onClick={() => togglePhase(phase.id)}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    hasActive
                      ? 'bg-amber-500/18 dark:bg-amber-500/20 text-[#18181B] dark:text-amber-100'
                      : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#EBEBED] dark:hover:bg-[#222226]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#9CA3AF] shrink-0" />
                    )}
                    <span
                      className={`w-3.5 h-3.5 rounded-xs flex items-center justify-center shrink-0 ${
                        allDone
                          ? 'bg-emerald-500 text-white'
                          : hasActive
                          ? 'border border-amber-500 bg-amber-500/20'
                          : 'border border-[#9CA3AF] dark:border-[#4B5563]'
                      }`}
                    >
                      {allDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span className="truncate">{cleanPhaseTitle}</span>
                  </div>

                  <span className="font-mono text-[11px] tabular-nums text-[#6B7280] dark:text-[#A1A1AA] shrink-0">
                    {firstId}–{lastId}
                  </span>
                </button>

                {/* Indented Individual Steps */}
                {isOpen && (
                  <div className="mt-1 ml-2 pl-2 border-l border-[#E5E7EB] dark:border-[#2B2B30] space-y-0.5">
                    {items.map((step) => {
                      const isActive = step.id === currentStepId;
                      const isDone = completedSteps.has(step.id);

                      return (
                        <div
                          key={step.id}
                          className={`group flex items-center justify-between gap-1.5 rounded-md transition-colors ${
                            isActive
                              ? 'bg-amber-500/20 dark:bg-amber-500/22 text-[#18181B] dark:text-[#F8FAFC]'
                              : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#EBEBED] dark:hover:bg-[#202023] hover:text-[#18181B] dark:hover:text-[#E5E7EB]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectStep(step.id)}
                            aria-current={isActive ? 'step' : undefined}
                            className="flex-1 flex items-center gap-1.5 px-2 py-1.5 text-left min-w-0"
                          >
                            <span
                              className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                isActive
                                  ? 'font-bold text-amber-700 dark:text-amber-300'
                                  : 'text-[#6B7280] dark:text-[#8A8A93]'
                              }`}
                            >
                              {step.id} ·
                            </span>
                            <span
                              className={`text-xs truncate ${
                                isActive ? 'font-semibold' : 'font-normal'
                              }`}
                            >
                              {step.shortLabel}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleStepComplete(step.id);
                            }}
                            title={isDone ? 'Mark step incomplete' : 'Mark step complete'}
                            className="p-1.5 shrink-0 focus:outline-none"
                          >
                            {isActive ? (
                              <span
                                className={`w-3.5 h-3.5 rounded-full flex items-center justify-center ${
                                  isDone
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-amber-500 ring-2 ring-amber-500/30'
                                }`}
                              >
                                {isDone ? (
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                ) : (
                                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                )}
                              </span>
                            ) : isDone ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                            ) : (
                              <Circle className="w-3 h-3 text-[#9CA3AF] dark:text-[#4B5563] group-hover:text-amber-500" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
