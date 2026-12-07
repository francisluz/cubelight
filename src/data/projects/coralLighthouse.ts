import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

function buildCoralLighthouseVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    map.set(`${x},${y},${z}`, { x, y, z, blockId, stepId, label });
  };

  // =========================================================================
  // STEP 1: Coral Bay Water, Sandy Cove & Coastal Rocky Island (Y = 0..3)
  // =========================================================================
  for (let x = -13; x <= 13; x++) {
    for (let z = -13; z <= 13; z++) {
      const dist = Math.hypot(x - 0.5, z - 0.5);
      if (dist <= 8.5) {
        set(x, 0, z, 'cobblestone', 1, 'Island Bedrock');
        set(x, 1, z, dist > 7.2 ? 'sand_block' : 'grass_block', 1, dist > 7.2 ? 'Sandy Cove' : 'Coastal Grass');
      } else {
        set(x, 0, z, 'water_block', 1, 'Coral Bay Water');
      }
    }
  }
  // Elevated rocky headland beneath the lighthouse & cottage (Y = 2)
  for (let x = -6; x <= 7; x++) {
    for (let z = -5; z <= 6; z++) {
      if (Math.hypot(x - 0.5, z - 0.5) <= 6.8) {
        set(x, 2, z, Math.hypot(x - 0.5, z - 0.5) > 5.8 ? 'cobblestone' : 'stone_bricks', 1, 'Headland Foundation');
      }
    }
  }

  // =========================================================================
  // STEP 2: Keeper's Cottage Walls & Timber Framing (X = 2..7, Z = -3..3, Y = 3..7)
  // =========================================================================
  for (let y = 3; y <= 7; y++) {
    for (let x = 2; x <= 7; x++) {
      for (let z = -3; z <= 3; z++) {
        const onPerimeter = x === 2 || x === 7 || z === -3 || z === 3;
        if (!onPerimeter) {
          if (y === 3) {
            set(x, 2, z, 'oak_planks', 2, 'Cottage Floor');
          }
          continue;
        }
        const isCorner = (x === 2 || x === 7) && (z === -3 || z === 3);
        const isDoor = z === -3 && x === 5 && y <= 5;
        const isWin =
          !isCorner &&
          !isDoor &&
          y >= 4 &&
          y <= 5 &&
          ((x === 7 && Math.abs(z) <= 1) || (z === 3 && x >= 4 && x <= 5));
        if (isDoor) {
          set(x, y, z, y === 5 ? 'clear_glass' : 'birch_planks', 2, 'Cottage Door');
        } else if (isCorner) {
          set(x, y, z, 'spruce_planks', 2, 'Cottage Timber Post');
        } else if (isWin) {
          set(x, y, z, 'clear_glass', 2, 'Cottage Window');
        } else {
          set(x, y, z, y === 3 ? 'stone_bricks' : 'white_concrete', 2, 'Cottage Wall');
        }
      }
    }
  }

  // =========================================================================
  // STEP 3: Watertight Cottage Aqua Roof & Stone Chimney (Y = 7..11)
  // =========================================================================
  for (let x = 2; x <= 8; x++) {
    for (let step = 0; step <= 3; step++) {
      const y = 7 + step;
      const zF = -4 + step;
      const zB = 4 - step;
      const mat = x === 8 ? 'spruce_planks' : step % 2 === 0 ? 'oxidized_copper' : 'prismarine_bricks';
      set(x, y, zF, mat, 3, 'Cottage Copper Roof');
      set(x, y, zB, mat, 3, 'Cottage Copper Roof');
      if (step > 0 && x <= 7) {
        set(x, y - 1, zF, 'oak_planks', 3, 'Cottage Ceiling');
        set(x, y - 1, zB, 'oak_planks', 3, 'Cottage Ceiling');
      }
    }
    set(x, 10, 0, 'oxidized_copper', 3, 'Cottage Roof Ridge');
  }
  // Seal East gable triangle at X = 7
  for (let z = -2; z <= 2; z++) set(7, 8, z, z === 0 ? 'yellow_glass' : 'white_concrete', 3, 'Cottage Gable');
  for (let z = -1; z <= 1; z++) set(7, 9, z, 'white_concrete', 3, 'Cottage Gable');
  // Cozy Stone Brick Chimney
  for (let y = 3; y <= 12; y++) {
    set(6, y, 2, 'stone_bricks', 3, 'Cottage Chimney');
  }

  // =========================================================================
  // STEP 4: Lighthouse Base & Lower Red-and-White Striped Shaft (Centered X=-2, Z=0, Y=3..13)
  // =========================================================================
  const lx = -2;
  const lz = 0;
  const buildCylinderLayer = (
    y: number,
    rad: number,
    blockId: string,
    stepId: number,
    label: string,
    solidFloor = false
  ) => {
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dz = -rad; dz <= rad; dz++) {
        const d = Math.hypot(dx, dz);
        if (d > rad + 0.35) continue;
        const onWall = d >= rad - 0.85;
        if (onWall || solidFloor) {
          set(lx + dx, y, lz + dz, onWall ? blockId : 'smooth_quartz', stepId, label);
        }
      }
    }
  };

  // Stone Brick Octagonal Plinth Base (Y = 3..5)
  for (let y = 3; y <= 5; y++) {
    buildCylinderLayer(y, 4, y === 5 ? 'smooth_quartz' : 'stone_bricks', 4, 'Lighthouse Base', y === 3);
  }
  // Carve entry archway at front of lighthouse (X = -2, Z = -4, Y = 3..4)
  set(lx, 3, lz - 4, 'birch_planks', 4, 'Lighthouse Door');
  set(lx, 4, lz - 4, 'birch_planks', 4, 'Lighthouse Door');

  // Lower Striped Shaft (Radius 3, Y = 6..13) — alternating 3-block bands of White & Red Concrete
  for (let y = 6; y <= 13; y++) {
    const bandColor = Math.floor((y - 6) / 3) % 2 === 0 ? 'white_concrete' : 'red_concrete';
    buildCylinderLayer(y, 3, bandColor, 4, 'Lower Striped Tower');
    // Porthole window at Y = 9
    if (y === 9) {
      set(lx, y, lz - 3, 'clear_glass', 4, 'Tower Porthole');
      set(lx - 3, y, lz, 'clear_glass', 4, 'Tower Porthole');
    }
  }

  // =========================================================================
  // STEP 5: Upper Striped Tower & Interior Spiral Staircase (Y = 14..23)
  // =========================================================================
  for (let y = 14; y <= 22; y++) {
    const bandColor = Math.floor((y - 6) / 3) % 2 === 0 ? 'white_concrete' : 'red_concrete';
    buildCylinderLayer(y, 3, bandColor, 5, 'Upper Striped Tower');
    if (y === 16 || y === 20) {
      set(lx, y, lz - 3, 'clear_glass', 5, 'Upper Porthole');
      set(lx, y, lz + 3, 'clear_glass', 5, 'Upper Porthole');
    }
  }
  // Central spiral stair core from Y = 3 to Y = 22
  const spiralOffsets: [number, number][] = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  for (let y = 3; y <= 22; y++) {
    set(lx, y, lz, 'oak_log', 5, 'Spiral Stair Pillar');
    const [sx, sz] = spiralOffsets[y % spiralOffsets.length];
    set(lx + sx, y, lz + sz, 'oak_planks', 5, 'Spiral Stair Tread');
  }

  // =========================================================================
  // STEP 6: Observation Gallery Balcony & Clear-Glass Lantern Room (Y = 23..28)
  // =========================================================================
  // Cantilevered Stone Brick & Smooth Quartz gallery deck (Radius 4 at Y = 23)
  buildCylinderLayer(23, 4, 'smooth_quartz', 6, 'Gallery Balcony Deck', true);
  // Gallery safety railing (Y = 24, radius 4)
  for (let dx = -4; dx <= 4; dx++) {
    for (let dz = -4; dz <= 4; dz++) {
      const d = Math.hypot(dx, dz);
      if (d <= 4.35 && d >= 3.55) {
        const isPost = Math.abs(dx) === 4 || Math.abs(dz) === 4;
        set(lx + dx, 24, lz + dz, isPost ? 'red_concrete' : 'diorite_wall', 6, 'Gallery Railing');
      }
    }
  }
  // Clear-glass circular Lantern Room walls (Radius 2, Y = 24..27)
  for (let y = 24; y <= 27; y++) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
          set(lx + dx, y, lz + dz, 'gold_block', 6, 'Lantern Room Mullion');
        } else if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
          set(lx + dx, y, lz + dz, y === 24 ? 'red_concrete' : 'clear_glass', 6, 'Beacon Glass');
        }
      }
    }
  }

  // =========================================================================
  // STEP 7: Glowing Beacon Core & Oxidized Copper Dome Cap (Y = 25..34)
  // =========================================================================
  // Glowing Beacon Core inside Lantern Room (Y = 25..27)
  set(lx, 25, lz, 'gold_block', 7, 'Beacon Pedestal');
  set(lx, 26, lz, 'glowstone', 7, 'Lighthouse Glowstone Beacon');
  set(lx + 1, 26, lz, 'glowstone', 7, 'Lighthouse Glowstone Beacon');
  set(lx - 1, 26, lz, 'glowstone', 7, 'Lighthouse Glowstone Beacon');
  set(lx, 26, lz + 1, 'glowstone', 7, 'Lighthouse Glowstone Beacon');
  set(lx, 26, lz - 1, 'glowstone', 7, 'Lighthouse Glowstone Beacon');
  set(lx, 27, lz, 'gold_block', 7, 'Beacon Crown');

  // Watertight Oxidized Copper Dome Roof (Y = 28..34)
  buildCylinderLayer(28, 3, 'oxidized_copper', 7, 'Copper Dome Eaves', true);
  buildCylinderLayer(29, 2, 'prismarine_bricks', 7, 'Copper Dome Mid', true);
  buildCylinderLayer(30, 1, 'oxidized_copper', 7, 'Copper Dome Top', true);
  set(lx, 31, lz, 'gold_block', 7, 'Dome Finial Ball');
  set(lx, 32, lz, 'end_rod', 7, 'Lightning Rod Finial');
  set(lx, 33, lz, 'end_rod', 7, 'Lightning Rod Tip');

  // =========================================================================
  // STEP 8: Wooden Boat Pier, Coastal Lanterns & Island Flowers (Y = 1..4)
  // =========================================================================
  // Timber boat pier extending out into Coral Bay (X = -1..+1, Z = -12..-7)
  for (let z = -12; z <= -7; z++) {
    for (let x = -1; x <= 1; x++) {
      set(x, 1, z, Math.abs(x) === 1 ? 'spruce_planks' : 'oak_planks', 8, 'Wooden Boat Pier');
    }
    if (z === -12 || z === -9) {
      set(-2, 1, z, 'oak_log', 8, 'Pier Piling');
      set(2, 1, z, 'oak_log', 8, 'Pier Piling');
      set(-2, 2, z, 'oak_log', 8, 'Pier Bollard');
      set(2, 2, z, 'oak_log', 8, 'Pier Bollard');
      if (z === -12) {
        set(-2, 3, z, 'lantern', 8, 'Harbor Lantern');
        set(2, 3, z, 'lantern', 8, 'Harbor Lantern');
      }
    }
  }
  // Stone brick steps from pier to headland
  set(0, 1, -6, 'stone_bricks', 8, 'Harbor Steps');
  set(0, 2, -5, 'stone_bricks', 8, 'Harbor Steps');
  // Gallery & cottage warm lanterns + island flowers
  for (const [hx, hy, hz] of [
    [lx - 4, 25, lz],
    [lx + 4, 25, lz],
    [lx, 25, lz - 4],
    [lx, 25, lz + 4],
    [4, 4, -4],
    [6, 4, -4],
  ]) {
    set(hx, hy, hz, 'lantern', 8, 'Coastal Lantern');
  }
  for (const [fx, fz] of [
    [-6, 4],
    [-4, 6],
    [2, 6],
    [6, 5],
    [-6, -3],
    [7, -4],
  ]) {
    set(fx, 2, fz, 'flower_patch', 8, 'Coastal Wildflowers');
  }

  return Array.from(map.values());
}

