import { useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LegoProgressBar } from './components/LegoProgressBar';
import { VoxelStage3D } from './components/VoxelStage3D';
import { StepManualPanel } from './components/StepManualPanel';
import { BlueprintsView } from './components/BlueprintsView';
import { MaterialsView } from './components/MaterialsView';
import { ReferencesView } from './components/ReferencesView';
import { ProjectLibraryView } from './components/ProjectLibraryView';
import { tallyBlocks } from './data/cathedralVoxels';
import {
  BUILTIN_PROJECTS,
  exportProjectToJson,
  generateStarterTemplate,
  hydrateCustomProject,
  type CustomTemplateId,
} from './data/projects';
import type {
  ProjectDifficulty,
  ProjectProgressState,
  RoseOverrides,
  SerializedCustomProject,
} from './types/project';

type AppTab = 'library' | 'manual' | 'blueprints' | 'materials' | 'references';

const STORAGE_KEY_V2 = 'blockmanual-system-v2';
const LEGACY_STORAGE_KEY_V1 = 'rainbow-cathedral-manual-v1';

const DEFAULT_ROSE_OVERRIDES: RoseOverrides = {
  inner: 'pink_glass',
  mid: 'light_blue_glass',
  outer: 'lime_glass',
  rim: 'orange_glass',
};

interface SavedSystemState {
  activeProjectId: string;
  progressByProject: Record<string, ProjectProgressState>;
  customProjects: SerializedCustomProject[];
}

function defaultProgress(): ProjectProgressState {
  return {
    currentStepId: 1,
    completedSteps: [],
    checkedSubSteps: [],
    gatheredBlocks: [],
    roseOverrides: DEFAULT_ROSE_OVERRIDES,
  };
}

function loadSystemState(): SavedSystemState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<SavedSystemState>;
      return {
        activeProjectId:
          typeof parsed.activeProjectId === 'string' && parsed.activeProjectId
            ? parsed.activeProjectId
            : BUILTIN_PROJECTS[0].id,
        progressByProject:
          parsed.progressByProject && typeof parsed.progressByProject === 'object'
            ? parsed.progressByProject
            : {},
        customProjects: Array.isArray(parsed.customProjects) ? parsed.customProjects : [],
      };
    }

    // Seamless migration from v1 single-project Cathedral progress
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as Partial<ProjectProgressState>;
      return {
        activeProjectId: BUILTIN_PROJECTS[0].id,
        progressByProject: {
          [BUILTIN_PROJECTS[0].id]: {
            currentStepId: legacy.currentStepId ?? 1,
            completedSteps: Array.isArray(legacy.completedSteps) ? legacy.completedSteps : [],
            checkedSubSteps: Array.isArray(legacy.checkedSubSteps) ? legacy.checkedSubSteps : [],
            gatheredBlocks: Array.isArray(legacy.gatheredBlocks) ? legacy.gatheredBlocks : [],
            roseOverrides: legacy.roseOverrides ?? DEFAULT_ROSE_OVERRIDES,
          },
        },
        customProjects: [],
      };
    }
  } catch {
    // Ignore corrupt localStorage and start fresh
  }

  return {
    activeProjectId: BUILTIN_PROJECTS[0].id,
    progressByProject: {},
    customProjects: [],
  };
}

