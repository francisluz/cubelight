import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

function buildCherryTreehouseVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    map.set(`${x},${y},${z}`, { x, y, z, blockId, stepId, label });
  };

  // =========================================================================
  // STEP 1: Sunny Meadow, Crystal Brook & Giant Ancient Trunk (Y = 0..8)
  // =========================================================================
  for (let x = -11; x <= 11; x++) {
    for (let z = -11; z <= 11; z++) {
      // Winding crystal brook across Z = -6..-4
      const brookCenter = -5 + Math.round(Math.sin(x * 0.28) * 1.2);
      const inBrook = Math.abs(z - brookCenter) <= 1;
      if (inBrook) {
        set(x, 0, z, 'water_block', 1, 'Crystal Brook');
      } else if (Math.abs(z - brookCenter) === 2 && (x + z) % 3 === 0) {
        set(x, 0, z, 'sand_block', 1, 'Brook Bank');
      } else {
        set(x, 0, z, 'grass_block', 1, 'Cherry Meadow');
      }
    }
  }

  // Sturdy 3x3 ancient trunk + flared root buttresses centered at (0, 2)
  for (let y = 1; y <= 7; y++) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        set(dx, y, 2 + dz, 'oak_log', 1, 'Giant Tree Trunk');
      }
    }
  }
  // Flared roots at Y = 1..2
  for (const [rx, rz] of [
    [-2, 2],
    [2, 2],
    [0, 0],
    [0, 4],
    [-2, 1],
    [2, 3],
  ]) {
    set(rx, 1, rz, 'oak_log', 1, 'Flared Tree Root');
    set(rx, 2, rz, 'oak_log', 1, 'Flared Tree Root');
  }

  // =========================================================================
  // STEP 2: Wrap-Around Cherry Plank Balcony & Spiral Access Steps (Y = 1..9)
  // =========================================================================
  // Main treehouse deck platform (11x9 at Y = 7, centered X=0, Z=2)
  for (let x = -5; x <= 5; x++) {
    for (let z = -2; z <= 6; z++) {
      const isEdge = Math.abs(x) === 5 || z === -2 || z === 6;
      set(x, 7, z, isEdge ? 'spruce_planks' : 'cherry_planks', 2, isEdge ? 'Deck Rim Beam' : 'Cherry Plank Deck');
    }
  }
  // Diagonal timber braces underneath deck
  for (const sx of [-3, 3]) {
    for (const sz of [-1, 5]) {
      set(sx, 6, sz, 'spruce_planks', 2, 'Deck Support Brace');
    }
  }
  // Wrap-around railing posts (Y = 8) leaving front stair landing open at X = -1..+1, Z = -2
  for (let x = -5; x <= 5; x++) {
    for (const rz of [-2, 6]) {
      if (rz === -2 && Math.abs(x) <= 1) continue;
      set(x, 8, rz, Math.abs(x) === 5 || Math.abs(x) === 2 ? 'oak_log' : 'diorite_wall', 2, 'Balcony Railing');
    }
  }
  for (let z = -2; z <= 6; z++) {
    for (const rx of [-5, 5]) {
      set(rx, 8, z, z === -2 || z === 2 || z === 6 ? 'oak_log' : 'diorite_wall', 2, 'Balcony Railing');
    }
  }
  // Front wooden staircase climbing from Z = -8 (Y=1) up to deck landing at Z = -2 (Y=7)
  for (let step = 0; step < 6; step++) {
    const y = 1 + step;
    const z = -8 + step;
    for (let x = -1; x <= 1; x++) {
      set(x, y, z, Math.abs(x) === 1 ? 'spruce_planks' : 'cherry_planks', 2, 'Treehouse Stairway');
    }
  }

  // =========================================================================
  // STEP 3: Cozy Stained-Glass Treehouse Cabin Walls & Rainbow Floor Rug (Y = 8..13)
  // =========================================================================
  // Cabin footprint: X = -3..+3, Z = 0..5 (7x6), floor inside gets pastel carpet
  const rugOrder = ['pink_wool', 'yellow_wool', 'light_blue_wool'];
  for (let x = -2; x <= 2; x++) {
    for (let z = 1; z <= 4; z++) {
      set(x, 7, z, rugOrder[(Math.abs(x) + z) % rugOrder.length], 3, 'Cozy Rainbow Rug');
    }
  }
  for (let y = 8; y <= 12; y++) {
    for (let x = -3; x <= 3; x++) {
      for (let z = 0; z <= 5; z++) {
        const onPerimeter = Math.abs(x) === 3 || z === 0 || z === 5;
        if (!onPerimeter) continue;
        const isCorner = Math.abs(x) === 3 && (z === 0 || z === 5);
        const isDoor = z === 0 && x === 0 && y <= 10;
        const isWindow =
          !isCorner &&
          !isDoor &&
          y >= 9 &&
          y <= 11 &&
          ((Math.abs(x) === 3 && z >= 2 && z <= 3) || (z === 5 && Math.abs(x) <= 1) || (z === 0 && Math.abs(x) === 2));

        if (isDoor) continue;
        if (isCorner) {
          set(x, y, z, y === 12 ? 'gold_block' : 'oak_log', 3, 'Cabin Corner Timber');
        } else if (isWindow) {
          set(x, y, z, (x + y) % 2 === 0 ? 'pink_glass' : 'yellow_glass', 3, 'Stained-Glass Window');
        } else {
          set(x, y, z, y === 12 ? 'cherry_planks' : 'birch_planks', 3, 'Cabin Wall');
        }
      }
    }
  }
  // Welcoming Cherry/Birch doorway frame
  set(0, 8, 0, 'birch_planks', 3, 'Cabin Door');
  set(0, 9, 0, 'birch_planks', 3, 'Cabin Door');
  set(0, 10, 0, 'yellow_glass', 3, 'Door Transom');

  // =========================================================================
  // STEP 4: Watertight Pitched Cherry Roof & Glowing Attic Gable (Y = 12..17)
  // =========================================================================
  for (let z = -1; z <= 6; z++) {
    for (let step = 0; step <= 4; step++) {
      const y = 12 + step;
      const xL = -4 + step;
      const xR = 4 - step;
      const isEdge = z === -1 || z === 6;
      const roofMat = isEdge ? 'spruce_planks' : step % 2 === 0 ? 'cherry_planks' : 'pink_terracotta';
      set(xL, y, z, roofMat, 4, 'Pitched Cherry Roof');
      set(xR, y, z, roofMat, 4, 'Pitched Cherry Roof');
      // Watertight underside lining where roof steps upward
      if (step > 0 && z >= 0 && z <= 5) {
        set(xL, y - 1, z, 'birch_planks', 4, 'Roof Ceiling Lining');
        set(xR, y - 1, z, 'birch_planks', 4, 'Roof Ceiling Lining');
      }
    }
    set(0, 16, z, z % 2 === 0 ? 'gold_block' : 'spruce_planks', 4, 'Roof Ridge Trim');
  }
  // Solid front & back attic gable triangles (Z = 0 & Z = 5, Y = 13..15)
  for (const gz of [0, 5]) {
    for (let x = -2; x <= 2; x++) {
      set(x, 13, gz, x === 0 ? 'yellow_glass' : 'birch_planks', 4, 'Attic Gable');
    }
    for (let x = -1; x <= 1; x++) {
      set(x, 14, gz, x === 0 ? 'yellow_glass' : 'birch_planks', 4, 'Attic Gable');
    }
    set(0, 15, gz, 'gold_block', 4, 'Gable Peak');
  }
  // Cozy interior ceiling lantern
  set(0, 14, 2, 'chain', 4, 'Cabin Lantern Chain');
  set(0, 13, 2, 'lantern', 4, 'Cabin Warm Lantern');

  // =========================================================================
  // STEP 5: Arched Garden Bridge Over the Crystal Brook (Y = 1..4)
  // =========================================================================
  for (let x = 4; x <= 8; x++) {
    for (let z = -8; z <= -2; z++) {
      const distFromMid = Math.abs(z + 5);
      const y = distFromMid <= 1 ? 2 : 1;
      const isSide = x === 4 || x === 8;
      if (isSide) {
        set(x, y, z, 'spruce_planks', 5, 'Bridge Arch Beam');
        if (distFromMid <= 2) {
          set(x, y + 1, z, distFromMid === 0 ? 'oak_log' : 'diorite_wall', 5, 'Bridge Rail');
        }
        if (distFromMid === 0) {
          set(x, y + 2, z, 'lantern', 5, 'Bridge Lantern');
        }
      } else {
        set(x, y, z, 'cherry_planks', 5, 'Bridge Walkway');
      }
    }
  }
  // Stone brick path connecting bridge to front stairs
  for (let x = -1; x <= 7; x++) {
    set(x, 0, -9, 'stone_bricks', 5, 'Garden Stepping Path');
  }

  // =========================================================================
  // STEP 6: Lush Cherry Blossom Canopy, Hanging Lanterns & Flower Garden
  // =========================================================================
  // Upper spreading tree branches + floating cherry blossom canopy clusters
  const canopyBlobs: [number, number, number, number][] = [
    [-4, 15, 3, 3],
    [4, 15, 3, 3],
    [0, 18, 4, 4],
    [-3, 17, 6, 3],
    [3, 17, 6, 3],
    [0, 19, 2, 3],
  ];
  for (const [cx, cy, cz, rad] of canopyBlobs) {
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dy = -1; dy <= 2; dy++) {
        for (let dz = -rad; dz <= rad; dz++) {
          const d = Math.hypot(dx, dy * 1.4, dz);
          if (d <= rad - 0.15) {
            const key = `${cx + dx},${cy + dy},${cz + dz}`;
            if (!map.has(key)) {
              set(cx + dx, cy + dy, cz + dz, 'cherry_leaves', 6, 'Cherry Blossom Canopy');
            }
          }
        }
      }
    }
  }
  // Hanging glowing lanterns under the balcony & branches
  for (const [lx, ly, lz] of [
    [-5, 9, -2],
    [5, 9, -2],
    [-5, 9, 6],
    [5, 9, 6],
    [-5, 13, 3],
    [5, 13, 3],
  ]) {
    set(lx, ly, lz, 'lantern', 6, 'Hanging Garden Lantern');
  }
  // Pink petals & flowers around the sunny meadow
  for (const [fx, fz] of [
    [-8, -9],
    [-6, -8],
    [-9, -1],
    [-7, 4],
    [-8, 8],
    [8, 5],
    [9, 1],
    [2, 8],
    [-3, 9],
  ]) {
    set(fx, 1, fz, 'flower_patch', 6, 'Pink Petals & Flowers');
  }

  return Array.from(map.values());
}

