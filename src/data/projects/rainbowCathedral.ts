import { VANILLA_CORRECTIONS } from '../blocks';
import { buildCathedralVoxels } from '../cathedralVoxels';
import { MANUAL_STEPS, REFERENCE_SHEETS } from '../manualSteps';
import type { BuildProject } from '../../types/project';

export const RAINBOW_CATHEDRAL_PROJECT: BuildProject = {
  id: 'rainbow-cathedral',
  projectNumber: '01',
  title: 'Rainbow & Candy Cathedral',
  shortTitle: 'Rainbow Cathedral',
  tagline:
    'A bright pastel Gothic cathedral with a 13×13 Rainbow Rose Window, Diamond & Emerald Gem Altar, twin turquoise bell towers, and hanging rainbow chandeliers.',
  difficulty: 'Masterpiece',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '3–4 hrs · Co-op friendly',
  dimensionsLabel: '35 × 54 × 57',
  footprintCenter: [0, 20],
  footprintRadius: 34,
  heroPalette: ['smooth_quartz', 'pink_terracotta', 'gold_block', 'oxidized_copper', 'diamond_block'],
  supportsRoseCustomizer: true,
  phases: [
    { id: 1, title: 'Phase 1 · Garden, Floor & Walls', stageRange: 'Stages 1–4' },
    { id: 2, title: 'Phase 2 · Altar, Rose Window & Spires', stageRange: 'Stages 5–8' },
  ],
  steps: MANUAL_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [0, 22, -32], target: [0, 18, 6] },
    { key: 'inside', label: 'Inside', pos: [0, 5.5, 8], target: [0, 19, 19] },
    { key: 'apse', label: 'Apse', pos: [26, 22, 62], target: [0, 12, 36] },
    { key: 'spire', label: 'Spire', pos: [30, 48, -4], target: [0, 36, 24] },
    { key: 'top', label: 'Top', pos: [0, 74, 18], target: [0, 4, 21] },
  ],
  blueprints: [
    {
      id: 'rose',
      label: '13×13 Rose Window',
      title: '13×13 Rainbow Rose Window (Front View)',
      subtitle: 'Read top (Y 24) to bottom (Y 12). Click any block as you place it in Minecraft.',
      mode: 'vertical-rose',
      xRange: [-6, 6],
      zRange: [1, 2],
      yRange: [12, 24],
      defaultY: 18,
      linkedStepId: 8,
    },
    {
      id: 'floorplan',
      label: 'Master Floor Plan',
      title: 'Cathedral Master Floor Plan',
      subtitle: 'Front entrance at top (Z = 0), Nave in middle, Transepts left/right, 5-sided Apse at bottom (Z = 42).',
      mode: 'top-down',
      xRange: [-12, 12],
      zRange: [0, 42],
      yRange: [1, 12],
      defaultY: 2,
      linkedStepId: 2,
      layerDescription: (y) =>
        y === 1
          ? 'Plinth Base Slab'
          : y === 2
          ? 'Rainbow Aisle & Checkerboard Floor'
          : y === 3
          ? 'Candy Pews & Wall Footprint'
          : `Upper Wall Slice (Y ${y})`,
    },
    {
      id: 'altar',
      label: 'Gem Altar Layers',
      title: 'Gem Altar & Pastel Canopy',
      subtitle: '9×9 footprint centered at X = 0, Z = 37. Slide through Y = 3 (Stage) to Y = 19 (Spire Tip).',
      mode: 'top-down',
      xRange: [-4, 4],
      zRange: [33, 41],
      yRange: [3, 19],
      defaultY: 3,
      stepFilter: 6,
      linkedStepId: 6,
      layerDescription: (y) =>
        y <= 5
          ? 'Layer 1: 3-Step Rainbow Stage'
          : y <= 8
          ? 'Layer 2: Gem Altar & Candles'
          : y <= 13
          ? 'Layer 3: 4 Canopy Pillars'
          : 'Layer 4: Pastel & Gold Dome',
    },
    {
      id: 'spire',
      label: 'Crossing Spire',
      title: 'Central Crossing Spire',
      subtitle: '9×9 drum tapering to the octagonal lantern tower & Golden 3D Star (X = 0, Z = 27).',
      mode: 'top-down',
      xRange: [-4, 4],
      zRange: [23, 31],
      yRange: [28, 57],
      defaultY: 36,
      stepFilter: 10,
      linkedStepId: 10,
      layerDescription: (y) =>
        y <= 33
          ? 'Tier 1: Square Drum'
          : y <= 42
          ? 'Tier 2: Octagonal Lantern Tower'
          : y <= 53
          ? 'Tier 3: Turquoise Needle'
          : 'Golden 3D Star Finial',
    },
    {
      id: 'chandelier',
      label: 'Chandelier',
      title: 'Rainbow & Gold Chandelier',
      subtitle: '5×5 diamond cascade repeated down the Nave at Z = 11, Z = 17, and Z = 27.',
      mode: 'top-down',
      xRange: [-2, 2],
      zRange: [9, 13],
      yRange: [15, 26],
      defaultY: 17,
      stepFilter: 11,
      linkedStepId: 11,
      layerDescription: (y) =>
        y === 26
          ? 'Ceiling Rainbow Anchor'
          : y >= 19
          ? 'Hanging Chain'
          : y === 17
          ? 'Glowstone Core & Rainbow Cascade'
          : 'Lanterns & Rainbow Fringe',
    },
  ],
  referenceSheets: REFERENCE_SHEETS,
  vanillaCorrections: VANILLA_CORRECTIONS,
  buildVoxels: (options) => buildCathedralVoxels(options?.roseOverrides),
};
