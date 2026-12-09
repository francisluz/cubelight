import { RAINBOW_CATHEDRAL_PROJECT } from './rainbowCathedral';
import { CHERRY_TREEHOUSE_PROJECT } from './cherryTreehouse';
import { CORAL_LIGHTHOUSE_PROJECT } from './coralLighthouse';
import { JAPANESE_CONCRETE_DECK_PROJECT } from './japaneseConcreteDeck';
import { TOY_SHOP_PROJECT } from './toyShop';
import { CELESTIAL_OBSERVATORY_PROJECT } from './celestialObservatory';
import { MODERN_RESORT_CITY_PROJECT } from './modernResortCity';
import type { Voxel } from '../cathedralVoxels';
import { ensureBlocks } from '../../format/cubelight';
import type { ManualStep } from '../manualSteps';
import type {
  BuildProject,
  ProjectDifficulty,
  SerializedCustomProject,
} from '../../types/project';

export const BUILTIN_PROJECTS: BuildProject[] = [
  RAINBOW_CATHEDRAL_PROJECT,
  CHERRY_TREEHOUSE_PROJECT,
  CORAL_LIGHTHOUSE_PROJECT,
  JAPANESE_CONCRETE_DECK_PROJECT,
  TOY_SHOP_PROJECT,
  CELESTIAL_OBSERVATORY_PROJECT,
  MODERN_RESORT_CITY_PROJECT,
];

export type CustomTemplateId = 'courtyard-plot' | 'watchtower' | 'pastel-pavilion';

/**
 * Generates a starter custom BuildProject (3 steps, 100% Vanilla voxels) so users
 * can spin up new projects directly in the Building System or export/edit JSON blueprints.
 */
