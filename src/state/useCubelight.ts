import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BUILTIN_PROJECTS, hydrateCustomProject } from '../data/projects';
import type {
  BuildProject,
  ManualOrigin,
  ProjectProgressState,
  RoseOverrides,
  SerializedCustomProject,
} from '../types/project';
import { loadLocalState, saveLocalState, type SavedState } from './localStore';

export const DEFAULT_ROSE_OVERRIDES: RoseOverrides = {
  inner: 'pink_glass',
  mid: 'light_blue_glass',
  outer: 'lime_glass',
  rim: 'orange_glass',
};

export function defaultProgress(): ProjectProgressState {
  return {
    currentStepId: 1,
    completedSteps: [],
    checkedSubSteps: [],
    gatheredBlocks: [],
    placedLayers: [],
    roseOverrides: DEFAULT_ROSE_OVERRIDES,
  };
}

export function originOf(project: BuildProject, raw?: SerializedCustomProject): ManualOrigin | 'library' {
  if (!project.isCustom) return 'library';
  if (raw?.origin) return raw.origin;
  if (project.id.startsWith('schematic-')) return 'import';
  if (project.id.startsWith('ai-')) return 'ai';
  return 'editor';
}

/**
 * Everything the screens share: the builds (built-in and the visitor's own),
 * progress per build, and the actions that change them. Saving goes through
 * localStore here; the Entry sync layer (src/state/entrySync.ts) watches the
 * same state and mirrors it to Entry data collections.
 */
export function useCubelight() {
  const initial = useMemo<SavedState>(() => loadLocalState(), []);
  const [activeProjectId, setActiveProjectId] = useState<string>(initial.activeProjectId || BUILTIN_PROJECTS[0].id);
  const [progressByProject, setProgressByProject] = useState<Record<string, ProjectProgressState>>(initial.progressByProject);
  const [customProjects, setCustomProjects] = useState<SerializedCustomProject[]>(initial.customProjects);

  const firstSave = useRef(true);
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    saveLocalState({ activeProjectId, progressByProject, customProjects });
  }, [activeProjectId, progressByProject, customProjects]);

  const allProjects = useMemo<BuildProject[]>(() => {
    const hydrated = customProjects.map((raw, idx) => hydrateCustomProject(raw, BUILTIN_PROJECTS.length + idx + 1));
    // Number steps 1..N in order (some built-in data shares a stage number between two steps).
    return [...BUILTIN_PROJECTS, ...hydrated].map((p) => ({
      ...p,
      steps: p.steps.map((s, i) => (s.stageNumber === i + 1 ? s : { ...s, stageNumber: i + 1 })),
    }));
  }, [customProjects]);

  const rawById = useMemo(() => new Map(customProjects.map((p) => [p.id, p])), [customProjects]);

  const getProject = useCallback((id: string | undefined) => allProjects.find((p) => p.id === id), [allProjects]);

  const getProgress = useCallback(
    (id: string): ProjectProgressState => {
      const stored = progressByProject[id];
      if (!stored) return defaultProgress();
      return {
        ...defaultProgress(),
        ...stored,
        roseOverrides: stored.roseOverrides ?? DEFAULT_ROSE_OVERRIDES,
      };
    },
    [progressByProject]
  );

  /** `touch: false` for bookkeeping that shouldn't win a merge against a real change made elsewhere. */
  const updateProgress = useCallback(
    (id: string, updater: (prev: ProjectProgressState) => ProjectProgressState, touch = true) => {
      setProgressByProject((prev) => {
        const before = { ...defaultProgress(), ...prev[id] };
        const after = updater(before);
        return { ...prev, [id]: touch ? { ...after, updatedAt: Date.now() } : after };
      });
    },
    []
  );

  const toggleIn = (list: string[] | number[] | undefined, value: string | number) => {
    const set = new Set<string | number>(list ?? []);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    return Array.from(set);
  };

  const actions = useMemo(
    () => ({
      openProject(id: string) {
        setActiveProjectId(id);
        updateProgress(id, (p) => ({ ...p, lastOpenedAt: Date.now() }), false);
      },
      setStep(id: string, stepId: number) {
        updateProgress(id, (p) => ({ ...p, currentStepId: stepId }));
      },
      toggleStepDone(id: string, stepId: number) {
        updateProgress(id, (p) => ({ ...p, completedSteps: toggleIn(p.completedSteps, stepId) as number[] }));
      },
      completeAndAdvance(project: BuildProject, stepId: number) {
        const idx = project.steps.findIndex((s) => s.id === stepId);
        const next = idx >= 0 && idx < project.steps.length - 1 ? project.steps[idx + 1] : null;
        updateProgress(project.id, (p) => ({
          ...p,
          completedSteps: Array.from(new Set([...p.completedSteps, stepId])),
          currentStepId: next ? next.id : p.currentStepId,
        }));
      },
      toggleSubStep(id: string, key: string) {
        updateProgress(id, (p) => ({ ...p, checkedSubSteps: toggleIn(p.checkedSubSteps, key) as string[] }));
      },
      toggleGathered(id: string, blockId: string) {
        updateProgress(id, (p) => ({ ...p, gatheredBlocks: toggleIn(p.gatheredBlocks, blockId) as string[] }));
      },
      setGathered(id: string, blockIds: string[]) {
        updateProgress(id, (p) => ({ ...p, gatheredBlocks: blockIds }));
      },
      toggleLayerPlaced(id: string, layerKey: string) {
        updateProgress(id, (p) => ({ ...p, placedLayers: toggleIn(p.placedLayers, layerKey) as string[] }));
      },
      setRoseOverrides(id: string, next: RoseOverrides) {
        updateProgress(id, (p) => ({ ...p, roseOverrides: next }));
      },
      resetProgress(id: string) {
        setProgressByProject((prev) => ({ ...prev, [id]: { ...defaultProgress(), updatedAt: Date.now() } }));
      },
      saveCustomProject(project: SerializedCustomProject) {
        const stamped = { ...project, updatedAt: Date.now() };
        setCustomProjects((prev) =>
          prev.some((p) => p.id === project.id) ? prev.map((p) => (p.id === project.id ? stamped : p)) : [...prev, stamped]
        );
      },
      deleteCustomProject(id: string) {
        setCustomProjects((prev) => prev.filter((p) => p.id !== id));
        setProgressByProject((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setActiveProjectId((cur) => (cur === id ? BUILTIN_PROJECTS[0].id : cur));
      },
      /** Replace everything (used by the Entry sync after sign-in). */
      replaceAll(next: SavedState) {
        setActiveProjectId(next.activeProjectId || BUILTIN_PROJECTS[0].id);
        setProgressByProject(next.progressByProject);
        setCustomProjects(next.customProjects);
      },
    }),
    [updateProgress]
  );

  return {
    activeProjectId,
    progressByProject,
    customProjects,
    allProjects,
    rawById,
    getProject,
    getProgress,
    actions,
  };
}

export type CubelightStore = ReturnType<typeof useCubelight>;