export default function App() {
  const initial = useMemo(() => loadSystemState(), []);

  const [activeTab, setActiveTab] = useState<AppTab>('manual');
  const [activeProjectId, setActiveProjectId] = useState<string>(initial.activeProjectId);
  const [progressByProject, setProgressByProject] = useState<Record<string, ProjectProgressState>>(
    initial.progressByProject
  );
  const [customProjects, setCustomProjects] = useState<SerializedCustomProject[]>(
    initial.customProjects
  );

  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const [kidModeFocused, setKidModeFocused] = useState<boolean>(false);
  const [isFullscreen3D, setIsFullscreen3D] = useState<boolean>(false);
  const [activeBlueprintId, setActiveBlueprintId] = useState<string>('rose');
  const [focusedRefSheet, setFocusedRefSheet] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);

  // Hydrate built-in + custom projects into unified Building System catalog
  const allProjects = useMemo(() => {
    const hydratedCustom = customProjects.map((raw, idx) =>
      hydrateCustomProject(raw, BUILTIN_PROJECTS.length + idx + 1)
    );
    return [...BUILTIN_PROJECTS, ...hydratedCustom];
  }, [customProjects]);

  const activeProject = useMemo(
    () => allProjects.find((p) => p.id === activeProjectId) ?? allProjects[0],
    [allProjects, activeProjectId]
  );

  const activeProgress = useMemo<ProjectProgressState>(() => {
    const stored = progressByProject[activeProject.id];
    if (!stored) return defaultProgress();
    return {
      currentStepId: stored.currentStepId ?? 1,
      completedSteps: stored.completedSteps ?? [],
      checkedSubSteps: stored.checkedSubSteps ?? [],
      gatheredBlocks: stored.gatheredBlocks ?? [],
      roseOverrides: stored.roseOverrides ?? DEFAULT_ROSE_OVERRIDES,
    };
  }, [progressByProject, activeProject.id]);

  const completedStepsSet = useMemo(
    () => new Set<number>(activeProgress.completedSteps),
    [activeProgress.completedSteps]
  );
  const checkedSubStepsSet = useMemo(
    () => new Set<string>(activeProgress.checkedSubSteps),
    [activeProgress.checkedSubSteps]
  );
  const gatheredBlocksSet = useMemo(
    () => new Set<string>(activeProgress.gatheredBlocks),
    [activeProgress.gatheredBlocks]
  );
  const roseOverrides = activeProgress.roseOverrides ?? DEFAULT_ROSE_OVERRIDES;

  // Persist entire Building System state to localStorage
  useEffect(() => {
    try {
      const payload: SavedSystemState = {
        activeProjectId,
        progressByProject,
        customProjects,
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeProjectId, progressByProject, customProjects]);

  // Keep activeBlueprintId valid when switching projects
  useEffect(() => {
    if (!activeProject.blueprints.some((b) => b.id === activeBlueprintId)) {
      setActiveBlueprintId(activeProject.blueprints[0]?.id ?? 'floorplan');
    }
  }, [activeProject, activeBlueprintId]);

  const updateActiveProgress = (updater: (prev: ProjectProgressState) => ProjectProgressState) => {
    const pid = activeProject.id;
    setProgressByProject((prev) => {
      const current = prev[pid] ?? defaultProgress();
      return {
        ...prev,
        [pid]: updater(current),
      };
    });
  };

  // Deterministic Vanilla Minecraft voxel model for the active project
  const voxels = useMemo(
    () =>
      activeProject.buildVoxels(
        activeProject.supportsRoseCustomizer ? { roseOverrides } : undefined
      ),
    [activeProject, roseOverrides]
  );

  const currentStep = useMemo(
    () =>
      activeProject.steps.find((s) => s.id === activeProgress.currentStepId) ??
      activeProject.steps[0],
    [activeProject.steps, activeProgress.currentStepId]
  );

  const totalStages = useMemo(
    () => Math.max(1, ...activeProject.steps.map((s) => s.stageNumber)),
    [activeProject.steps]
  );

  const currentStepBlocks = useMemo(
    () => tallyBlocks(voxels, currentStep.id),
    [voxels, currentStep.id]
  );

  // Keyboard page flipping (Left/Right) and Fullscreen 3D toggle (F / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'manual') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && isFullscreen3D) {
        setIsFullscreen3D(false);
      } else if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setIsFullscreen3D((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        const idx = activeProject.steps.findIndex((s) => s.id === currentStep.id);
        if (idx >= 0 && idx < activeProject.steps.length - 1) {
          const nextId = activeProject.steps[idx + 1].id;
          updateActiveProgress((p) => ({ ...p, currentStepId: nextId }));
          setHighlightedBlockId(null);
        }
      } else if (e.key === 'ArrowLeft') {
        const idx = activeProject.steps.findIndex((s) => s.id === currentStep.id);
        if (idx > 0) {
          const prevId = activeProject.steps[idx - 1].id;
          updateActiveProgress((p) => ({ ...p, currentStepId: prevId }));
          setHighlightedBlockId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, activeProject, currentStep.id, isFullscreen3D]);

  useEffect(() => {
    if (!isFullscreen3D) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen3D]);

  const handleSelectProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setHighlightedBlockId(null);
    setFocusedRefSheet(null);
    setIsFullscreen3D(false);
    setActiveTab('manual');
  };

  const handleSelectStep = (stepId: number) => {
    updateActiveProgress((p) => ({ ...p, currentStepId: stepId }));
    setHighlightedBlockId(null);
    if (activeTab !== 'manual') setActiveTab('manual');
  };

  const handleToggleStepComplete = (stepId: number) => {
    updateActiveProgress((p) => {
      const next = new Set(p.completedSteps);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      return { ...p, completedSteps: Array.from(next) };
    });
  };

  const handleToggleSubStep = (key: string) => {
    updateActiveProgress((p) => {
      const next = new Set(p.checkedSubSteps);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...p, checkedSubSteps: Array.from(next) };
    });
  };

  const handleToggleGathered = (blockId: string) => {
    updateActiveProgress((p) => {
      const next = new Set(p.gatheredBlocks);
      if (next.has(blockId)) next.delete(blockId);
      else next.add(blockId);
      return { ...p, gatheredBlocks: Array.from(next) };
    });
  };

  const handleClearGathered = () => {
    updateActiveProgress((p) => ({ ...p, gatheredBlocks: [] }));
  };

  const handleUpdateRoseOverrides = (next: RoseOverrides) => {
    updateActiveProgress((p) => ({ ...p, roseOverrides: next }));
  };

  const handleToggleHighlightBlock = (blockId: string) => {
    setHighlightedBlockId((prev) => (prev === blockId ? null : blockId));
  };

  const handleOpenBlueprint = (bpId: string) => {
    setActiveBlueprintId(bpId);
    setActiveTab('blueprints');
  };

  const handleOpenReference = (sheetIndex: number) => {
    setFocusedRefSheet(sheetIndex);
    setActiveTab('references');
  };

  const handleCreateCustomProject = (params: {
    templateId: CustomTemplateId;
    title: string;
    tagline: string;
    difficulty: ProjectDifficulty;
  }) => {
    const created = generateStarterTemplate(
      params.templateId,
      params.title,
      params.tagline,
      params.difficulty
    );
    setCustomProjects((prev) => [...prev, created]);
    setActiveProjectId(created.id);
    setHighlightedBlockId(null);
    setActiveTab('manual');
  };

  const handleImportProject = (raw: SerializedCustomProject) => {
    setCustomProjects((prev) => [...prev, raw]);
    setActiveProjectId(raw.id);
    setHighlightedBlockId(null);
  };

  const handleExportProject = (projectId: string) => {
    const proj = allProjects.find((p) => p.id === projectId);
    if (!proj) return;
    const projProgress = progressByProject[proj.id];
    const projVoxels = proj.buildVoxels(
      proj.supportsRoseCustomizer
        ? { roseOverrides: projProgress?.roseOverrides ?? DEFAULT_ROSE_OVERRIDES }
        : undefined
    );
    const json = exportProjectToJson(proj, projVoxels);
    const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.id}-blueprint.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleResetProjectProgress = (projectId: string) => {
    setProgressByProject((prev) => ({
      ...prev,
      [projectId]: defaultProgress(),
    }));
  };

  const handleDeleteCustomProject = (projectId: string) => {
    setCustomProjects((prev) => prev.filter((p) => p.id !== projectId));
    setProgressByProject((prev) => {
      const next = { ...prev };
      delete next[projectId];
      return next;
    });
    if (activeProjectId === projectId) {
      setActiveProjectId(BUILTIN_PROJECTS[0].id);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A]">
      {/* Top Bar — Strict 3-Zone Single-Row Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DCE4EE]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single Building System Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0"
          >
            BlockManual
          </button>

          {/* Zone 2: 5 Clean Single-Line Navigation Links */}
          <nav
            aria-label="Manual sections"
            className="flex items-center gap-5 sm:gap-7 text-sm font-medium overflow-x-auto"
          >
            {(
              [
                { id: 'library', label: 'Projects' },
                { id: 'manual', label: 'Step Manual' },
                { id: 'blueprints', label: '2D Blueprints' },
                { id: 'materials', label: 'Material List' },
                { id: 'references', label: 'References' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'references') setFocusedRefSheet(null);
                    setActiveTab(item.id);
                  }}
                  className={`relative py-4 text-sm transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#0F172A] font-semibold'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#0D9488]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {activeTab === 'library' ? (
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0D9488] text-white hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0"
              >
                New Project
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setKidModeFocused((prev) => !prev);
                  if (activeTab !== 'manual') setActiveTab('manual');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  kidModeFocused
                    ? 'bg-[#D97706] text-white hover:bg-[#B45309]'
                    : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                }`}
              >
                {kidModeFocused ? 'Co-op Jobs: On' : 'Co-op Jobs'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Clickable LEGO Progress Bar — Always Accessible on Step Manual */}
      {activeTab === 'manual' && (
        <LegoProgressBar
          projectNumber={activeProject.projectNumber}
          projectTitle={activeProject.title}
          steps={activeProject.steps}
          currentStepId={currentStep.id}
          completedSteps={completedStepsSet}
          onSelectStep={handleSelectStep}
          onOpenLibrary={() => setActiveTab('library')}
        />
      )}

      {/* Active Workspace View */}
      <main className="flex-1">
        <ErrorBoundary fallbackTitle="Workspace Rendering Error">
          {activeTab === 'library' && (
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
              <ProjectLibraryView
                projects={allProjects}
                activeProjectId={activeProject.id}
                progressByProject={progressByProject}
                isCreateModalOpen={isCreateModalOpen}
                onOpenCreateModal={() => setIsCreateModalOpen(true)}
                onCloseCreateModal={() => setIsCreateModalOpen(false)}
                onSelectProject={handleSelectProject}
                onCreateProject={handleCreateCustomProject}
                onImportProject={handleImportProject}
                onExportProject={handleExportProject}
                onResetProjectProgress={handleResetProjectProgress}
                onDeleteCustomProject={handleDeleteCustomProject}
              />
            </div>
          )}

          {activeTab === 'manual' && (
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_430px] gap-4 lg:h-[calc(100vh-196px)] lg:min-h-[580px]">
                {/* Left Primary Stage: Interactive 3D Voxel Viewer */}
                <ErrorBoundary fallbackTitle="3D Voxel Stage Error">
                  <VoxelStage3D
                    project={activeProject}
                    voxels={voxels}
                    currentStep={currentStep}
                    currentStepBlocks={currentStepBlocks}
                    completedSteps={completedStepsSet}
                    highlightedBlockId={highlightedBlockId}
                    isFullscreen={isFullscreen3D}
                    onToggleFullscreen={() => setIsFullscreen3D((prev) => !prev)}
                    onToggleStepComplete={handleToggleStepComplete}
                    onToggleHighlightBlock={handleToggleHighlightBlock}
                    onClearHighlightedBlock={() => setHighlightedBlockId(null)}
                    onSelectStep={handleSelectStep}
                  />
                </ErrorBoundary>

                {/* Right Instruction Booklet: Parts Box, Coordinates, Co-op Job */}
                <StepManualPanel
                  step={currentStep}
                  totalSteps={activeProject.steps.length}
                  totalStages={totalStages}
                  hasReferences={activeProject.referenceSheets.length > 0}
                  stepBlocks={currentStepBlocks}
                  isCompleted={completedStepsSet.has(currentStep.id)}
                  checkedSubSteps={checkedSubStepsSet}
                  highlightedBlockId={highlightedBlockId}
                  kidModeFocused={kidModeFocused}
                  onToggleStepComplete={handleToggleStepComplete}
                  onToggleSubStep={handleToggleSubStep}
                  onToggleHighlightBlock={handleToggleHighlightBlock}
                  onNavigateStep={handleSelectStep}
                  onOpenBlueprint={handleOpenBlueprint}
                  onOpenReference={handleOpenReference}
                />
              </div>
            </div>
          )}

          {activeTab === 'blueprints' && (
            <BlueprintsView
              project={activeProject}
              voxels={voxels}
              activeBlueprintId={activeBlueprintId}
              onSelectBlueprint={setActiveBlueprintId}
              roseOverrides={roseOverrides}
              onUpdateRoseOverrides={handleUpdateRoseOverrides}
              onJumpToStep={handleSelectStep}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsView
              project={activeProject}
              voxels={voxels}
              completedSteps={completedStepsSet}
              gatheredBlocks={gatheredBlocksSet}
              onToggleGathered={handleToggleGathered}
              onClearGathered={handleClearGathered}
            />
          )}

          {activeTab === 'references' && (
            <ReferencesView
              project={activeProject}
              initialSheetIndex={focusedRefSheet}
              onJumpToStep={handleSelectStep}
              onOpenBlueprints={() => setActiveTab('blueprints')}
            />
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
}