const LIGHTHOUSE_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Rocky Cove',
    title: 'Coral Bay Island & Stone Headland',
    subtitle: 'Shape a sunny coastal island ringed in sand and raise a 2-block stone headland above the waves.',
    dimensions: '27 × 27 blocks · Y 0–2',
    yRange: [0, 2],
    cameraPos: [-22, 18, -22],
    cameraTarget: [0, 2, 0],
    instructions: [
      {
        title: 'Shape a circular coastal island (radius 8)',
        detail: 'Raise a grassy rocky island out of the water with a sandy beach rim around the shoreline.',
        coords: 'Radius 8 around (0, 0), Y 0–1',
      },
      {
        title: 'Build the Stone Brick & Cobblestone headland',
        detail: 'Step up a sturdy stone terrace at Y = 2 to anchor both the Lighthouse and the Keeper’s Cottage.',
        coords: 'X -6..+7, Z -5..+6, Y 2',
      },
    ],
    kidJob: 'Let your 6-year-old place the sandy cove beaches around the edge of the island so boats have a place to land!',
    symmetryTip: 'Lay a flat Stone Brick platform at Y = 2 so the circular tower base sits completely level.',
    blueprintId: 'island',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Cottage Walls',
    title: 'Keeper’s Cottage Walls & Timber Framing',
    subtitle: 'Build the cozy white-plaster seaside cottage tucked right beside the lighthouse base.',
    dimensions: '6 × 7 blocks · Y 2–7',
    yRange: [2, 7],
    cameraPos: [16, 12, -14],
    cameraTarget: [4, 5, 0],
    instructions: [
      {
        title: 'Lay Oak Plank flooring & Stone Brick trim',
        detail: 'Frame a 6×7 cottage footprint at X = 2..7, Z = -3..3 with warm Oak Plank flooring and a Stone Brick base course.',
        coords: 'X 2..7, Z -3..3, Y 2–3',
      },
      {
        title: 'Raise White Concrete walls, Spruce corners & windows',
        detail: 'Stand Spruce corner timbers up to Y = 7, build crisp White Concrete walls, fit clear Glass windows, and install the front Birch door.',
        coords: 'X 2..7, Z -3..3, Y 3–7',
      },
    ],
    kidJob: 'Have them glaze the clear sea-view windows and decorate the Oak Plank interior with a bed, crafting table, and chests.',
    symmetryTip: 'Keep the cottage roof height below Y = 11 so it nestles cleanly against the lighthouse’s red-and-white stripes.',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Cottage Roof',
    title: 'Oxidized Copper Cottage Roof & Chimney',
    subtitle: 'Top the keeper’s cottage with a watertight sea-green copper A-frame roof and tall Stone Brick chimney.',
    dimensions: '7 × 9 blocks · Y 7–12',
    yRange: [7, 12],
    cameraPos: [18, 15, -14],
    cameraTarget: [4, 8, 0],
    instructions: [
      {
        title: 'Pitch the Oxidized Copper & Prismarine roof',
        detail: 'Step inward from Z = -4 and Z = +4 up to the ridge at Z = 0, Y = 10, backing each step with Oak Planks inside.',
        coords: 'X 2..8, Z -4..+4, Y 7–10',
      },
      {
        title: 'Close the East gable & build the Stone Brick chimney',
        detail: 'Fill the gable triangle at X = 7 with a sunny Yellow Glass attic window, then run a Stone Brick chimney up to Y = 12 (hide a Campfire inside for real smoke!).',
        coords: 'Chimney X 6, Z 2, Y 3–12',
      },
    ],
    kidJob: 'Drop a Campfire at the top of the Stone Brick chimney so cozy smoke drifts over Coral Bay!',
    symmetryTip: 'Wax the Oxidized Copper blocks with Honeycomb in Survival so the roof keeps its exact turquoise tone.',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Tower Base',
    title: 'Lighthouse Stone Plinth & Lower Stripes',
    subtitle: 'Raise the sturdy radius-4 stone plinth and start the iconic 3-block red-and-white cylindrical stripes.',
    dimensions: '9 × 9 circle · Y 3–13',
    yRange: [3, 13],
    cameraPos: [-18, 15, -18],
    cameraTarget: [-2, 9, 0],
    instructions: [
      {
        title: 'Build the circular Stone Brick plinth (Y 3–5)',
        detail: 'Centered at X = -2, Z = 0, stack a radius-4 stone circle capped with Smooth Quartz at Y = 5 and a front doorway at Z = -4.',
        coords: 'Center (-2, 0), Radius 4, Y 3–5',
      },
      {
        title: 'Alternate 3-block White & Red Concrete bands',
        detail: 'Step inward to radius 3 from Y = 6 to Y = 13: 3 rows White (Y 6–8), 3 rows Red (Y 9–11), 2 rows White (Y 12–13), punching clear Glass portholes at Y = 9.',
        coords: 'Center (-2, 0), Radius 3, Y 6–13',
      },
    ],
    kidJob: 'Let your 6-year-old count 1-2-3 rows of White, then 1-2-3 rows of Red like a giant candy cane tower!',
    symmetryTip: 'Check the Tower Circle blueprint in the 2D Blueprints tab to nail the exact rounded Minecraft circle on your first try.',
    blueprintId: 'tower',
  },
  {
    id: 5,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Spiral Shaft',
    title: 'Upper Striped Tower & Interior Spiral Stairs',
    subtitle: 'Continue the bold red-and-white bands up to Y = 22 and wind an Oak spiral staircase around the center pillar.',
    dimensions: '7 × 7 circle · Y 3–22',
    yRange: [3, 22],
    cameraPos: [-20, 22, -20],
    cameraTarget: [-2, 16, 0],
    instructions: [
      {
        title: 'Extend the striped cylinder to Y = 22',
        detail: 'Keep alternating 3-block bands of White and Red Concrete up to Y = 22, adding opposing clear Glass portholes at Y = 16 and Y = 20.',
        coords: 'Center (-2, 0), Radius 3, Y 14–22',
      },
      {
        title: 'Spiral Oak Stairs around the center Oak Log column',
        detail: 'Run a vertical 1×1 Oak Log spine straight up the center (X = -2, Z = 0) and wrap Oak Planks/Stairs clockwise 1 block higher every step.',
        coords: 'Center (-2, 0), Y 3–22',
      },
    ],
    kidJob: 'Climb the spiral staircase together as you build it—it doubles as built-in scaffolding all the way to the top!',
    symmetryTip: 'Place a Torch or Lantern every 6 spiral steps so the tower stairwell stays bright.',
    blueprintId: 'tower',
  },
  {
    id: 6,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Lantern Room',
    title: 'Observation Gallery & Clear-Glass Lantern Room',
    subtitle: 'Flare out a panoramic Smooth Quartz viewing balcony with safety rails and glaze the 360° glass beacon room.',
    dimensions: '9 × 9 gallery · Y 23–27',
    yRange: [23, 27],
    cameraPos: [-14, 28, -14],
    cameraTarget: [-2, 25, 0],
    instructions: [
      {
        title: 'Cantilever the radius-4 viewing gallery at Y = 23',
        detail: 'Build a solid Smooth Quartz floor flaring 1 block wider than the shaft (leaving a 1-block trapdoor hatch for the spiral stairs) and ring it with Diorite Wall rails & Red corner posts.',
        coords: 'Center (-2, 0), Radius 4, Y 23–24',
      },
      {
        title: 'Frame the 5×5 Glass Lantern Room',
        detail: 'Raise 4 Gold Block corner mullions (Y = 24–27) with a Red Concrete base ledge and 3-tall clear Glass panes all the way around.',
        coords: 'X -4..0, Z -2..+2, Y 24–27',
      },
    ],
    kidJob: 'Walk all the way around the observation balcony to enjoy the 360° Minecraft ocean view!',
    symmetryTip: 'Put Gold Blocks strictly at the 4 diagonal corners so every cardinal direction has wide unobstructed glass.',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Beacon Dome',
    title: 'Glowstone Beacon Core & Oxidized Copper Dome',
    subtitle: 'Ignite the brilliant 5-block Glowstone beacon lamp and cap the lighthouse with a turquoise copper dome & finial.',
    dimensions: '7 × 7 dome · Y 25–33',
    yRange: [25, 33],
    cameraPos: [-14, 34, -14],
    cameraTarget: [-2, 29, 0],
    instructions: [
      {
        title: 'Install the Gold & Glowstone Beacon Core',
        detail: 'Stack Gold Pedestal (Y = 25), a glowing 3×3 plus-sign of Glowstone (Y = 26), and a Gold Crown (Y = 27) right inside the glass room.',
        coords: 'Center (-2, 26, 0)',
      },
      {
        title: 'Build the watertight Copper Dome & Lightning Finial',
        detail: 'Step inward with solid layers: radius-3 Oxidized Copper eaves (Y = 28) → radius-2 Prismarine Bricks (Y = 29) → radius-1 Oxidized Copper (Y = 30) → Gold Ball + 2 End Rods (Y = 31–33).',
        coords: 'Center (-2, 0), Y 28–33',
      },
    ],
    kidJob: 'Wait for sunset and let your 6-year-old place the Glowstone blocks inside the lantern room to turn the lighthouse on!',
    symmetryTip: 'End Rods on top glow softly at night—or swap for a real Copper Lightning Rod in Survival.',
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Pier & Lights',
    title: 'Wooden Boat Pier, Harbor Lanterns & Wildflowers',
    subtitle: 'Extend a timber dock out into Coral Bay for boats, hang warm coastal lanterns, and brighten the headland with flowers.',
    dimensions: '27 × 27 island · Y 1–25',
    yRange: [0, 25],
    cameraPos: [-22, 16, -24],
    cameraTarget: [0, 10, -2],
    instructions: [
      {
        title: 'Build the wooden boat pier into the bay',
        detail: 'Run a 3-wide Oak & Spruce Plank dock out from Z = -7 to Z = -12 framed by Oak Log pilings and harbor Lantern bollards.',
        coords: 'X -2..+2, Z -12..-7, Y 1–3',
      },
      {
        title: 'Add gallery lanterns & coastal wildflowers',
        detail: 'Place Lanterns on the 4 compass points of the gallery railing, beside the cottage door, and scatter wildflowers across the headland grass.',
        coords: 'Gallery, doorway & island grass',
      },
    ],
    kidJob: 'Place a colorful Boat beside the wooden pier and decorate the sunny cliffside with poppies, dandelions, and blue orchids!',
    symmetryTip: 'Match the pier center (X = 0) with the Stone Brick steps climbing straight up to the headland.',
  },
];

