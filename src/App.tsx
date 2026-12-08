import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Keyboard,
  Maximize2,
  Moon,
  PanelLeftOpen,
  PanelRightOpen,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  VoxelStage3D,
  type ViewportCameraHandle,
  type ViewportViewMode,
} from './components/VoxelStage3D';
import { WorkspaceSidebarLeft } from './components/WorkspaceSidebarLeft';
import { WorkspaceSidebarRight } from './components/WorkspaceSidebarRight';
import { ProjectLibraryView } from './components/ProjectLibraryView';
import { BuildOverviewView } from './components/BuildOverviewView';
import { MaterialsView } from './components/MaterialsView';
import { BlueprintsView } from './components/BlueprintsView';
import { BuildEditorView } from './components/BuildEditorView';
import { SchematicImportModal } from './components/SchematicImportModal';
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

type AppScreen = 'workspace' | 'library' | 'overview' | 'materials' | 'blueprints' | 'editor';
type ThemeMode = 'dark' | 'light';

const STORAGE_KEY_V2 = 'blockmanual-system-v2';
const LEGACY_STORAGE_KEY_V1 = 'rainbow-cathedral-manual-v1';
const THEME_STORAGE_KEY = 'blockplan-theme';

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

function loadInitialTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Default to Graphite & Amber dark workspace
  }
  return 'dark';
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
    // Ignore corrupt localStorage
  }

  return {
    activeProjectId: BUILTIN_PROJECTS[0].id,
    progressByProject: {},
    customProjects: [],
  };
}

/** Crisp amber isometric cube brand mark matching Blockplan identity */
const BlockplanLogoMark: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0">
    <path
      d="M12 2.5L20.5 7.4V16.6L12 21.5L3.5 16.6V7.4L12 2.5Z"
      stroke="#F59E0B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M12 12L20.5 7.4M12 12L3.5 7.4M12 12V21.5" stroke="#F59E0B" strokeWidth="1.8" />
    <path d="M12 2.5L20.5 7.4L12 12L3.5 7.4L12 2.5Z" fill="#F59E0B" fillOpacity="0.22" />
  </svg>
);

