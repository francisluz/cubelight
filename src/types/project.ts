import type { VanillaCorrection } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { ManualStep, ReferenceSheet } from '../data/manualSteps';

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
  referenceSheets: ReferenceSheet[];
  referencePdf?: {
    title: string;
    subtitle: string;
    url: string;
    caption: string;
  };
  vanillaCorrections: VanillaCorrection[];
  supportsRoseCustomizer?: boolean;
  isCustom?: boolean;
  heroPalette: string[]; // 5 block IDs for visual swatch strip in Library
  buildVoxels: (options?: ProjectVoxelOptions) => Voxel[];
}

export interface ProjectProgressState {
  currentStepId: number;
  completedSteps: number[];
  checkedSubSteps: string[];
  gatheredBlocks: string[];
  roseOverrides?: RoseOverrides;
}

export interface SerializedCustomProject {
  id: string;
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
