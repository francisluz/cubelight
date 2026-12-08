import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  FolderPlus,
  Layers,
  Maximize2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { VANILLA_BLOCKS, getBlockSwatchUrl } from '../data/blocks';
import type { CustomTemplateId } from '../data/projects';
import type {
  BuildProject,
  ProjectDifficulty,
  ProjectProgressState,
  SerializedCustomProject,
} from '../types/project';

interface ProjectLibraryViewProps {
  projects: BuildProject[];
  activeProjectId: string;
  progressByProject: Record<string, ProjectProgressState>;
  isCreateModalOpen: boolean;
  onOpenCreateModal: () => void;
  onCloseCreateModal: () => void;
  onOpenSchematicModal: () => void;
  onSelectProject: (projectId: string, launchFocus?: boolean) => void;
  onOpenOverview: (projectId: string) => void;
  onCreateProject: (params: {
    templateId: CustomTemplateId;
    title: string;
    tagline: string;
    difficulty: ProjectDifficulty;
  }) => void;
  onImportProject: (raw: SerializedCustomProject) => void;
  onExportProject: (projectId: string) => void;
  onResetProjectProgress: (projectId: string) => void;
  onDeleteCustomProject: (projectId: string) => void;
}

type LibraryScope = 'all' | 'my-projects' | 'custom';
const DIFFICULTIES: ('All' | ProjectDifficulty)[] = ['All', 'Starter', 'Intermediate', 'Masterpiece'];

const TEMPLATE_OPTIONS: {
  id: CustomTemplateId;
  name: string;
  summary: string;
  palette: string[];
}[] = [
  {
    id: 'pastel-pavilion',
    name: 'Pastel Garden Pavilion',
    summary: '9×9 Smooth Quartz platform, Pink Terracotta pillars, and Oxidized Copper dome.',
    palette: ['smooth_quartz', 'pink_terracotta', 'gold_block', 'oxidized_copper', 'cherry_planks'],
  },
  {
    id: 'watchtower',
    name: 'Stone & Timber Watchtower',
    summary: '3-stage defensive tower with Oak Log framing, Stone Bricks, and corner lanterns.',
    palette: ['stone_bricks', 'oak_log', 'oak_planks', 'spruce_planks', 'lantern'],
  },
  {
    id: 'courtyard-plot',
    name: 'Courtyard Starter Plot',
    summary: 'Clean 15×15 grass & Quartz foundation ready for custom voxel expansion.',
    palette: ['grass_block', 'smooth_quartz', 'white_concrete', 'diamond_block', 'flower_patch'],
  },
];