export function generateStarterTemplate(
  templateId: CustomTemplateId,
  title: string,
  tagline: string,
  difficulty: ProjectDifficulty
): SerializedCustomProject {
  const voxels: Voxel[] = [];
  const add = (x: number, y: number, z: number, blockId: string, stepId: number, label: string) => {
    voxels.push({ x, y, z, blockId, stepId, label });
  };

  if (templateId === 'watchtower') {
    for (let x = -7; x <= 7; x++) {
      for (let z = -7; z <= 7; z++) {
        add(x, 0, z, 'grass_block', 1, 'Meadow Ground');
      }
    }
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        add(x, 1, z, Math.abs(x) === 3 || Math.abs(z) === 3 ? 'stone_bricks' : 'oak_planks', 1, 'Tower Base');
      }
    }
    for (let y = 2; y <= 10; y++) {
      for (let x = -2; x <= 2; x++) {
        for (let z = -2; z <= 2; z++) {
          if (Math.abs(x) !== 2 && Math.abs(z) !== 2) continue;
          const isCorner = Math.abs(x) === 2 && Math.abs(z) === 2;
          const isWin = !isCorner && (y === 5 || y === 8) && (x === 0 || z === 0);
          const isDoor = z === -2 && x === 0 && y <= 3;
          if (isDoor) continue;
          add(x, y, z, isCorner ? 'oak_log' : isWin ? 'clear_glass' : 'stone_bricks', 2, 'Tower Wall');
        }
      }
    }
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        add(x, 11, z, 'spruce_planks', 3, 'Lookout Deck');
        if (Math.abs(x) === 3 || Math.abs(z) === 3) {
          if ((x + z) % 2 === 0) add(x, 12, z, 'stone_bricks', 3, 'Battlement');
        }
      }
    }
    for (const [lx, lz] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ]) {
      add(lx, 13, lz, 'lantern', 3, 'Watchtower Lantern');
    }
    return {
      id: `custom-${Date.now()}`,
      title,
      tagline: tagline || 'Custom Vanilla Stone & Timber Watchtower blueprint.',
      difficulty,
      estimatedTime: '30–45 min · Custom Build',
      steps: [
        {
          id: 1,
          phase: 1,
          stageNumber: 1,
          shortLabel: 'Foundation',
          title: 'Meadow & 7×7 Stone Foundation',
          subtitle: 'Clear the 15×15 plot and lay a Stone Brick base with Oak Plank flooring.',
          kidJob: 'Let your co-builder fill the center Oak Plank floor.',
          symmetryTip: 'Center the 7×7 base at X = 0, Z = 0.',
          instructions: [
            { title: 'Lay 7×7 Stone Brick border', detail: 'Outline the tower plinth and fill with Oak Planks.', coords: 'X -3..+3, Z -3..+3, Y 1' },
          ],
        },
        {
          id: 2,
          phase: 1,
          stageNumber: 2,
          shortLabel: 'Tower Shaft',
          title: '5×5 Timber-Framed Shaft & Windows',
          subtitle: 'Raise Oak Log corners and Stone Brick walls up to Y = 10.',
          kidJob: 'Place the clear Glass lookout windows at Y = 5 and Y = 8.',
          symmetryTip: 'Leave a 2-tall doorway open on the front face (Z = -2).',
          instructions: [
            { title: 'Raise walls to Y = 10', detail: 'Frame corners in Oak Logs with Stone Bricks between.', coords: 'X -2..+2, Z -2..+2, Y 2–10' },
          ],
        },
        {
          id: 3,
          phase: 2,
          stageNumber: 3,
          shortLabel: 'Battlements',
          title: 'Overhanging Lookout Deck & Lanterns',
          subtitle: 'Flare out a 7×7 Spruce Plank deck with crenellations and corner lanterns.',
          kidJob: 'Place the 4 glowing corner lanterns on top of the battlements!',
          symmetryTip: 'Alternate battlements every other block around the perimeter.',
          instructions: [
            { title: 'Build 7×7 deck & battlements', detail: 'Cap the tower with Spruce Planks, Stone Brick teeth, and 4 corner Lanterns.', coords: 'X -3..+3, Z -3..+3, Y 11–13' },
          ],
        },
      ],
      voxels,
    };
  }

  // Default: Pastel Garden Pavilion or Courtyard Plot
  const isPavilion = templateId === 'pastel-pavilion';
  for (let x = -7; x <= 7; x++) {
    for (let z = -7; z <= 7; z++) {
      add(x, 0, z, Math.abs(x) <= 1 && z < -3 ? 'stone_bricks' : 'grass_block', 1, 'Garden Ground');
    }
  }
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const edge = Math.abs(x) === 4 || Math.abs(z) === 4;
      add(x, 1, z, edge ? 'smooth_quartz' : (x + z) % 2 === 0 ? 'white_concrete' : 'pink_wool', 1, 'Pavilion Floor');
    }
  }
  for (const sx of [-3, 3]) {
    for (const sz of [-3, 3]) {
      for (let y = 2; y <= 6; y++) {
        add(sx, y, sz, y === 2 || y === 6 ? 'gold_block' : isPavilion ? 'pink_terracotta' : 'smooth_quartz', 2, 'Corner Pillar');
      }
    }
  }
  if (isPavilion) {
    for (let x = -4; x <= 4; x++) {
      for (let z = -4; z <= 4; z++) {
        if (Math.abs(x) === 4 || Math.abs(z) === 4) {
          add(x, 7, z, 'cherry_planks', 3, 'Pavilion Eaves');
        }
      }
    }
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        add(x, 8, z, (x + z) % 2 === 0 ? 'oxidized_copper' : 'prismarine_bricks', 3, 'Pavilion Dome');
      }
    }
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        add(x, 9, z, 'gold_block', 3, 'Pavilion Crown');
      }
    }
    add(0, 10, 0, 'end_rod', 3, 'Finial');
    add(0, 7, 0, 'chain', 3, 'Lantern Chain');
    add(0, 6, 0, 'lantern', 3, 'Center Lantern');
  } else {
    for (const [fx, fz] of [
      [-5, -5],
      [5, -5],
      [-5, 5],
      [5, 5],
    ]) {
      add(fx, 1, fz, 'flower_patch', 3, 'Garden Flowers');
    }
    add(0, 2, 0, 'diamond_block', 3, 'Center Marker');
  }

  return {
    id: `custom-${Date.now()}`,
    title,
    tagline: tagline || (isPavilion ? 'Custom Vanilla Pastel Garden Pavilion blueprint.' : 'Custom Vanilla Courtyard Starter Plot.'),
    difficulty,
    estimatedTime: '25–40 min · Custom Build',
    steps: [
      {
        id: 1,
        phase: 1,
        stageNumber: 1,
        shortLabel: 'Platform',
        title: 'Garden Lawn & 9×9 Quartz Platform',
        subtitle: 'Clear a bright 15×15 yard and lay the pastel checkerboard floor.',
        kidJob: 'Place the pink-and-white checkerboard tiles inside the Smooth Quartz border.',
        symmetryTip: 'Start from the exact center block (0, 1, 0) and count 4 blocks outward in each direction.',
        instructions: [
          { title: 'Lay 9×9 platform', detail: 'Outline in Smooth Quartz and checker inside with White Concrete & Pink Wool.', coords: 'X -4..+4, Z -4..+4, Y 1' },
        ],
      },
      {
        id: 2,
        phase: 1,
        stageNumber: 2,
        shortLabel: 'Pillars',
        title: '4 Corner Pillars & Gold Capitals',
        subtitle: 'Stand 4 symmetrical corner pillars banded with Gold Blocks.',
        kidJob: 'Place the shiny Gold Blocks at the bottom and top of every pillar.',
        symmetryTip: 'Mirror all four corners at X = ±3, Z = ±3.',
        instructions: [
          { title: 'Stack 4 corner pillars', detail: 'Gold base (Y 2), 3 Pink Terracotta/Quartz shaft blocks, Gold capital (Y 6).', coords: 'X ±3, Z ±3, Y 2–6' },
        ],
      },
      {
        id: 3,
        phase: 2,
        stageNumber: 3,
        shortLabel: isPavilion ? 'Copper Roof' : 'Garden Trim',
        title: isPavilion ? 'Cherry Eaves, Turquoise Roof & Lantern' : 'Center Marker & Flower Beds',
        subtitle: isPavilion
          ? 'Cap the pavilion with Cherry overhangs, an Oxidized Copper dome, and a hanging center lantern.'
          : 'Add your custom center monument and surround the plot with wildflowers.',
        kidJob: isPavilion ? 'Hang the glowing Lantern in the middle!' : 'Decorate the corners with Pink Petals and flowers!',
        symmetryTip: 'Export this project as JSON anytime to expand or edit your voxel coordinates.',
        instructions: [
          {
            title: isPavilion ? 'Cap the stepped roof' : 'Place final accents',
            detail: isPavilion
              ? 'Rim at Y = 7 with Cherry Planks, fill Y = 8 with Oxidized Copper, and top with Gold + End Rod.'
              : 'Add corner flower patches and centerpiece blocks.',
            coords: 'X -4..+4, Z -4..+4',
          },
        ],
      },
    ],
    voxels,
  };
}