export const CORAL_LIGHTHOUSE_PROJECT: BuildProject = {
  id: 'coral-lighthouse',
  projectNumber: '03',
  title: 'Coral Bay Lighthouse & Cottage',
  shortTitle: 'Coral Lighthouse',
  tagline:
    'A classic red-and-white striped coastal lighthouse with an interior spiral staircase, 360° glass beacon room, Oxidized Copper dome, keeper’s cottage, and boat pier.',
  difficulty: 'Intermediate',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '1.5–2 hrs · Coastal landmark',
  dimensionsLabel: '27 × 27 × 33',
  footprintCenter: [0, 0],
  footprintRadius: 20,
  heroPalette: ['red_concrete', 'white_concrete', 'oxidized_copper', 'glowstone', 'stone_bricks'],
  phases: [
    { id: 1, title: 'Phase 1 · Island, Cottage & Base', stageRange: 'Steps 1–4' },
    { id: 2, title: 'Phase 2 · Tower, Beacon & Pier', stageRange: 'Steps 5–8' },
  ],
  steps: LIGHTHOUSE_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Harbor', pos: [-22, 18, -24], target: [0, 12, -1] },
    { key: 'inside', label: 'Beacon', pos: [-9, 25, -8], target: [-2, 26, 0] },
    { key: 'cottage', label: 'Cottage', pos: [18, 13, -15], target: [4, 6, 0] },
    { key: 'top', label: 'Top', pos: [0, 48, -4], target: [0, 10, 0] },
  ],
  blueprints: [
    {
      id: 'island',
      label: 'Island & Cottage Plan',
      title: 'Coral Bay Island, Cottage & Pier Plan',
      subtitle: 'Slice from Y = 0 (Water & Cove) through Y = 4 (Cottage & Base) to Y = 23 (Gallery).',
      mode: 'top-down',
      xRange: [-11, 11],
      zRange: [-12, 10],
      yRange: [0, 28],
      defaultY: 3,
      linkedStepId: 2,
      layerDescription: (y) =>
        y <= 1
          ? 'Bay Water, Cove & Wooden Pier'
          : y === 2
          ? 'Stone Headland & Cottage Floor'
          : y <= 7
          ? 'Cottage Walls & Tower Plinth'
          : y <= 22
          ? 'Striped Tower & Spiral Stairs'
          : 'Gallery Balcony & Lantern Room',
    },
    {
      id: 'tower',
      label: 'Tower Circle & Stairs',
      title: 'Circular Lighthouse Shaft & Spiral Stairs',
      subtitle: '9×9 grid centered on the tower (-2, 0). Use this exact rounded circle for every striped band.',
      mode: 'top-down',
      xRange: [-6, 2],
      zRange: [-4, 4],
      yRange: [3, 32],
      defaultY: 9,
      linkedStepId: 4,
      layerDescription: (y) =>
        y <= 5
          ? 'Radius-4 Stone Brick Base'
          : y <= 22
          ? 'Radius-3 Striped Shaft & Spiral Step'
          : y === 23
          ? 'Radius-4 Observation Gallery'
          : y <= 27
          ? 'Clear-Glass Beacon Room'
          : 'Oxidized Copper Dome',
    },
  ],
  referenceSheets: [],
  vanillaCorrections: [
    {
      draftText: 'Working Rotating Beacon',
      issue: 'Vanilla survival rotating redstone lamps need extra width inside a compact tower.',
      vanillaFix: '5-block Glowstone Plus-Core (or Sea Lanterns / Beacon block) inside Clear Glass',
      whereUsed: 'Step 7 Beacon Core',
    },
  ],
  buildVoxels: () => buildCoralLighthouseVoxels(),
};
