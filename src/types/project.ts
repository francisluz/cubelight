import type { VanillaCorrection } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { ManualStep } from '../data/manualSteps';
import type { AiMeta } from '../lib/describe';

export type ProjectDifficulty = 'Starter' | 'Intermediate' | 'Masterpiece';

export interface PhaseDef {
  id: number;
  title: string;
  stageRange: string;
}

export interface CameraPresetDef {
  key: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export interface ProjectBlueprintDef {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  mode: 'vertical-rose' | 'top-down';
  xRange: [number, number];
  zRange: [number, number];
  yRange: [number, number];
  defaultY: number;
  stepFilter?: number;
  linkedStepId: number;
  layerDescription?: (y: number) => string;
}

export interface RoseOverrides {
  inner: string;
  mid: string;
  outer: string;
  rim: string;
}

export interface ProjectVoxelOptions {
  roseOverrides?: RoseOverrides;
}

export interface BuildProject {
  id: string;
  projectNumber: string;
  title: string;
  shortTitle: string;
  tagline: string;
  difficulty: ProjectDifficulty;
  mcVersion: string;
  estimatedTime: string;
  dimensionsLabel: string;
  footprintCenter: [number, number]; // [centerX, centerZ]
  footprintRadius: number; // approximate horizontal radius for camera & shadows
  phases: PhaseDef[];
  steps: ManualStep[];
  cameraPresets: CameraPresetDef[];
  blueprints: ProjectBlueprintDef[];
  vanillaCorrections: VanillaCorrection[];
  supportsRoseCustomizer?: boolean;
  isCustom?: boolean;
  /** A build that comes with one of Cubelight's library packs (read-only, like the built-in builds). */
  libraryPackId?: string;
  heroPalette: string[]; // 5 block IDs for visual swatch strip in Library
  buildVoxels: (options?: ProjectVoxelOptions) => Voxel[];
}

export interface ProjectProgressState {
  currentStepId: number;
  completedSteps: number[];
  checkedSubSteps: string[];
  gatheredBlocks: string[];
  /** Layers ticked off on the Layer grid, as "stepId:y". */
  placedLayers?: string[];
  roseOverrides?: RoseOverrides;
  /** When the build was last opened (ms), for "Continue building". */
  lastOpenedAt?: number;
  /** Last change (ms), for merging copies from other devices. */
  updatedAt?: number;
}

/** What a build file says besides steps and blocks, kept so an export matches the import. */
export interface BuildMeta {
  author?: string;
  style?: string;
  survival?: boolean;
  editions?: ('java' | 'bedrock')[];
}

/** Where a manual under My manuals came from. */
export type ManualOrigin = 'import' | 'editor' | 'ai';

export interface SerializedCustomProject {
  id: string;
  origin?: ManualOrigin;
  /** Source file name for imports. */
  sourceFile?: string;
  /** Describe it: the idea, options and every version's plan and text. */
  ai?: AiMeta;
  /** From a Cubelight file: author, style, survival, editions. */
  meta?: BuildMeta;
  updatedAt?: number;
  title: string;
  tagline: string;
  difficulty: ProjectDifficulty;
  estimatedTime: string;
  phases?: PhaseDef[];
  steps: {
    id: number;
    phase: number;
    stageNumber: number;
    shortLabel: string;
    title: string;
    subtitle: string;
    kidJob: string;
    symmetryTip: string;
    instructions: { title: string; detail: string; coords: string }[];
  }[];
  voxels: Voxel[];
}

/** A pack: several builds placed together to make one Megabuild. */
export interface PackItem {
  /** Stable key for this spot in the pack. */
  key: string;
  projectId: string;
  at: [number, number, number];
  turn: 0 | 90 | 180 | 270;
}

export interface SavedPack {
  id: string;
  title: string;
  tagline: string;
  author?: string;
  items: PackItem[];
  sourceFile?: string;
  updatedAt?: number;
  /** One of Cubelight's library packs: read-only, and never saved or synced. */
  library?: boolean;
}
