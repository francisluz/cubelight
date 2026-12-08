import React from 'react';
import {
  ArrowRight,
  Box,
  Check,
  Clock,
  Download,
  FileText,
  Grid2x2,
  Layers,
  Maximize2,
  Package,
  Ruler,
  ShieldCheck,
} from 'lucide-react';
import { VANILLA_BLOCKS, formatStacks, getBlockSwatchUrl } from '../data/blocks';
import { tallyBlocks, type Voxel } from '../data/cathedralVoxels';
import type { BuildProject } from '../types/project';

interface BuildOverviewViewProps {
  project: BuildProject;
  voxels: Voxel[];
  currentStepId: number;
  completedSteps: Set<number>;
  onOpenFocusMode: () => void;
  onOpenWorkspace: (stepId?: number) => void;
  onOpenMaterials: () => void;
  onOpenBlueprints: () => void;
  onExportProject: () => void;
}

export const BuildOverviewView: React.FC<BuildOverviewViewProps> = ({
  project,
  voxels,
  currentStepId,
  completedSteps,
  onOpenFocusMode,
  onOpenWorkspace,
  onOpenMaterials,
  onOpenBlueprints,
  onExportProject,
}) => {
  const totalSteps = project.steps.length;
  const completedCount = completedSteps.size;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const totalBlocks = voxels.length;
  const totalStacks = Math.ceil(totalBlocks / 64);
  const topBlocks = tallyBlocks(voxels).slice(0, 8);

  const phaseBreakdown = project.phases
    .map((phase) => {
      const items = project.steps.filter((s) => s.phase === phase.id);
      const done = items.filter((s) => completedSteps.has(s.id)).length;
      return { phase, items, done };
    })
    .filter((g) => g.items.length > 0);

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Hero Project Dossier Card */}
      <section className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <span>Project {project.projectNumber}</span>
              <span>·</span>
              <span>{project.difficulty}</span>
              <span>·</span>
              <span>{project.mcVersion}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B] dark:text-[#F4F4F5] tracking-tight mt-1.5">
              {project.title}
            </h1>
            <p className="text-sm text-[#4B5563] dark:text-[#B4B4BC] mt-2 leading-relaxed">
              {project.tagline}
            </p>
          </div>

          {/* Primary Build Launch CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenFocusMode}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-4 h-4" />
              <span>
                {completedCount > 0 ? `Resume Focus Mode (Step ${currentStepId})` : 'Start in Focus Mode'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] text-[#18181B] dark:text-[#F4F4F5] text-xs font-semibold hover:border-amber-500 transition-colors whitespace-nowrap"
            >
              <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Open Workspace</span>
            </button>
          </div>
        </div>

        {/* Architectural Spec Strip (Unboxed KPI Row) */}
        <div className="mt-6 pt-5 border-t border-[#E5E7EB] dark:border-[#2B2B30] grid grid-cols-2 sm:grid-cols-4 gap-5">
          <div>
            <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA] flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-amber-500" />
              <span>Dimensions (W × D × H)</span>
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
              {project.dimensionsLabel}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              <span>Estimated Build Time</span>
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-[#18181B] dark:text-[#F4F4F5]">
              {project.estimatedTime}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA] flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-amber-500" />
              <span>Total Blocks</span>
            </p>
            <p className="mt-1 font-mono text-base font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
              {totalBlocks.toLocaleString()}{' '}
              <span className="text-xs font-normal text-[#6B7280] dark:text-[#A1A1AA]">
                ({totalStacks} stacks)
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#A1A1AA] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
              <span>Progress</span>
            </p>
            <div className="mt-1 flex items-center gap-2.5">
              <span className="font-mono text-base font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                {progressPct}%
              </span>
              <div className="flex-1 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#303035] overflow-hidden">
                <div className="h-full bg-amber-500" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Breakdown: Construction Phases & Top Materials */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_380px] gap-6 items-start">
        {/* Construction Phases Roadmap */}
        <section className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5]">
                Construction Phases
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                Click any step to jump straight to that construction layer in 3D.
              </p>
            </div>
            <span className="font-mono text-xs text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">
              {completedCount} / {totalSteps} steps done
            </span>
          </div>

          <div className="space-y-4">
            {phaseBreakdown.map(({ phase, items, done }) => {
              const phasePct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
              return (
                <div
                  key={phase.id}
                  className="rounded-lg border border-[#E5E7EB] dark:border-[#2B2B30] bg-[#F9FAFB] dark:bg-[#111113] p-4"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h3 className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
                      {phase.title}
                    </h3>
                    <span className="font-mono text-xs text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">
                      {done}/{items.length} ({phasePct}%)
                    </span>
                  </div>

                  <div className="h-1 rounded-full bg-[#E5E7EB] dark:bg-[#2B2B30] overflow-hidden mb-3">
                    <div
                      className="h-full bg-amber-500 transition-all"
                      style={{ width: `${phasePct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {items.map((step) => {
                      const isDone = completedSteps.has(step.id);
                      const isActive = step.id === currentStepId;
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => onOpenWorkspace(step.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-left transition-colors ${
                            isActive
                              ? 'bg-amber-500/15 border-amber-500/60 text-[#18181B] dark:text-amber-100'
                              : isDone
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-[#18181B] dark:text-[#E5E7EB]'
                              : 'bg-white dark:bg-[#19191C] border-[#DCDCE0] dark:border-[#303035] text-[#374151] dark:text-[#D4D4D8] hover:border-amber-500/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                              Step {String(step.id).padStart(2, '0')}
                            </span>
                            <p className="text-xs font-medium truncate">{step.shortLabel}</p>
                          </div>
                          {isDone ? (
                            <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Top Materials & Quick Actions */}
        <aside className="space-y-4">
          <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-base font-bold text-[#18181B] dark:text-[#F4F4F5]">
                Primary Materials
              </h2>
              <button
                type="button"
                onClick={onOpenMaterials}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
              >
                Full Checklist →
              </button>
            </div>
            <ul className="space-y-2">
              {topBlocks.map(({ blockId, count }) => {
                const def = VANILLA_BLOCKS[blockId];
                if (!def) return null;
                return (
                  <li
                    key={blockId}
                    className="flex items-center justify-between gap-3 p-2 rounded-lg bg-[#F4F4F5] dark:bg-[#1E1E21] border border-[#E5E7EB] dark:border-[#303035]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getBlockSwatchUrl(blockId)}
                        alt={def.name}
                        className="w-7 h-7 rounded border border-black/15 shrink-0"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                        {def.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#4B5563] dark:text-[#B4B4BC] tabular-nums shrink-0">
                      {count.toLocaleString()} ({formatStacks(count)})
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Utilities Card */}
          <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-4 space-y-2">
            <button
              type="button"
              onClick={onOpenMaterials}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#DCDCE0] dark:border-[#333338] bg-[#F9FAFB] dark:bg-[#1E1E21] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:border-amber-500 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-500" />
                <span>Materials Checklist</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
            </button>
            <button
              type="button"
              onClick={onOpenBlueprints}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#DCDCE0] dark:border-[#333338] bg-[#F9FAFB] dark:bg-[#1E1E21] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:border-amber-500 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Grid2x2 className="w-4 h-4 text-amber-500" />
                <span>2D Coordinate Grids</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
            </button>
            <button
              type="button"
              onClick={onExportProject}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#DCDCE0] dark:border-[#333338] bg-[#F9FAFB] dark:bg-[#1E1E21] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:border-amber-500 transition-colors"
            >
              <span className="inline-flex items-center gap-2">
                <Download className="w-4 h-4 text-amber-500" />
                <span>Export Blueprint JSON</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
            </button>
          </div>
        </aside>
      </div>

      {/* Embedded Reference Blueprint PDF (when attached, e.g. Modern Resort City) */}
      {project.referencePdf && (
        <section className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#2B2B30] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
              <div>
                <h2 className="font-display text-base font-bold text-[#18181B] dark:text-[#F4F4F5]">
                  {project.referencePdf.title}
                </h2>
                <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 max-w-3xl">
                  {project.referencePdf.caption}
                </p>
              </div>
            </div>
            <a
              href={project.referencePdf.url}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </a>
          </div>
          <iframe
            src={project.referencePdf.url}
            title={project.referencePdf.title}
            className="w-full h-[480px] border-0 block bg-[#EBEBED] dark:bg-[#111113]"
          />
        </section>
      )}
    </div>
  );
};