export default function App() {
  const initial = useMemo(() => loadSystemState(), []);

  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [activeScreen, setActiveScreen] = useState<AppScreen>('workspace');
  const [activeProjectId, setActiveProjectId] = useState<string>(initial.activeProjectId);
  const [progressByProject, setProgressByProject] = useState<Record<string, ProjectProgressState>>(
    initial.progressByProject
  );
  const [customProjects, setCustomProjects] = useState<SerializedCustomProject[]>(
    initial.customProjects
  );

  // 3D Viewport & Workspace panel states
  const [viewMode, setViewMode] = useState<ViewportViewMode>('current-step');
  const [showPreviousSteps, setShowPreviousSteps] = useState<boolean>(true);
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [uiHidden, setUiHidden] = useState<boolean>(false);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const [activeBlueprintId, setActiveBlueprintId] = useState<string>('floorplan');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isSchematicModalOpen, setIsSchematicModalOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);

  // Resizable & collapsible desktop sidebars + tablet drawers
  const [leftWidth, setLeftWidth] = useState<number>(256);
  const [rightWidth, setRightWidth] = useState<number>(320);
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(false);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'left' | 'right'>('none');

  const cameraHandleRef = useRef<ViewportCameraHandle | null>(null);

  // Sync `.dark` class on <html> and persist preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  // Hydrate built-in + custom projects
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

  // Persist project progress & custom builds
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

  useEffect(() => {
    if (!activeProject.blueprints.some((b) => b.id === activeBlueprintId)) {
      setActiveBlueprintId(activeProject.blueprints[0]?.id ?? 'floorplan');
    }
  }, [activeProject, activeBlueprintId]);

  const updateActiveProgress = useCallback(
    (updater: (prev: ProjectProgressState) => ProjectProgressState) => {
      const pid = activeProject.id;
      setProgressByProject((prev) => {
        const current = prev[pid] ?? defaultProgress();
        return {
          ...prev,
          [pid]: updater(current),
        };
      });
    },
    [activeProject.id]
  );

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

  const currentStepBlocks = useMemo(
    () => tallyBlocks(voxels, currentStep.id),
    [voxels, currentStep.id]
  );

  // Resizable sidebar pointer drag handler
  const startSidebarResize = (side: 'left' | 'right') => (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = side === 'left' ? leftWidth : rightWidth;
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (side === 'left') {
        setLeftWidth(Math.max(210, Math.min(360, startW + dx)));
      } else {
        setRightWidth(Math.max(260, Math.min(440, startW - dx)));
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Mark current step complete AND advance to next step (Spacebar shortcut)
  const completeCurrentAndAdvance = useCallback(() => {
    const idx = activeProject.steps.findIndex((s) => s.id === currentStep.id);
    const nextStep = idx >= 0 && idx < activeProject.steps.length - 1 ? activeProject.steps[idx + 1] : null;
    updateActiveProgress((p) => {
      const nextDone = new Set(p.completedSteps);
      nextDone.add(currentStep.id);
      return {
        ...p,
        completedSteps: Array.from(nextDone),
        currentStepId: nextStep ? nextStep.id : p.currentStepId,
      };
    });
    setHighlightedBlockId(null);
  }, [activeProject.steps, currentStep.id, updateActiveProgress]);

  // Global Blockplan Keyboard Shortcuts:
  // F (Focus Mode), Left/Right (Prev/Next Step), Space (Complete & Advance),
  // H (Hide UI), L (Layer View), 1/2/3 (Front/Side/Top), Esc (Return to Workspace)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const on3DStage = activeScreen === 'workspace' || isFocusMode;

      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (uiHidden) {
          setUiHidden(false);
        } else if (isFocusMode) {
          setIsFocusMode(false);
        }
        return;
      }

      if (!on3DStage) return;

      const lower = e.key.toLowerCase();
      if (lower === 'f') {
        e.preventDefault();
        setIsFocusMode((prev) => !prev);
      } else if (lower === 'h') {
        e.preventDefault();
        setUiHidden((prev) => !prev);
      } else if (lower === 'l') {
        e.preventDefault();
        setViewMode((prev) => (prev === 'layer' ? 'current-step' : 'layer'));
      } else if (e.key === '1') {
        cameraHandleRef.current?.snapView('front');
      } else if (e.key === '2') {
        cameraHandleRef.current?.snapView('side');
      } else if (e.key === '3') {
        cameraHandleRef.current?.snapView('top');
      } else if (e.key === ' ') {
        e.preventDefault();
        completeCurrentAndAdvance();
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
  }, [
    activeScreen,
    isFocusMode,
    uiHidden,
    shortcutsOpen,
    activeProject.steps,
    currentStep.id,
    updateActiveProgress,
    completeCurrentAndAdvance,
  ]);

  // Project & Step handlers
  const handleSelectProject = (projectId: string, launchFocus = false) => {
    setActiveProjectId(projectId);
    setHighlightedBlockId(null);
    setActiveScreen('workspace');
    setIsFocusMode(launchFocus);
    setUiHidden(false);
  };

  const handleOpenProjectOverview = (projectId: string) => {
    setActiveProjectId(projectId);
    setHighlightedBlockId(null);
    setIsFocusMode(false);
    setActiveScreen('overview');
  };

  const handleSelectStep = (stepId: number) => {
    updateActiveProgress((p) => ({ ...p, currentStepId: stepId }));
    setHighlightedBlockId(null);
    setMobileDrawer('none');
    if (activeScreen !== 'workspace') setActiveScreen('workspace');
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
    setActiveScreen('workspace');
  };

  const handleSaveEditorProject = (proj: SerializedCustomProject, openAfterSave: boolean) => {
    setCustomProjects((prev) => {
      const exists = prev.some((c) => c.id === proj.id);
      if (exists) return prev.map((c) => (c.id === proj.id ? proj : c));
      return [...prev, proj];
    });
    if (openAfterSave) {
      setActiveProjectId(proj.id);
      setHighlightedBlockId(null);
      setActiveScreen('workspace');
    }
  };

  const handleImportProject = (raw: SerializedCustomProject) => {
    setCustomProjects((prev) => [...prev, raw]);
    setActiveProjectId(raw.id);
    setHighlightedBlockId(null);
  };

  const handleSchematicImported = (raw: SerializedCustomProject, launchFocus: boolean) => {
    setCustomProjects((prev) => [...prev, raw]);
    setActiveProjectId(raw.id);
    setHighlightedBlockId(null);
    setActiveScreen('workspace');
    setIsFocusMode(launchFocus);
    setUiHidden(false);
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

  const completedCount = completedStepsSet.size;
  const totalSteps = activeProject.steps.length;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  const isWorkspaceScreen = activeScreen === 'workspace';

  return (
    <div
      className={`${
        isWorkspaceScreen ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } flex flex-col studio-backdrop text-[#18181B] dark:text-[#F4F4F5]`}
    >
      {/* ================================================================= */}
      {/* BLOCKPLAN COMPACT TOP TOOLBAR (Matches Mockup Header Bar)         */}
      {/* ================================================================= */}
      {!uiHidden && (
        <header className="frosted-panel sticky top-0 z-30 h-12 shrink-0 bg-white/76 dark:bg-[#141416]/76 border-b border-black/10 dark:border-white/[0.09] px-3 sm:px-4 flex items-center justify-between gap-2.5">
          {/* Left: BLOCKPLAN Brand Mark + Breadcrumb */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            <button
              type="button"
              onClick={() => setActiveScreen('workspace')}
              className="flex items-center gap-2 shrink-0 group focus:outline-none"
            >
              <BlockplanLogoMark />
              <span className="font-display text-sm font-bold tracking-wider uppercase text-[#18181B] dark:text-[#F4F4F5] group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                Blockplan
              </span>
            </button>

            <span aria-hidden="true" className="h-4 w-px bg-[#DCDCE0] dark:bg-[#303035] shrink-0 hidden md:block" />

            <div className="hidden md:flex items-center gap-1 text-xs min-w-0">
              <button
                type="button"
                onClick={() => setActiveScreen('library')}
                className="text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] transition-colors shrink-0"
              >
                Builds
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF] dark:text-[#4B5563] shrink-0" />
              <button
                type="button"
                onClick={() => setActiveScreen('overview')}
                className="font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:text-amber-600 dark:hover:text-amber-400 truncate max-w-[120px] xl:max-w-[230px] transition-colors"
              >
                {activeProject.title}
              </button>
            </div>
          </div>

          {/* Center: Chronological Build Workflow Navigation */}
          <nav
            aria-label="Blockplan views"
            className="flex items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {(
              [
                { id: 'library', label: 'Library' },
                { id: 'overview', label: 'Overview' },
                { id: 'materials', label: 'Materials' },
                { id: 'workspace', label: 'Build' },
                { id: 'blueprints', label: 'Blueprints' },
                { id: 'editor', label: 'Editor' },
              ] as const
            ).map((item) => {
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveScreen(item.id)}
                  className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                      : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-[#F3F4F6] dark:hover:bg-[#202023]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Progress Readout + Theme Switch + Focus Mode */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Step Progress Track (Matches Mockup) */}
            <div className="hidden xl:flex items-center gap-2.5">
              <span className="font-mono text-[11px] font-medium tabular-nums text-[#4B5563] dark:text-[#B4B4BC]">
                {completedCount} / {totalSteps} steps
              </span>
              <div className="w-24 h-1.5 rounded-full bg-[#E5E7EB] dark:bg-[#2B2B30] overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <span aria-hidden="true" className="hidden xl:block h-4 w-px bg-[#DCDCE0] dark:bg-[#303035]" />

            {/* Segmented Light / Dark Theme Switch (Matches Mockup) */}
            <div
              role="group"
              aria-label="Theme switcher"
              className="inline-flex items-center rounded-md border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#1C1C1F] p-0.5"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                title="Light mode (Neutral grey & amber)"
                className={`p-1 rounded transition-colors ${
                  theme === 'light'
                    ? 'bg-amber-500/20 text-amber-600'
                    : 'text-[#6B7280] dark:text-[#8A8A93] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                title="Dark mode (Gray/Black & amber)"
                className={`p-1 rounded transition-colors ${
                  theme === 'dark'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'text-[#6B7280] dark:text-[#8A8A93] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Schematic (.schem / .litematic) AI Importer */}
            <button
              type="button"
              onClick={() => setIsSchematicModalOpen(true)}
              title="Import .litematic / .schem & generate AI manual"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.05] text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden lg:inline">Import</span>
            </button>

            {/* Keyboard Shortcuts Quick Reference */}
            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard shortcuts"
              className="hidden md:inline-flex p-1.5 rounded-md border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/[0.05] text-[#4B5563] dark:text-[#B4B4BC] hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>

            {/* Primary Focus Mode Trigger */}
            <button
              type="button"
              onClick={() => {
                setActiveScreen('workspace');
                setIsFocusMode(true);
              }}
              title="Enter Focus Mode (F)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Focus Mode</span>
            </button>
          </div>
        </header>
      )}

      {/* ================================================================= */}
      {/* ACTIVE SCREEN CONTENT                                             */}
      {/* ================================================================= */}
      <main
        className={`flex-1 flex flex-col min-h-0 ${
          isWorkspaceScreen ? 'overflow-hidden' : ''
        }`}
      >
        <ErrorBoundary fallbackTitle="Blockplan Workspace Error">
          {activeScreen === 'workspace' && (
            <div className="relative flex-1 flex min-h-0 w-full overflow-hidden">
              {/* LEFT SIDEBAR (Desktop Resizable & Collapsible) */}
              {!isFocusMode && !uiHidden && !leftCollapsed && (
                <div
                  style={{ width: `${leftWidth}px` }}
                  className="hidden lg:flex shrink-0 h-full relative"
                >
                  <div className="flex-1 min-w-0 h-full">
                    <WorkspaceSidebarLeft
                      project={activeProject}
                      currentStepId={currentStep.id}
                      completedSteps={completedStepsSet}
                      onSelectStep={handleSelectStep}
                      onToggleStepComplete={handleToggleStepComplete}
                      onOpenOverview={() => setActiveScreen('overview')}
                      onCollapse={() => setLeftCollapsed(true)}
                    />
                  </div>
                  {/* Vertical Resize Handle */}
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    onPointerDown={startSidebarResize('left')}
                    title="Drag to resize sidebar"
                    className="w-1 cursor-col-resize hover:bg-amber-500/60 active:bg-amber-500 transition-colors shrink-0"
                  />
                </div>
              )}

              {/* Collapsed Left Rail Button */}
              {!isFocusMode && !uiHidden && leftCollapsed && (
                <div className="frosted-panel hidden lg:flex shrink-0 flex-col items-center py-2.5 px-1 border-r border-black/10 dark:border-white/[0.09] bg-white/72 dark:bg-[#151517]/74">
                  <button
                    type="button"
                    onClick={() => setLeftCollapsed(false)}
                    title="Expand Build Phases sidebar"
                    className="p-1.5 rounded-md text-[#6B7280] dark:text-[#A1A1AA] hover:text-amber-500 hover:bg-black/5 dark:hover:bg-white/[0.06]"
                  >
                    <PanelLeftOpen className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* CENTER: 3D CAD VIEWPORT + TIMELINE (+ FOCUS MODE) */}
              <div className="flex-1 min-w-0 min-h-0 h-full flex flex-col overflow-hidden">
                <ErrorBoundary fallbackTitle="3D Viewport Error">
                  <VoxelStage3D
                    project={activeProject}
                    voxels={voxels}
                    currentStep={currentStep}
                    currentStepBlocks={currentStepBlocks}
                    completedSteps={completedStepsSet}
                    checkedSubSteps={checkedSubStepsSet}
                    highlightedBlockId={highlightedBlockId}
                    theme={theme}
                    viewMode={viewMode}
                    onChangeViewMode={setViewMode}
                    showPreviousSteps={showPreviousSteps}
                    onToggleShowPrevious={() => setShowPreviousSteps((s) => !s)}
                    isFocusMode={isFocusMode}
                    onToggleFocusMode={() => setIsFocusMode((f) => !f)}
                    uiHidden={uiHidden}
                    onToggleUiHidden={() => setUiHidden((h) => !h)}
                    onToggleStepComplete={handleToggleStepComplete}
                    onToggleSubStep={handleToggleSubStep}
                    onToggleHighlightBlock={(id) =>
                      setHighlightedBlockId((prev) => (prev === id ? null : id))
                    }
                    onClearHighlightedBlock={() => setHighlightedBlockId(null)}
                    onSelectStep={handleSelectStep}
                    onOpenMobileDrawer={(side) =>
                      setMobileDrawer((d) => (d === side ? 'none' : side))
                    }
                    cameraHandleRef={cameraHandleRef}
                  />
                </ErrorBoundary>
              </div>

              {/* Collapsed Right Rail Button */}
              {!isFocusMode && !uiHidden && rightCollapsed && (
                <div className="frosted-panel hidden lg:flex shrink-0 flex-col items-center py-2.5 px-1 border-l border-black/10 dark:border-white/[0.09] bg-white/72 dark:bg-[#151517]/74">
                  <button
                    type="button"
                    onClick={() => setRightCollapsed(false)}
                    title="Expand Instructions & Required Blocks sidebar"
                    className="p-1.5 rounded-md text-[#6B7280] dark:text-[#A1A1AA] hover:text-amber-500 hover:bg-black/5 dark:hover:bg-white/[0.06]"
                  >
                    <PanelRightOpen className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* RIGHT SIDEBAR (Desktop Resizable & Collapsible) */}
              {!isFocusMode && !uiHidden && !rightCollapsed && (
                <div
                  style={{ width: `${rightWidth}px` }}
                  className="hidden lg:flex shrink-0 h-full relative"
                >
                  {/* Vertical Resize Handle */}
                  <div
                    role="separator"
                    aria-orientation="vertical"
                    onPointerDown={startSidebarResize('right')}
                    title="Drag to resize inspector"
                    className="w-1 cursor-col-resize hover:bg-amber-500/60 active:bg-amber-500 transition-colors shrink-0"
                  />
                  <div className="flex-1 min-w-0 h-full">
                    <WorkspaceSidebarRight
                      step={currentStep}
                      stepBlocks={currentStepBlocks}
                      isCompleted={completedStepsSet.has(currentStep.id)}
                      showPreviousSteps={showPreviousSteps}
                      checkedSubSteps={checkedSubStepsSet}
                      highlightedBlockId={highlightedBlockId}
                      onToggleStepComplete={handleToggleStepComplete}
                      onToggleShowPrevious={() => setShowPreviousSteps((s) => !s)}
                      onToggleSubStep={handleToggleSubStep}
                      onToggleHighlightBlock={(id) =>
                        setHighlightedBlockId((prev) => (prev === id ? null : id))
                      }
                      onOpenBlueprint={(bpId) => {
                        setActiveBlueprintId(bpId);
                        setActiveScreen('blueprints');
                      }}
                      onCollapse={() => setRightCollapsed(true)}
                    />
                  </div>
                </div>
              )}

              {/* TABLET / MOBILE SLIDE-OVER DRAWERS */}
              {mobileDrawer !== 'none' && !isFocusMode && (
                <div
                  className="lg:hidden fixed inset-0 z-40 bg-black/50 flex"
                  onClick={() => setMobileDrawer('none')}
                >
                  <div
                    className={`w-[300px] max-w-[85vw] h-full shadow-2xl ${
                      mobileDrawer === 'right' ? 'ml-auto' : ''
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {mobileDrawer === 'left' ? (
                      <WorkspaceSidebarLeft
                        project={activeProject}
                        currentStepId={currentStep.id}
                        completedSteps={completedStepsSet}
                        onSelectStep={handleSelectStep}
                        onToggleStepComplete={handleToggleStepComplete}
                        onOpenOverview={() => {
                          setMobileDrawer('none');
                          setActiveScreen('overview');
                        }}
                        onCollapse={() => setMobileDrawer('none')}
                      />
                    ) : (
                      <WorkspaceSidebarRight
                        step={currentStep}
                        stepBlocks={currentStepBlocks}
                        isCompleted={completedStepsSet.has(currentStep.id)}
                        showPreviousSteps={showPreviousSteps}
                        checkedSubSteps={checkedSubStepsSet}
                        highlightedBlockId={highlightedBlockId}
                        onToggleStepComplete={handleToggleStepComplete}
                        onToggleShowPrevious={() => setShowPreviousSteps((s) => !s)}
                        onToggleSubStep={handleToggleSubStep}
                        onToggleHighlightBlock={(id) =>
                          setHighlightedBlockId((prev) => (prev === id ? null : id))
                        }
                        onOpenBlueprint={(bpId) => {
                          setMobileDrawer('none');
                          setActiveBlueprintId(bpId);
                          setActiveScreen('blueprints');
                        }}
                        onCollapse={() => setMobileDrawer('none')}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeScreen === 'library' && (
            <ProjectLibraryView
              projects={allProjects}
              activeProjectId={activeProject.id}
              progressByProject={progressByProject}
              isCreateModalOpen={isCreateModalOpen}
              onOpenCreateModal={() => setIsCreateModalOpen(true)}
              onCloseCreateModal={() => setIsCreateModalOpen(false)}
              onOpenSchematicModal={() => setIsSchematicModalOpen(true)}
              onSelectProject={handleSelectProject}
              onOpenOverview={handleOpenProjectOverview}
              onCreateProject={handleCreateCustomProject}
              onImportProject={handleImportProject}
              onExportProject={handleExportProject}
              onResetProjectProgress={handleResetProjectProgress}
              onDeleteCustomProject={handleDeleteCustomProject}
            />
          )}

          {activeScreen === 'overview' && (
            <BuildOverviewView
              project={activeProject}
              voxels={voxels}
              currentStepId={currentStep.id}
              completedSteps={completedStepsSet}
              onOpenFocusMode={() => {
                setActiveScreen('workspace');
                setIsFocusMode(true);
              }}
              onOpenWorkspace={(stepId) => {
                if (stepId !== undefined) {
                  updateActiveProgress((p) => ({ ...p, currentStepId: stepId }));
                }
                setActiveScreen('workspace');
                setIsFocusMode(false);
              }}
              onOpenMaterials={() => setActiveScreen('materials')}
              onOpenBlueprints={() => setActiveScreen('blueprints')}
              onExportProject={() => handleExportProject(activeProject.id)}
            />
          )}

          {activeScreen === 'materials' && (
            <MaterialsView
              project={activeProject}
              voxels={voxels}
              completedSteps={completedStepsSet}
              gatheredBlocks={gatheredBlocksSet}
              onToggleGathered={handleToggleGathered}
              onClearGathered={() => updateActiveProgress((p) => ({ ...p, gatheredBlocks: [] }))}
            />
          )}

          {activeScreen === 'blueprints' && (
            <BlueprintsView
              project={activeProject}
              voxels={voxels}
              activeBlueprintId={activeBlueprintId}
              onSelectBlueprint={setActiveBlueprintId}
              roseOverrides={roseOverrides}
              onUpdateRoseOverrides={(next) =>
                updateActiveProgress((p) => ({ ...p, roseOverrides: next }))
              }
              onJumpToStep={handleSelectStep}
            />
          )}

          {activeScreen === 'editor' && (
            <BuildEditorView
              customProjects={customProjects}
              onSaveCustomProject={handleSaveEditorProject}
            />
          )}
        </ErrorBoundary>
      </main>

      {/* Keyboard Shortcuts Reference Modal */}
      {shortcutsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="frosted-glass w-full max-w-md rounded-xl bg-white/84 dark:bg-[#17171A]/82 border border-black/12 dark:border-white/12 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-black/8 dark:border-white/10 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#18181B] dark:text-[#F4F4F5]">
                Blockplan Keyboard Shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setShortcutsOpen(false)}
                className="p-1 text-[#6B7280] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                aria-label="Close shortcuts"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 divide-y divide-[#E5E7EB] dark:divide-[#2A2A2E] text-xs">
              {[
                ['F', 'Toggle Focus Mode (fullscreen interactive manual)'],
                ['← / →', 'Previous / next construction step'],
                ['Space', 'Mark current step complete and advance'],
                ['H', 'Hide / show all interface panels'],
                ['L', 'Toggle horizontal Layer viewing mode'],
                ['1 / 2 / 3', 'Snap camera to Front, Side, and Top views'],
                ['Esc', 'Exit Focus Mode and return to workspace'],
                ['WASD / Q / E', 'Fly camera smoothly inside interiors'],
              ].map(([keys, desc]) => (
                <div key={keys} className="py-2 flex items-center justify-between gap-4">
                  <span className="text-[#4B5563] dark:text-[#B4B4BC]">{desc}</span>
                  <kbd className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-amber-700 dark:text-amber-300 whitespace-nowrap">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Schematic (.litematic / .schem / .nbt) + Gemini AI Manual Studio */}
      <SchematicImportModal
        isOpen={isSchematicModalOpen}
        onClose={() => setIsSchematicModalOpen(false)}
        onImportReady={handleSchematicImported}
      />
    </div>
  );
}