/**
 * Hydrates a SerializedCustomProject (from template creation or JSON import) into a full BuildProject
 * compatible with the 3D Voxel Viewer, Fullscreen Phases Overlay, 2D Blueprints, and Materials Calculator.
 */
export function hydrateCustomProject(raw: SerializedCustomProject, indexNumber: number): BuildProject {
  ensureBlocks(raw.voxels);
  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 4;
  let minZ = 0;
  let maxZ = 0;
  const paletteSet = new Set<string>();

  for (const v of raw.voxels) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
    if (v.blockId !== 'grass_block') paletteSet.add(v.blockId);
  }

  const cx = Math.round((minX + maxX) / 2);
  const cz = Math.round((minZ + maxZ) / 2);
  const spanX = maxX - minX + 1;
  const spanY = maxY - minY + 1;
  const spanZ = maxZ - minZ + 1;
  const rad = Math.max(10, Math.ceil(Math.max(spanX, spanZ) * 0.85));

  const steps: ManualStep[] = raw.steps.map((s) => {
    const stepVox = raw.voxels.filter((v) => v.stepId === s.id);
    let sMinY = 0;
    let sMaxY = maxY;
    if (stepVox.length > 0) {
      sMinY = Math.min(...stepVox.map((v) => v.y));
      sMaxY = Math.max(...stepVox.map((v) => v.y));
    }
    return {
      ...s,
      dimensions: `${spanX} × ${spanZ} blocks · Y ${sMinY}–${sMaxY}`,
      yRange: [sMinY, sMaxY],
      cameraPos: [cx - rad, Math.max(10, sMaxY + 6), cz - rad],
      cameraTarget: [cx, Math.max(2, Math.round((sMinY + sMaxY) / 2)), cz],
      blueprintId: 'floorplan',
    };
  });

  const phaseIds = Array.from(new Set(steps.map((s) => s.phase))).sort((a, b) => a - b);
  const phases =
    raw.phases && raw.phases.length > 0
      ? raw.phases
      : phaseIds.map((pid) => ({
          id: pid,
          title: pid === 1 ? 'Phase 1 · Foundation & Structure' : `Phase ${pid} · Roof & Finishing`,
          stageRange: `Phase ${pid}`,
        }));

  const heroPalette = Array.from(paletteSet).slice(0, 5);
  while (heroPalette.length < 5) heroPalette.push('smooth_quartz');

  return {
    id: raw.id,
    projectNumber: String(indexNumber).padStart(2, '0'),
    title: raw.title,
    shortTitle: raw.title.length > 20 ? `${raw.title.slice(0, 19)}…` : raw.title,
    tagline: raw.tagline,
    difficulty: raw.difficulty,
    mcVersion: 'Vanilla 1.20+',
    estimatedTime: raw.estimatedTime,
    dimensionsLabel: `${spanX} × ${spanZ} × ${spanY}`,
    footprintCenter: [cx, cz],
    footprintRadius: rad,
    heroPalette,
    isCustom: true,
    phases,
    steps,
    cameraPresets: [
      { key: 'front', label: 'Front', pos: [cx, Math.max(10, maxY + 4), cz - rad * 1.4], target: [cx, Math.round(maxY / 2), cz] },
      { key: 'inside', label: 'Inside', pos: [cx, Math.max(3, minY + 3), cz - Math.max(3, Math.floor(spanZ / 3))], target: [cx, Math.max(5, maxY - 2), cz + 2] },
      { key: 'back', label: 'Back', pos: [cx + rad, Math.max(10, maxY + 4), cz + rad * 1.3], target: [cx, Math.round(maxY / 2), cz] },
      { key: 'top', label: 'Top', pos: [cx, Math.max(24, maxY + rad * 1.5), cz], target: [cx, 2, cz] },
    ],
    blueprints: [
      {
        id: 'floorplan',
        label: 'Layer-by-Layer Plan',
        title: `${raw.title} — Top-Down Blueprint`,
        subtitle: 'Slide through every Y height layer and click off blocks as you build.',
        mode: 'top-down',
        xRange: [minX, maxX],
        zRange: [minZ, maxZ],
        yRange: [minY, maxY],
        defaultY: Math.min(1, maxY),
        linkedStepId: 1,
        layerDescription: (y) => `Layer Y = ${y}`,
      },
    ],
      vanillaCorrections: [],
    buildVoxels: () => raw.voxels,
  };
}

export function exportProjectToJson(project: BuildProject, voxels: Voxel[]): SerializedCustomProject {
  return {
    id: project.id,
    title: project.title,
    tagline: project.tagline,
    difficulty: project.difficulty,
    estimatedTime: project.estimatedTime,
    steps: project.steps.map((s) => ({
      id: s.id,
      phase: s.phase,
      stageNumber: s.stageNumber,
      shortLabel: s.shortLabel,
      title: s.title,
      subtitle: s.subtitle,
      kidJob: s.kidJob,
      symmetryTip: s.symmetryTip,
      instructions: s.instructions,
    })),
    voxels,
  };
}
