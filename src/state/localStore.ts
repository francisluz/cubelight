import type { ProjectProgressState, SavedPack, SerializedCustomProject } from '../types/project';

export interface SavedState {
  activeProjectId: string;
  progressByProject: Record<string, ProjectProgressState>;
  customProjects: SerializedCustomProject[];
  packs: SavedPack[];
}

const KEY = 'cubelight-state-v1';
// Older keys from before the rename, read once.
const LEGACY_KEYS = ['blockmanual-system-v2'];

export function loadLocalState(): SavedState {
  const empty: SavedState = { activeProjectId: '', progressByProject: {}, customProjects: [], packs: [] };
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ?? null;
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      activeProjectId: typeof parsed.activeProjectId === 'string' ? parsed.activeProjectId : '',
      progressByProject:
        parsed.progressByProject && typeof parsed.progressByProject === 'object' ? parsed.progressByProject : {},
      customProjects: Array.isArray(parsed.customProjects) ? parsed.customProjects : [],
      packs: Array.isArray(parsed.packs) ? parsed.packs : [],
    };
  } catch {
    return empty;
  }
}

export function saveLocalState(state: SavedState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or refused: the app keeps working for this visit.
  }
}