export const ProjectLibraryView: React.FC<ProjectLibraryViewProps> = ({
  projects,
  activeProjectId,
  progressByProject,
  isCreateModalOpen,
  onOpenCreateModal,
  onCloseCreateModal,
  onOpenSchematicModal,
  onSelectProject,
  onOpenOverview,
  onCreateProject,
  onImportProject,
  onExportProject,
  onResetProjectProgress,
  onDeleteCustomProject,
}) => {
  const [libraryScope, setLibraryScope] = useState<LibraryScope>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ProjectDifficulty>('All');
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [templateId, setTemplateId] = useState<CustomTemplateId>('pastel-pavilion');
  const [newTitle, setNewTitle] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<ProjectDifficulty>('Starter');

  const inProgressCount = projects.filter((p) => {
    const prog = progressByProject[p.id];
    const done = prog?.completedSteps?.length ?? 0;
    return p.id === activeProjectId || (done > 0 && done < p.steps.length) || p.isCustom;
  }).length;

  const filteredProjects = projects.filter((p) => {
    if (libraryScope === 'my-projects') {
      const done = progressByProject[p.id]?.completedSteps?.length ?? 0;
      const isMine = p.id === activeProjectId || done > 0 || p.isCustom;
      if (!isMine) return false;
    } else if (libraryScope === 'custom' && !p.isCustom) {
      return false;
    }
    if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
    return true;
  });

  const totalStepsAcrossLibrary = projects.reduce((sum, p) => sum + p.steps.length, 0);
  const totalCompletedAcrossLibrary = projects.reduce((sum, p) => {
    const completed = progressByProject[p.id]?.completedSteps?.length ?? 0;
    return sum + Math.min(completed, p.steps.length);
  }, 0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<SerializedCustomProject>;
        if (!parsed || typeof parsed.title !== 'string' || !parsed.title.trim()) {
          throw new Error('Blueprint JSON must include a valid "title" string.');
        }
        if (!Array.isArray(parsed.steps) || parsed.steps.length === 0) {
          throw new Error('Blueprint JSON must include at least one build step.');
        }
        if (!Array.isArray(parsed.voxels) || parsed.voxels.length === 0) {
          throw new Error('Blueprint JSON must include a non-empty "voxels" array.');
        }

        const sanitized: SerializedCustomProject = {
          id: `import-${Date.now()}`,
          title: parsed.title.trim(),
          tagline:
            typeof parsed.tagline === 'string' && parsed.tagline.trim()
              ? parsed.tagline.trim()
              : 'Imported Vanilla Minecraft blueprint.',
          difficulty:
            parsed.difficulty === 'Starter' ||
            parsed.difficulty === 'Intermediate' ||
            parsed.difficulty === 'Masterpiece'
              ? parsed.difficulty
              : 'Intermediate',
          estimatedTime:
            typeof parsed.estimatedTime === 'string' && parsed.estimatedTime.trim()
              ? parsed.estimatedTime.trim()
              : 'Custom Blueprint',
          steps: parsed.steps.map((s, idx) => ({
            id: typeof s.id === 'number' ? s.id : idx + 1,
            phase: s.phase === 2 ? 2 : 1,
            stageNumber: typeof s.stageNumber === 'number' ? s.stageNumber : idx + 1,
            shortLabel: typeof s.shortLabel === 'string' ? s.shortLabel : `Step ${idx + 1}`,
            title: typeof s.title === 'string' ? s.title : `Build Stage ${idx + 1}`,
            subtitle: typeof s.subtitle === 'string' ? s.subtitle : '',
            kidJob: typeof s.kidJob === 'string' ? s.kidJob : 'Pick accent colors and place decorative blocks.',
            symmetryTip: typeof s.symmetryTip === 'string' ? s.symmetryTip : 'Count blocks outward from center X = 0.',
            instructions: Array.isArray(s.instructions)
              ? s.instructions.map((ins) => ({
                  title: String(ins.title ?? 'Place blocks'),
                  detail: String(ins.detail ?? ''),
                  coords: String(ins.coords ?? 'See 2D Blueprint'),
                }))
              : [],
          })),
          voxels: parsed.voxels
            .filter(
              (v) =>
                v &&
                typeof v.x === 'number' &&
                typeof v.y === 'number' &&
                typeof v.z === 'number' &&
                typeof v.blockId === 'string'
            )
            .map((v) => ({
              x: Math.round(v.x),
              y: Math.round(v.y),
              z: Math.round(v.z),
              blockId: VANILLA_BLOCKS[v.blockId] ? v.blockId : 'smooth_quartz',
              stepId: typeof v.stepId === 'number' ? v.stepId : 1,
              label: typeof v.label === 'string' ? v.label : undefined,
            })),
        };

        if (sanitized.voxels.length === 0) {
          throw new Error('No valid voxel coordinates were found in the uploaded JSON.');
        }

        onImportProject(sanitized);
        setImportSuccess(`Imported "${sanitized.title}" (${sanitized.voxels.length.toLocaleString()} blocks).`);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Unable to parse blueprint JSON file.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) return;
    onCreateProject({
      templateId,
      title: trimmedTitle,
      tagline: newTagline.trim(),
      difficulty: newDifficulty,
    });
    setNewTitle('');
    setNewTagline('');
    setNewDifficulty('Starter');
    onCloseCreateModal();
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Library Header & Controls */}
      <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Blockplan Build Catalog · Vanilla 1.20 / 1.21+
            </div>
            <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5] tracking-tight mt-1">
              Build Library &amp; My Projects
            </h1>
            <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 leading-relaxed">
              Discover step-by-step 3D Minecraft construction manuals, resume unfinished builds, or import custom JSON blueprints.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={onOpenSchematicModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Import .schem / .litematic</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-black/12 dark:border-white/12 bg-white/65 dark:bg-white/[0.05] text-[#18181B] dark:text-[#E5E7EB] text-xs font-semibold hover:border-amber-500 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#A1A1AA]" />
              <span>Import JSON</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-black/12 dark:border-white/12 bg-white/65 dark:bg-white/[0.05] text-[#18181B] dark:text-[#E5E7EB] text-xs font-semibold hover:border-amber-500 transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* Scope Tabs (All Builds / My Projects / Custom) + Difficulty Filter */}
        <div className="mt-5 pt-4 border-t border-[#E5E7EB] dark:border-[#2B2B30] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#111113] p-0.5">
              {(
                [
                  { id: 'all', label: `All Builds (${projects.length})` },
                  { id: 'my-projects', label: `My Projects (${inProgressCount})` },
                  { id: 'custom', label: 'Custom Manuals' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLibraryScope(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    libraryScope === tab.id
                      ? 'bg-amber-600 text-white'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {DIFFICULTIES.map((diff) => {
                const active = difficultyFilter === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficultyFilter(diff)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#18181B] dark:bg-[#2D2D32] text-white'
                        : 'text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                    }`}
                  >
                    {diff}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-[#6B7280] dark:text-[#A1A1AA] tabular-nums">
            <span>
              {totalCompletedAcrossLibrary} / {totalStepsAcrossLibrary} steps completed
            </span>
          </div>
        </div>

        {importError && (
          <div className="mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
            <span>{importError}</span>
            <button type="button" onClick={() => setImportError(null)} aria-label="Dismiss error">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {importSuccess && (
          <div className="mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              {importSuccess}
            </span>
            <button type="button" onClick={() => setImportSuccess(null)} aria-label="Dismiss message">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Project Grid */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-10 text-center">
          <p className="font-display text-base font-bold text-[#18181B] dark:text-[#F4F4F5]">
            No projects match this filter
          </p>
          <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-1">
            Switch filters or create a new custom manual in the Build Editor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => {
            const progress = progressByProject[project.id];
            const completedCount = progress?.completedSteps?.length ?? 0;
            const totalSteps = project.steps.length;
            const pct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
            const isCurrent = project.id === activeProjectId;
            const currentStepNum = progress?.currentStepId ?? project.steps[0]?.id ?? 1;
            const isResetConfirming = confirmResetId === project.id;
            const isDeleteConfirming = confirmDeleteId === project.id;

            return (
              <article
                key={project.id}
                className={`frosted-panel bg-white/76 dark:bg-[#161618]/74 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                  isCurrent
                    ? 'border-amber-500 ring-1 ring-amber-500/30'
                    : 'border-[#DCDCE0] dark:border-[#2B2B30] hover:border-amber-500/60'
                }`}
              >
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-[#6B7280] dark:text-[#A1A1AA] tracking-wider uppercase">
                      Project {project.projectNumber}
                      {project.isCustom ? ' · Custom' : ''}
                    </span>
                    <span
                      className={
                        isCurrent
                          ? 'font-semibold text-amber-600 dark:text-amber-400'
                          : 'text-[#6B7280] dark:text-[#A1A1AA]'
                      }
                    >
                      {isCurrent ? 'Active Build' : project.difficulty}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenOverview(project.id)}
                    className="text-left group block mt-2"
                  >
                    <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5] group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors leading-snug">
                      {project.title}
                    </h2>
                  </button>
                  <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 leading-relaxed min-h-[48px]">
                    {project.tagline}
                  </p>

                  <div className="mt-3.5 text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA] flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{project.dimensionsLabel}</span>
                    <span>·</span>
                    <span>{totalSteps} steps</span>
                    <span>·</span>
                    <span>{project.estimatedTime}</span>
                  </div>

                  {/* Material Texture Swatch Strip */}
                  <div className="mt-4 pt-3.5 border-t border-[#E5E7EB] dark:border-[#28282C]">
                    <div className="grid grid-cols-5 gap-1.5">
                      {project.heroPalette.slice(0, 5).map((blockId, idx) => {
                        const def = VANILLA_BLOCKS[blockId];
                        return (
                          <div
                            key={`${project.id}-swatch-${blockId}-${idx}`}
                            title={def?.name ?? blockId}
                            className="h-7 rounded border border-black/15 dark:border-black/40 overflow-hidden bg-[#EBEBED] dark:bg-[#222226]"
                          >
                            {def && (
                              <img
                                src={getBlockSwatchUrl(blockId)}
                                alt={def.name}
                                className="w-full h-full object-cover block"
                                style={{ imageRendering: 'pixelated' }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                      <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                        {completedCount} / {totalSteps} steps built
                      </span>
                      <span className="font-bold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#2B2B30] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pct === 100 ? '#10B981' : '#F59E0B',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-4 py-3 bg-[#F4F4F5] dark:bg-[#111113] border-t border-[#E5E7EB] dark:border-[#28282C] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id, false)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'bg-[#18181B] dark:bg-[#26262A] hover:bg-amber-600 text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>
                        {completedCount > 0 ? `Resume #${currentStepNum}` : 'Workspace'}
                      </span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProject(project.id, true)}
                      title="Launch directly in Focus Mode"
                      className="p-1.5 rounded-md border border-[#D4D4D8] dark:border-[#38383E] bg-white dark:bg-[#222226] text-[#4B5563] dark:text-[#D4D4D8] hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {isResetConfirming ? (
                      <div className="flex items-center gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            onResetProjectProgress(project.id);
                            setConfirmResetId(null);
                          }}
                          className="px-2 py-1 rounded bg-red-600 text-white font-semibold"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetId(null)}
                          className="px-2 py-1 rounded border border-[#D4D4D8] dark:border-[#38383E] text-[#4B5563] dark:text-[#9CA3AF]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : isDeleteConfirming ? (
                      <div className="flex items-center gap-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCustomProject(project.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded bg-red-600 text-white font-semibold"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded border border-[#D4D4D8] dark:border-[#38383E] text-[#4B5563] dark:text-[#9CA3AF]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onExportProject(project.id)}
                          title="Export JSON Blueprint"
                          className="p-1.5 rounded-md text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        {completedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              setConfirmResetId(project.id);
                            }}
                            title="Reset progress"
                            className="p-1.5 rounded-md text-[#6B7280] dark:text-[#A1A1AA] hover:text-red-500 transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {project.isCustom && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmResetId(null);
                              setConfirmDeleteId(project.id);
                            }}
                            title="Delete custom manual"
                            className="p-1.5 rounded-md text-[#6B7280] dark:text-[#A1A1AA] hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create New Project Modal */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={onCloseCreateModal}
        >
          <div
            className="frosted-glass bg-white/84 dark:bg-[#17171A]/82 border border-black/12 dark:border-white/12 rounded-xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#2B2B30] flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5]">
                  Create New Build Project
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                  Start from a 100% Vanilla template — customize anytime in the Build Editor.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-1.5">
                  Starter Architecture Template
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {TEMPLATE_OPTIONS.map((tpl) => {
                    const selected = templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setTemplateId(tpl.id)}
                        className={`text-left p-3 rounded-lg border transition-colors ${
                          selected
                            ? 'border-amber-500 bg-amber-500/12'
                            : 'border-[#DCDCE0] dark:border-[#303035] hover:border-amber-500/50 bg-[#F9FAFB] dark:bg-[#1E1E21]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#18181B] dark:text-[#F4F4F5]">
                            {tpl.name}
                          </span>
                          <div className="flex items-center gap-1">
                            {tpl.palette.map((b) => (
                              <img
                                key={b}
                                src={getBlockSwatchUrl(b)}
                                alt={VANILLA_BLOCKS[b]?.name ?? b}
                                className="w-4 h-4 rounded-xs border border-black/15 object-cover"
                                style={{ imageRendering: 'pixelated' }}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF] mt-1">
                          {tpl.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-project-title"
                  className="block text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-1"
                >
                  Project Title
                </label>
                <input
                  id="new-project-title"
                  type="text"
                  required
                  maxLength={60}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Woodland Cottage"
                  className="w-full px-3 py-2 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] text-sm text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="new-project-tagline"
                  className="block text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-1"
                >
                  Short Description (optional)
                </label>
                <input
                  id="new-project-tagline"
                  type="text"
                  maxLength={140}
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                  placeholder="e.g. Cozy weekend survival base."
                  className="w-full px-3 py-2 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] text-sm text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-1.5">
                  Difficulty Tier
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Starter', 'Intermediate', 'Masterpiece'] as ProjectDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setNewDifficulty(diff)}
                      className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        newDifficulty === diff
                          ? 'border-amber-500 bg-amber-600 text-white'
                          : 'border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] text-[#4B5563] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onCloseCreateModal}
                  className="px-4 py-2 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newTitle.trim()}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  Create &amp; Open Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
