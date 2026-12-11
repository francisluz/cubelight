import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BUILTIN_PROJECTS, hydrateCustomProject } from '../data/projects';
import type {
  BuildProject,
  ManualOrigin,
  ProjectProgressState,
  PackItem,
  RoseOverrides,
  SavedPack,
  SerializedCustomProject,
} from '../types/project';
import { loadLocalState, saveLocalState, type SavedState } from './localStore';
import { fetchLibraryPack, libraryPackOf, type LoadedLibraryPack } from '../data/libraryPacks';

const LIBRARY = new Map(BUILTIN_PROJECTS.map((p) => [p.id, p]));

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
  const [packs, setPacks] = useState<SavedPack[]>(initial.packs);
  // Library packs, read from their files the first time they're needed (never saved: they come with the app).
  const [libraryLoaded, setLibraryLoaded] = useState<Record<string, LoadedLibraryPack>>({});
  const [libraryErrors, setLibraryErrors] = useState<Record<string, string>>({});
  const libraryLoading = useRef(new Set<string>());
  const loadLibraryPack = useCallback((id: string) => {
    const def = libraryPackOf(id);
    if (!def || libraryLoading.current.has(def.id)) return;
    libraryLoading.current.add(def.id);
    fetchLibraryPack(def, LIBRARY).then(
      (loaded) => setLibraryLoaded((prev) => ({ ...prev, [def.id]: loaded })),
      (e: unknown) => {
        libraryLoading.current.delete(def.id);
        setLibraryErrors((prev) => ({ ...prev, [def.id]: e instanceof Error ? e.message : 'Couldn’t load this pack.' }));
      }
    );
  }, []);
  // Builds started from a library pack come back after a reload, for "Continue building".
  useEffect(() => {
    for (const id of Object.keys(progressByProject)) if (libraryPackOf(id)) loadLibraryPack(id);
  }, [progressByProject, loadLibraryPack]);

  const firstSave = useRef(true);
  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    saveLocalState({ activeProjectId, progressByProject, customProjects, packs });
  }, [activeProjectId, progressByProject, customProjects, packs]);

  const allProjects = useMemo<BuildProject[]>(() => {
    const hydrated = customProjects.map((raw, idx) => hydrateCustomProject(raw, BUILTIN_PROJECTS.length + idx + 1));
    const fromLibrary = Object.values(libraryLoaded).flatMap(({ pack, builds }) =>
      builds.map((raw, idx) => ({ ...hydrateCustomProject(raw, idx + 1), isCustom: false, libraryPackId: pack.id }))
    );
    // Number steps 1..N in order (some built-in data shares a stage number between two steps).
    return [...BUILTIN_PROJECTS, ...hydrated, ...fromLibrary].map((p) => ({
      ...p,
      steps: p.steps.map((s, i) => (s.stageNumber === i + 1 ? s : { ...s, stageNumber: i + 1 })),
    }));
  }, [customProjects, libraryLoaded]);

  const rawById = useMemo(() => new Map(customProjects.map((p) => [p.id, p])), [customProjects]);

  const getProject = useCallback((id: string | undefined) => allProjects.find((p) => p.id === id), [allProjects]);
  const getPack = useCallback(
    (id: string | undefined) => packs.find((p) => p.id === id) ?? (id ? libraryLoaded[id]?.pack : undefined),
    [packs, libraryLoaded]
  );
  /** Whether an id names a library pack (or one of its builds) still loading, and the error if it failed. */
  const libraryStatus = useCallback(
    (id: string | undefined): 'none' | 'loading' | 'ready' | 'error' => {
      const def = libraryPackOf(id);
      if (!def) return 'none';
      if (libraryLoaded[def.id]) return 'ready';
      return libraryErrors[def.id] ? 'error' : 'loading';
    },
    [libraryLoaded, libraryErrors]
  );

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
        // Packs drop the build too.
        setPacks((prev) =>
          prev.some((pk) => pk.items.some((it) => it.projectId === id))
            ? prev.map((pk) => (pk.items.some((it) => it.projectId === id) ? { ...pk, items: pk.items.filter((it) => it.projectId !== id), updatedAt: Date.now() } : pk))
            : prev
        );
        setProgressByProject((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
        setActiveProjectId((cur) => (cur === id ? BUILTIN_PROJECTS[0].id : cur));
      },
      savePack(pack: SavedPack) {
        const stamped = { ...pack, updatedAt: Date.now() };
        setPacks((prev) => (prev.some((p) => p.id === pack.id) ? prev.map((p) => (p.id === pack.id ? stamped : p)) : [...prev, stamped]));
      },
      updatePack(id: string, change: (p: SavedPack) => SavedPack) {
        setPacks((prev) => prev.map((p) => (p.id === id ? { ...change(p), updatedAt: Date.now() } : p)));
      },
      updatePackItem(id: string, key: string, change: Partial<Omit<PackItem, 'key'>>) {
        setPacks((prev) =>
          prev.map((p) => (p.id === id ? { ...p, items: p.items.map((it) => (it.key === key ? { ...it, ...change } : it)), updatedAt: Date.now() } : p))
        );
      },
      deletePack(id: string) {
        setPacks((prev) => prev.filter((p) => p.id !== id));
      },
      /** Replace everything (used by the Entry sync after sign-in). */
      replaceAll(next: SavedState) {
        setActiveProjectId(next.activeProjectId || BUILTIN_PROJECTS[0].id);
        setProgressByProject(next.progressByProject);
        setCustomProjects(next.customProjects);
        setPacks(next.packs);
      },
    }),
    [updateProgress]
  );

  return {
    activeProjectId,
    progressByProject,
    customProjects,
    packs,
    allProjects,
    rawById,
    getProject,
    getPack,
    getProgress,
    loadLibraryPack,
    libraryStatus,
    libraryErrors,
    actions,
  };
}

export type CubelightStore = ReturnType<typeof useCubelight>;