const CHERRY_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Brook & Trunk',
    title: 'Sunny Meadow, Crystal Brook & Ancient Trunk',
    subtitle: 'Carve a shallow meandering stream across the front lawn and raise the sturdy 3×3 central tree trunk.',
    dimensions: '23 × 23 blocks · Y 0–7',
    yRange: [0, 7],
    cameraPos: [-18, 15, -18],
    cameraTarget: [0, 3, 0],
    instructions: [
      {
        title: 'Dig a gentle 3-wide Crystal Brook',
        detail: 'Carve a 1-block-deep winding stream along Z = -6..-4, dot the banks with Sand, and fill with Water Buckets.',
        coords: 'X -11..+11, Z -6..-4, Y 0',
      },
      {
        title: 'Raise the 3×3 central Oak/Cherry Trunk',
        detail: 'Stack a solid 3×3 column of Logs up to Y = 7 at the heart of the meadow, then flare 6 root buttresses out at Y = 1–2.',
        coords: 'X -1..+1, Z 1..3, Y 1–7',
      },
    ],
    kidJob: 'Hand over the Water Buckets and Sand so your 6-year-old can fill the sparkling brook and shape the sandy riverbank!',
    symmetryTip: 'Keep the 3×3 trunk centered at X = 0 so the balcony balances evenly on both sides.',
    blueprintId: 'floorplan',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Deck & Stairs',
    title: 'Wrap-Around Cherry Balcony & Entry Stairway',
    subtitle: 'Build an elevated 11×9 Cherry Plank deck around the trunk with timber beams, railings, and front steps.',
    dimensions: '11 × 15 blocks · Y 1–8',
    yRange: [1, 8],
    cameraPos: [-16, 15, -16],
    cameraTarget: [0, 6, 0],
    instructions: [
      {
        title: 'Frame the 11×9 Cherry Plank deck at Y = 7',
        detail: 'Edge the perimeter in Spruce Planks with Cherry Planks inside, plus 4 diagonal Spruce support braces underneath at Y = 6.',
        coords: 'X -5..+5, Z -2..+6, Y 6–7',
      },
      {
        title: 'Add safety railings & climbable front stairs',
        detail: 'Ring the deck with Diorite Walls / Cherry Fences and Oak Log corner posts. Run 3-wide Cherry Stairs down from Z = -2 to the front lawn.',
        coords: 'X -1..+1, Z -8..-3, Y 1–6',
      },
    ],
    kidJob: 'Let them fill in all the bright pastel Cherry Planks across the deck floor and test-run up and down the stairs!',
    symmetryTip: 'Leave a 3-block opening at X = -1..+1 on the front railing (Z = -2) so the stairs meet the landing flush.',
    blueprintId: 'floorplan',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Cabin Walls',
    title: 'Cozy Stained-Glass Cabin & Rainbow Floor Rug',
    subtitle: 'Raise the timber-framed 7×6 treehouse walls, lay a pastel wool rug, and glaze sunny pink & yellow windows.',
    dimensions: '7 × 6 blocks · Y 7–12',
    yRange: [7, 12],
    cameraPos: [-13, 14, -12],
    cameraTarget: [0, 10, 2],
    instructions: [
      {
        title: 'Lay the pastel wool rug inside',
        detail: 'Swap the center cabin deck blocks for alternating Pink, Yellow, and Light Blue Wool.',
        coords: 'X -2..+2, Z 1..4, Y 7',
      },
      {
        title: 'Build Birch walls, Oak corners & stained-glass windows',
        detail: 'Stand Oak Log corners capped with Gold Blocks (Y = 12), fill walls in Birch Planks, and fit Pink & Yellow Stained Glass on all four sides.',
        coords: 'X -3..+3, Z 0..5, Y 8–12',
      },
    ],
    kidJob: 'Let your co-builder design the wool rug pattern inside and pick Pink or Yellow glass for every lookout window.',
    symmetryTip: 'Place the single doorway dead-center at X = 0, Z = 0 so it aligns straight with the entry staircase.',
  },
  {
    id: 4,
    phase: 2,
    stageNumber: 4,
    shortLabel: 'Cherry Roof',
    title: 'Watertight Pitched Cherry Roof & Attic Lantern',
    subtitle: 'Cap the cabin with a steep pastel Cherry & Pink Terracotta A-frame roof, gold ridge trim, and hanging ceiling lantern.',
    dimensions: '9 × 8 blocks · Y 12–16',
    yRange: [12, 16],
    cameraPos: [14, 18, -12],
    cameraTarget: [0, 13, 2],
    instructions: [
      {
        title: 'Step up the overhanging A-frame roof',
        detail: 'Run Spruce overhang trim at Z = -1 and Z = 6, filling between with alternating Cherry Stairs/Planks and Pink Terracotta up to Y = 16.',
        coords: 'X -4..+4, Z -1..+6, Y 12–16',
      },
      {
        title: 'Close front & rear attic gables + hang interior lantern',
        detail: 'Seal both triangular gable ends with Birch Planks and a Yellow Stained Glass attic window, then drop a Chain + Lantern inside at Y = 13.',
        coords: 'Z 0 & Z 5, Y 13–15',
      },
    ],
    kidJob: 'Have them place the shiny Gold Blocks along the roof ridge and hang the warm glowing lantern inside the cabin.',
    symmetryTip: 'Back each roof step with a Birch Plank ceiling lining inside so zero diagonal rain cracks appear.',
  },
  {
    id: 5,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Brook Bridge',
    title: 'Arched Cherry Garden Bridge & Stepping Path',
    subtitle: 'Span the Crystal Brook with a gentle arched wooden footbridge, corner lanterns, and Stone Brick garden path.',
    dimensions: '5 × 7 blocks · Y 0–4',
    yRange: [0, 4],
    cameraPos: [15, 10, -16],
    cameraTarget: [5, 2, -5],
    instructions: [
      {
        title: 'Arch the Cherry walkway over the water',
        detail: 'Span from Z = -8 to Z = -2 at X = 4..8, stepping 1 block higher at the mid-span over the brook with Spruce arch beams on both sides.',
        coords: 'X 4..8, Z -8..-2, Y 1–2',
      },
      {
        title: 'Add bridge rails, lanterns & Stone Brick path',
        detail: 'Mount Diorite Wall / Cherry Fence railings with Oak posts and Lanterns at the crest, then connect Stone Bricks to the stairs.',
        coords: 'X -1..+7, Z -9, Y 0',
      },
    ],
    kidJob: 'Let them place the Stone Brick stepping stones connecting the arched bridge right to the front stairs!',
    symmetryTip: 'Mirror the left and right bridge rails at X = 4 and X = 8 around the center crest at Z = -5.',
  },
  {
    id: 6,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Blossoms',
    title: 'Cherry Blossom Canopy, Lanterns & Flower Yard',
    subtitle: 'Crown the treehouse with billowing Cherry Leaves that drop animated pink petals, glowing lanterns, and wildflowers.',
    dimensions: '23 × 23 blocks · Y 1–21',
    yRange: [0, 21],
    cameraPos: [-20, 17, -20],
    cameraTarget: [0, 10, 1],
    instructions: [
      {
        title: 'Sculpt billowing Cherry Leaf clusters above the roof',
        detail: 'Cluster rounded Cherry Leaf clouds around and above the cabin roof (Y = 14–21) so falling pink petals drift past the balcony.',
        coords: 'Centered around X 0, Z 3, Y 14–21',
      },
      {
        title: 'Hang warm lanterns & scatter Pink Petals',
        detail: 'Top the 4 balcony corner posts with Lanterns, hang 2 branch lanterns off the canopy, and carpet the lawn with Pink Petals & wildflowers.',
        coords: 'Balcony corners & meadow lawn',
      },
    ],
    kidJob: 'Best finale ever: let your 6-year-old sculpt fluffy Cherry Leaf clouds and cover the entire grassy meadow in Pink Petals and flowers!',
    symmetryTip: 'Keep leaf blobs slightly asymmetrical—natural trees look way livelier than rigid spheres.',
  },
];

