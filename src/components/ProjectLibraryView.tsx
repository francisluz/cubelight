import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  FolderPlus,
  Layers,
  RotateCcw,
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
  onSelectProject: (projectId: string) => void;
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
    summary: 'Clean 15×15 grass & Quartz foundation ready for custom JSON voxel expansion.',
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
  onSelectProject,
  onCreateProject,
  onImportProject,
  onExportProject,
  onResetProjectProgress,
  onDeleteCustomProject,
}) => {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | ProjectDifficulty>('All');
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // New project form state
  const [templateId, setTemplateId] = useState<CustomTemplateId>('pastel-pavilion');
  const [newTitle, setNewTitle] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<ProjectDifficulty>('Starter');

  const filteredProjects =
    difficultyFilter === 'All'
      ? projects
      : projects.filter((p) => p.difficulty === difficultyFilter);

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
    <div className="space-y-6">
      {/* Library Header & Controls */}
      <div className="bg-white border border-[#DCE4EE] rounded-xl p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0D9488]">
              Vanilla 1.20 / 1.21+ Building System
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] tracking-tight mt-1">
              Build Manual Library
            </h1>
            <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
              Interactive, LEGO-style Vanilla Minecraft build guides with 3D voxel inspection, Y-layer slicing,
              2D coordinate grids, and survival stack calculators. Select a project or import a JSON blueprint.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE4EE] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] hover:border-[#94A3B8] transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#475569]" />
              <span>Import JSON</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* Filter bar + Library summary */}
        <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {DIFFICULTIES.map((diff) => {
              const active = difficultyFilter === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {diff}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-[#64748B]">
            <span>{projects.length} projects</span>
            <span>·</span>
            <span>
              {totalCompletedAcrossLibrary} / {totalStepsAcrossLibrary} total steps completed
            </span>
          </div>
        </div>

        {importError && (
          <div className="mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
            <span>{importError}</span>
            <button
              type="button"
              onClick={() => setImportError(null)}
              className="text-[#991B1B] hover:text-[#7F1D1D]"
              aria-label="Dismiss error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {importSuccess && (
          <div className="mt-4 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              {importSuccess}
            </span>
            <button
              type="button"
              onClick={() => setImportSuccess(null)}
              className="text-[#166534] hover:text-[#14532D]"
              aria-label="Dismiss message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Project Grid */}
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
              className={`bg-white rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                isCurrent
                  ? 'border-[#0D9488] ring-1 ring-[#0D9488]/25 shadow-sm'
                  : 'border-[#DCE4EE] hover:border-[#94A3B8] shadow-xs'
              }`}
            >
              <div className="p-5">
                {/* Top metadata row — unboxed typography */}
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-bold text-[#64748B] tracking-wider uppercase">
                    Project {project.projectNumber}
                    {project.isCustom ? ' · Custom' : ''}
                  </span>
                  <span className={isCurrent ? 'font-semibold text-[#0D9488]' : 'text-[#64748B]'}>
                    {isCurrent ? 'Active Manual' : project.difficulty}
                  </span>
                </div>

                {/* Title & Tagline */}
                <h2 className="font-display text-lg font-bold text-[#0F172A] mt-2 leading-snug">
                  {project.title}
                </h2>
                <p className="text-xs text-[#475569] mt-1.5 leading-relaxed min-h-[48px]">
                  {project.tagline}
                </p>

                {/* Unboxed architectural specs */}
                <div className="mt-3.5 text-[11px] font-mono text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>{project.dimensionsLabel}</span>
                  <span>·</span>
                  <span>{totalSteps} steps</span>
                  <span>·</span>
                  <span>{project.mcVersion}</span>
                </div>

                {/* Procedural Vanilla Block Palette Strip */}
                <div className="mt-4 pt-3.5 border-t border-[#F1F5F9]">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
                      Key Vanilla Palette
                    </span>
                    <span className="text-[10px] font-mono text-[#64748B]">{project.estimatedTime}</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {project.heroPalette.slice(0, 5).map((blockId, idx) => {
                      const def = VANILLA_BLOCKS[blockId];
                      return (
                        <div
                          key={`${project.id}-swatch-${blockId}-${idx}`}
                          title={def?.name ?? blockId}
                          className="h-7 rounded border border-black/10 overflow-hidden bg-[#F1F5FA]"
                        >
                          {def ? (
                            <img
                              src={getBlockSwatchUrl(blockId)}
                              alt={def.name}
                              className="w-full h-full object-cover block"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#CBD5E1]" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5">
                    <span className="text-[#475569]">
                      {completedCount} / {totalSteps} steps built
                    </span>
                    <span className="font-bold text-[#0F172A]">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: pct === 100 ? '#16A34A' : '#0D9488',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-[#0D9488] text-white hover:bg-[#0F766E]'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>
                    {completedCount > 0 ? `Continue Step ${currentStepNum}` : 'Open Manual'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <div className="flex items-center gap-1">
                  {isResetConfirming ? (
                    <div className="flex items-center gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          onResetProjectProgress(project.id);
                          setConfirmResetId(null);
                        }}
                        className="px-2 py-1 rounded bg-[#DC2626] text-white font-semibold hover:bg-[#B91C1C]"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetId(null)}
                        className="px-2 py-1 rounded border border-[#CBD5E1] bg-white text-[#475569] font-semibold"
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
                        className="px-2 py-1 rounded bg-[#DC2626] text-white font-semibold hover:bg-[#B91C1C]"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded border border-[#CBD5E1] bg-white text-[#475569] font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onExportProject(project.id)}
                        title="Export Project as JSON Blueprint"
                        className="p-2 rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors"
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
                          title="Reset build progress"
                          className="p-2 rounded-lg text-[#475569] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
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
                          title="Delete custom project"
                          className="p-2 rounded-lg text-[#475569] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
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

      {/* Create New Project Modal */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4"
          onClick={onCloseCreateModal}
        >
          <div
            className="bg-white border border-[#DCE4EE] rounded-xl w-full max-w-lg shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Create New Build Project
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Start from a 100% Vanilla starter template — exportable as JSON anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseCreateModal}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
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
                            ? 'border-[#0D9488] bg-[#F0FDFA]'
                            : 'border-[#DCE4EE] hover:border-[#94A3B8] bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F172A]">{tpl.name}</span>
                          <div className="flex items-center gap-1">
                            {tpl.palette.map((b) => (
                              <img
                                key={b}
                                src={getBlockSwatchUrl(b)}
                                alt={VANILLA_BLOCKS[b]?.name ?? b}
                                className="w-4 h-4 rounded-xs border border-black/15 object-cover"
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#475569] mt-1">{tpl.summary}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-project-title"
                  className="block text-xs font-semibold text-[#0F172A] mb-1"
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
                  placeholder="e.g. Meadow Tea Gazebo"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-project-tagline"
                  className="block text-xs font-semibold text-[#0F172A] mb-1"
                >
                  Short Description (optional)
                </label>
                <input
                  id="new-project-tagline"
                  type="text"
                  maxLength={140}
                  value={newTagline}
                  onChange={(e) => setNewTagline(e.target.value)}
                  placeholder="e.g. Cozy weekend co-op garden pavilion built in Survival."
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">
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
                          ? 'border-[#0D9488] bg-[#0D9488] text-white'
                          : 'border-[#DCE4EE] bg-white text-[#475569] hover:border-[#94A3B8]'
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
                  className="px-4 py-2 rounded-lg border border-[#DCE4EE] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newTitle.trim()}
                  className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] disabled:opacity-40 transition-colors"
                >
                  Create &amp; Open Manual
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