export const CHERRY_TREEHOUSE_PROJECT: BuildProject = {
  id: 'cherry-treehouse',
  projectNumber: '02',
  title: 'Cherry Blossom Treehouse & Bridge',
  shortTitle: 'Cherry Treehouse',
  tagline:
    'A cheerful starter co-op build with a 3×3 trunk, wrap-around Cherry Plank balcony, stained-glass cabin, arched footbridge over a crystal brook, and falling pink petals.',
  difficulty: 'Starter',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '45–60 min · Great first build',
  dimensionsLabel: '23 × 23 × 21',
  footprintCenter: [0, 0],
  footprintRadius: 18,
  heroPalette: ['cherry_planks', 'cherry_leaves', 'oak_log', 'water_block', 'lantern'],
  phases: [
    { id: 1, title: 'Phase 1 · Brook, Deck & Cabin', stageRange: 'Steps 1–3' },
    { id: 2, title: 'Phase 2 · Roof, Bridge & Blossoms', stageRange: 'Steps 4–6' },
  ],
  steps: CHERRY_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [-18, 15, -20], target: [0, 9, 1] },
    { key: 'inside', label: 'Inside', pos: [0, 9.5, -1], target: [0, 10.5, 4] },
    { key: 'bridge', label: 'Bridge', pos: [16, 9, -15], target: [5, 3, -4] },
    { key: 'top', label: 'Top', pos: [0, 38, -2], target: [0, 8, 1] },
  ],
  blueprints: [
    {
      id: 'floorplan',
      label: 'Deck & Cabin Plan',
      title: 'Treehouse Deck, Cabin & Brook Plan',
      subtitle: 'Slide from Y = 0 (Brook) to Y = 7 (Cherry Balcony) and Y = 9 (Stained-Glass Cabin Walls).',
      mode: 'top-down',
      xRange: [-10, 10],
      zRange: [-10, 8],
      yRange: [0, 16],
      defaultY: 7,
      linkedStepId: 2,
      layerDescription: (y) =>
        y === 0
          ? 'Crystal Brook & Meadow'
          : y <= 6
          ? 'Trunk Roots, Stairs & Bridge'
          : y === 7
          ? 'Wrap-Around Cherry Deck & Rug'
          : y <= 12
          ? 'Stained-Glass Cabin Walls'
          : 'Pitched Cherry Roof & Canopy',
    },
  ],
  referenceSheets: [],
  vanillaCorrections: [
    {
      draftText: 'Cherry Fence / Railing',
      issue: 'Use Vanilla Cherry Fences or Diorite Walls around the balcony edge for clean 1.5-block fall protection.',
      vanillaFix: 'Cherry Fences (or Diorite Walls) paired with Oak Log corner posts',
      whereUsed: 'Step 2 Balcony & Step 5 Arched Brook Bridge',
    },
  ],
  buildVoxels: () => buildCherryTreehouseVoxels(),
};
