import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

/**
 * Bakery House: a sandstone corner bakery with a red-and-white striped awning,
 * a side service window with a terrace, a stepped sandstone roof crowned by a
 * giant strawberry cake, and a cosy kitchen and display counter inside.
 *
 * Coordinates: the front faces -Z. The house stands on X -8..8, Z 0..12;
 * Y 0 is the ground, Y 1 the floor.
 */
function buildBakeryVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label: string, facing?: 'x' | 'z') => {
    // Drawn with +X to the right of the front, then mirrored: facing the front in
    // Minecraft (looking +Z), +X is on your left.
    const v: Voxel = { x: -x, y, z, blockId, stepId, label };
    if (facing) v.facing = facing;
    map.set(`${-x},${y},${z}`, v);
  };
  const fill = (
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    blockId: string, stepId: number, label: string, facing?: 'x' | 'z'
  ) => {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++)
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
        for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) set(x, y, z, blockId, stepId, label, facing);
  };
  const clear = (x: number, y: number, z: number) => map.delete(`${-x},${y},${z}`);

  // =========================================================================
  // STEP 1: Ground, boardwalk and floor (Y 0–1)
  // =========================================================================
  fill(-13, 0, -7, 12, 0, 16, 'grass_block', 1, 'Garden Lawn');
  fill(-9, 0, -5, 9, 0, -1, 'oak_planks', 1, 'Front Boardwalk');
  fill(-4, 0, -6, -2, 0, -6, 'oak_planks', 1, 'Front Boardwalk');
  // Floor and the spruce sill the walls stand on
  fill(-8, 1, 0, 8, 1, 12, 'spruce_planks', 1, 'Spruce Sill');
  fill(-7, 1, 1, 7, 1, 11, 'oak_planks', 1, 'Bakery Floor');
  // Entrance step and threshold
  fill(-4, 1, -1, -2, 1, -1, 'smooth_sandstone_slab', 1, 'Entrance Step');
  fill(-4, 1, 0, -2, 1, 0, 'smooth_sandstone', 1, 'Threshold');
  // Side terrace deck (left)
  fill(-11, 1, 0, -9, 1, 10, 'spruce_planks', 1, 'Side Terrace Deck');

  // =========================================================================
  // STEP 2: Sandstone pillars and the cornice frame (Y 1–10)
  // =========================================================================
  const pillar = (x0: number, z0: number) => {
    for (let x = x0; x <= x0 + 1; x++)
      for (let z = z0; z <= z0 + 1; z++)
        for (let y = 1; y <= 10; y++) {
          const band = y === 1 || y === 5 || y === 10;
          set(x, y, z, band ? 'cut_sandstone' : 'smooth_sandstone', 2, band ? 'Pillar Band' : 'Sandstone Pillar');
        }
  };
  pillar(-8, -1); // front left
  pillar(7, -1); // front right
  pillar(-8, 11); // back left
  pillar(7, 11); // back right
  // Wooden post beside the door
  fill(-6, 2, 0, -6, 8, 0, 'stripped_oak_log', 2, 'Oak Post');

  // =========================================================================
  // STEP 3: Plaster walls, door and windows (Y 2–9)
  // =========================================================================
  for (let y = 2; y <= 9; y++) {
    for (let x = -7; x <= 7; x++) {
      if (map.has(`${-x},${y},0`)) continue;
      set(x, y, 0, 'white_concrete', 3, 'Front Wall');
      if (!map.has(`${-x},${y},12`)) set(x, y, 12, 'white_concrete', 3, 'Back Wall');
    }
    for (let z = 1; z <= 10; z++) {
      set(-8, y, z, 'white_concrete', 3, 'Left Wall');
      set(8, y, z, 'white_concrete', 3, 'Right Wall');
    }
  }
  // Wall top course
  for (let x = -6; x <= 6; x++) {
    set(x, 9, 0, 'cut_sandstone', 3, 'Wall Top Course');
    set(x, 9, 12, 'cut_sandstone', 3, 'Wall Top Course');
  }
  for (let z = 1; z <= 10; z++) {
    set(-8, 9, z, 'cut_sandstone', 3, 'Wall Top Course');
    set(8, 9, z, 'cut_sandstone', 3, 'Wall Top Course');
  }
  // Front door: 3 wide, orange glass curtains either side of a 1-wide opening
  for (let y = 2; y <= 5; y++) {
    set(-4, y, 0, 'orange_stained_glass_pane', 3, 'Glass Door Curtain');
    clear(-3, y, 0);
    set(-2, y, 0, 'orange_stained_glass_pane', 3, 'Glass Door Curtain');
  }
  fill(-5, 6, 0, -1, 6, 0, 'spruce_planks', 3, 'Door Lintel');
  // Display window: 5 wide, 4 tall, glazed
  fill(1, 3, 0, 5, 6, 0, 'glass_pane', 3, 'Display Window');
  fill(0, 7, 0, 6, 7, 0, 'spruce_planks', 3, 'Window Header');
  // Side service window (left wall): a counter in the wall with an opening above
  fill(-8, 2, 3, -8, 2, 8, 'birch_planks', 3, 'Service Counter');
  for (let y = 3; y <= 4; y++) for (let z = 3; z <= 8; z++) clear(-8, y, z);
  // Right wall window
  fill(8, 4, 4, 8, 6, 8, 'glass_pane', 3, 'Side Window', 'x');
  // Back kitchen window
  fill(-2, 5, 12, 2, 6, 12, 'glass_pane', 3, 'Kitchen Window');
  // Lattice vents under the eaves
  for (const x of [-5, -4, 5, 6]) set(x, 8, 0, 'chiseled_sandstone', 3, 'Lattice Vent');

  // =========================================================================
  // STEP 4: Inside the bakery (Y 2–9)
  // =========================================================================
  // Rug
  fill(-2, 2, 3, 2, 2, 7, 'red_carpet', 4, 'Red Rug');
  fill(-1, 2, 4, 1, 2, 6, 'white_carpet', 4, 'Rug Centre');
  // Back kitchen counter with ovens
  fill(-6, 2, 11, 6, 2, 11, 'pale_oak_planks', 4, 'Kitchen Cabinets');
  set(3, 2, 11, 'smoker', 4, 'Bread Oven');
  set(4, 2, 11, 'furnace', 4, 'Pastry Oven');
  set(-5, 3, 11, 'cake', 4, 'Fresh Cake');
  set(-3, 3, 11, 'turtle_egg', 4, 'Mint Macarons');
  set(-1, 3, 11, 'brewing_stand', 4, 'Mixing Stand');
  set(1, 3, 11, 'potted_dandelion', 4, 'Kitchen Flower');
  fill(-6, 7, 11, 6, 7, 11, 'spruce_planks', 4, 'Upper Cupboards');
  // Glass-fronted display case on the right
  fill(5, 2, 3, 6, 2, 8, 'pale_oak_planks', 4, 'Display Case Base');
  fill(4, 3, 3, 4, 3, 8, 'glass_pane', 4, 'Display Glass', 'x');
  for (let z = 3; z <= 8; z++) set(5, 3, z, z % 2 === 1 ? 'cake' : 'honey_block', 4, z % 2 === 1 ? 'Display Cake' : 'Honey Loaf');
  fill(4, 4, 3, 5, 4, 8, 'smooth_quartz_slab', 4, 'Display Top');
  // Service counter display behind the side window
  set(-8, 3, 3, 'lantern', 4, 'Counter Lantern');
  set(-8, 3, 4, 'cake', 4, 'Counter Cake');
  set(-8, 3, 5, 'brewing_stand', 4, 'Cake Stand');
  set(-8, 3, 6, 'honey_block', 4, 'Honey Loaf');
  set(-8, 3, 7, 'cake', 4, 'Counter Cake');
  set(-8, 3, 8, 'lantern', 4, 'Counter Lantern');
  fill(-7, 2, 3, -7, 2, 8, 'pale_oak_planks', 4, 'Baker Counter');
  // Front window display shelf
  fill(1, 2, 1, 5, 2, 1, 'birch_planks', 4, 'Window Shelf');
  set(1, 3, 1, 'cake', 4, 'Window Cake');
  set(3, 3, 1, 'cake', 4, 'Window Cake');
  set(5, 3, 1, 'cake', 4, 'Window Cake');
  set(2, 3, 1, 'honey_block', 4, 'Window Honey Loaf');
  set(4, 3, 1, 'honey_block', 4, 'Window Honey Loaf');
  // Ceiling lights
  set(-3, 9, 5, 'lantern', 4, 'Ceiling Lantern');
  set(3, 9, 5, 'lantern', 4, 'Ceiling Lantern');
  set(0, 9, 9, 'lantern', 4, 'Ceiling Lantern');

  // =========================================================================
  // STEP 5: Striped awning, side canopy, signs and lanterns
  // =========================================================================
  for (let x = -6; x <= 6; x++) {
    const red = (x + 6) % 2 === 0;
    const block = red ? 'red_wool' : 'white_wool';
    set(x, 9, -1, block, 5, 'Striped Awning');
    set(x, 8, -2, block, 5, 'Striped Awning');
    set(x, 7, -3, block, 5, 'Striped Awning');
    if (red) set(x, 6, -3, 'red_wool', 5, 'Awning Scallop');
  }
  for (const x of [-7, 7]) fill(x, 8, -3, x, 8, -2, 'quartz_slab', 5, 'Awning End Trim');
  // Little door canopy and hanging lantern
  fill(-5, 7, -1, -1, 7, -1, 'spruce_slab', 5, 'Door Canopy');
  set(-6, 7, -1, 'spruce_slab', 5, 'Lantern Bracket');
  set(-6, 6, -1, 'chain', 5, 'Lantern Chain');
  set(-6, 5, -1, 'lantern', 5, 'Door Lantern');
  // Left side: quartz canopy, bread sign and lantern
  fill(-10, 9, 2, -10, 9, 9, 'smooth_quartz_slab', 5, 'Side Canopy');
  fill(-11, 8, 2, -11, 8, 9, 'smooth_quartz_slab', 5, 'Side Canopy');
  fill(-9, 5, 3, -9, 5, 8, 'spruce_planks', 5, 'Bread Sign Frame');
  fill(-9, 7, 3, -9, 7, 8, 'spruce_planks', 5, 'Bread Sign Frame');
  set(-9, 6, 3, 'smooth_quartz', 5, 'Bread Sign');
  set(-9, 6, 4, 'birch_planks', 5, 'Bread Sign');
  set(-9, 6, 5, 'birch_planks', 5, 'Bread Sign');
  set(-9, 6, 6, 'orange_terracotta', 5, 'Bread Sign');
  set(-9, 6, 7, 'orange_terracotta', 5, 'Bread Sign');
  set(-9, 6, 8, 'smooth_quartz', 5, 'Bread Sign');
  set(-9, 8, 5, 'lantern', 5, 'Sign Lantern');
  set(-9, 2, 2, 'lantern', 5, 'Terrace Lantern');
  // Hanging blade sign on the front corner
  set(-9, 8, -1, 'quartz_slab', 5, 'Blade Sign Bracket');
  set(-9, 6, -1, 'quartz_slab', 5, 'Blade Sign Bracket');
  fill(-10, 4, -1, -10, 8, -1, 'smooth_quartz', 5, 'Blade Sign');
  set(-10, 5, -1, 'orange_terracotta', 5, 'Blade Sign Bread');
  set(-10, 7, -1, 'orange_terracotta', 5, 'Blade Sign Bread');
  // Cake shelf on the front gable
  fill(-7, 11, -2, -4, 11, -2, 'red_terracotta', 5, 'Cake Shelf');
  set(-7, 12, -2, 'cake', 5, 'Shelf Cake');
  set(-6, 12, -2, 'cake', 5, 'Shelf Cake');
  set(-5, 12, -2, 'turtle_egg', 5, 'Shelf Macarons');

  // =========================================================================
  // STEP 6: Stepped sandstone roof (Y 10–15)
  // =========================================================================
  // Ceiling and cornice
  for (let x = -9; x <= 9; x++)
    for (let z = -1; z <= 13; z++) {
      const edge = Math.abs(x) === 9 || z === -1 || z === 13;
      set(x, 10, z, edge ? 'cut_sandstone' : 'smooth_sandstone', 6, edge ? 'Cornice' : 'Ceiling');
    }
  // Layers narrow toward the ridge; only the visible shell is placed.
  const halfWidth: Record<number, number> = { 11: 9, 12: 8, 13: 7, 14: 5, 15: 3 };
  for (let y = 11; y <= 15; y++) {
    const w = halfWidth[y];
    const above = halfWidth[y + 1] ?? -1;
    for (let x = -w; x <= w; x++)
      for (let z = -1; z <= 13; z++) {
        const face = z === -1 || z === 13;
        if (!face && Math.abs(x) <= above) continue;
        set(x, y, z, face ? 'cut_sandstone' : 'smooth_sandstone', 6, face ? 'Gable End' : 'Roof Step');
      }
    // Round each step's outer edge with a slab
    if (y < 15 && above < w) {
      for (const x of [-w, w]) for (let z = -1; z <= 13; z++) set(x, y + 1, z, 'smooth_sandstone_slab', 6, 'Rounded Roof Edge');
    }
  }
  fill(-3, 16, -1, 3, 16, 13, 'smooth_sandstone_slab', 6, 'Ridge Cap');
  // Front crown box over the awning
  for (let x = -4; x <= 4; x++)
    for (let y = 12; y <= 15; y++)
      for (let z = -2; z <= 2; z++) {
        if (z !== -2 && Math.abs(x) !== 4) continue;
        set(x, y, z, 'cut_sandstone', 6, 'Roof Crown');
      }
  set(-3, 14, -2, 'chiseled_sandstone', 6, 'Crown Lattice');
  set(3, 14, -2, 'chiseled_sandstone', 6, 'Crown Lattice');
  fill(-4, 16, -2, 4, 16, 2, 'smooth_sandstone', 6, 'Crown Top');

  // =========================================================================
  // STEP 7: Giant strawberry cake, spoon and chimney
  // =========================================================================
  fill(-3, 17, -1, 3, 17, 2, 'white_wool', 7, 'Cake Sponge');
  for (const x of [-3, 3]) for (let z = -1; z <= 2; z++) set(x, 17, z, 'red_wool', 7, 'Jam Layer');
  fill(-2, 18, -1, 2, 18, 1, 'white_wool', 7, 'Cream Topping');
  set(-2, 19, -1, 'red_wool', 7, 'Strawberry');
  set(0, 19, -1, 'red_wool', 7, 'Strawberry');
  set(2, 19, -1, 'red_wool', 7, 'Strawberry');
  set(-1, 19, 0, 'lime_wool', 7, 'Mint Leaf');
  set(1, 19, 0, 'lime_wool', 7, 'Mint Leaf');
  set(0, 19, 1, 'red_wool', 7, 'Strawberry');
  // Wooden spoon stuck in the cake: a slab staircase climbing to the right, each slab on a plank
  set(2, 19, 1, 'spruce_slab', 7, 'Wooden Spoon');
  for (let i = 1; i <= 4; i++) {
    set(2 + i, 18 + i, 1, 'spruce_planks', 7, 'Wooden Spoon');
    set(2 + i, 19 + i, 1, 'spruce_slab', 7, 'Wooden Spoon');
  }
  // Brick chimney with a quartz cap (back left)
  for (let y = 11; y <= 17; y++) fill(-6, y, 8, -5, y, 9, 'bricks', 7, 'Brick Chimney');
  fill(-7, 18, 7, -4, 18, 10, 'smooth_quartz', 7, 'Chimney Cap');
  fill(-6, 18, 8, -5, 18, 9, 'white_concrete', 7, 'Chimney Flue');

  // =========================================================================
  // STEP 8: Planters, flowers and terrace seats
  // =========================================================================
  // Front planters
  fill(0, 1, -1, 6, 1, -1, 'spruce_planks', 8, 'Window Planter');
  set(1, 2, -1, 'potted_allium', 8, 'Potted Allium');
  set(2, 2, -1, 'potted_cornflower', 8, 'Potted Cornflower');
  set(3, 2, -1, 'potted_pink_tulip', 8, 'Potted Tulip');
  set(4, 2, -1, 'potted_cornflower', 8, 'Potted Cornflower');
  set(5, 2, -1, 'potted_allium', 8, 'Potted Allium');
  set(-5, 1, -1, 'spruce_planks', 8, 'Door Planter');
  set(-5, 2, -1, 'potted_red_tulip', 8, 'Potted Tulip');
  set(-1, 1, -1, 'spruce_planks', 8, 'Door Planter');
  set(-1, 2, -1, 'potted_poppy', 8, 'Potted Poppy');
  // Flowering bushes by the pillars
  fill(-7, 1, -2, -7, 2, -2, 'flowering_azalea_leaves', 8, 'Flowering Bush');
  set(-6, 1, -2, 'spruce_planks', 8, 'Bush Planter');
  set(-6, 2, -2, 'potted_allium', 8, 'Potted Allium');
  fill(7, 1, -2, 7, 2, -2, 'flowering_azalea_leaves', 8, 'Flowering Bush');
  set(6, 1, -2, 'spruce_planks', 8, 'Bush Planter');
  set(6, 2, -2, 'potted_pink_tulip', 8, 'Potted Tulip');
  // Barrels and crates by the terrace
  set(-11, 2, 9, 'barrel', 8, 'Flour Barrel');
  set(-11, 2, 10, 'barrel', 8, 'Flour Barrel');
  set(-11, 3, 10, 'potted_dandelion', 8, 'Barrel Flower');
  // Terrace table and chairs
  set(-10, 2, 5, 'birch_fence', 8, 'Terrace Table');
  set(-10, 3, 5, 'birch_trapdoor', 8, 'Table Top');
  set(-11, 2, 5, 'quartz_stairs', 8, 'Terrace Chair', 'x');
  set(-10, 2, 6, 'quartz_stairs', 8, 'Terrace Chair');
  set(-10, 4, 5, 'cake', 8, 'Table Cake');

  return Array.from(map.values());
}

// Step text uses the coordinates as built: +X is to the left of the front.
const BAKERY_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Ground',
    title: 'Lawn, Boardwalk & Floor',
    subtitle: 'Lay the lawn, an oak boardwalk out front, the spruce sill and the oak floor, and a deck for the side terrace.',
    dimensions: '26 × 24 blocks · Y 0–1',
    yRange: [0, 1],
    cameraPos: [22, 16, -20],
    cameraTarget: [0, 1, 5],
    instructions: [
      { title: 'Lawn and boardwalk', detail: 'Grass all around; an Oak Plank boardwalk 19 wide in front of the shop, with a 3-wide path to the door.', coords: 'X -9..9, Z -5..-1, Y 0' },
      { title: 'Sill and floor', detail: 'A 17 × 13 Spruce Plank sill, then fill the inside with Oak Planks. The door gets a Smooth Sandstone threshold and a slab step.', coords: 'X -8..8, Z 0..12, Y 1' },
      { title: 'Side terrace', detail: 'A 3-wide Spruce Plank deck along the left wall.', coords: 'X 9..11, Z 0..10, Y 1' },
    ],
    kidJob: 'Lay the Oak Plank boardwalk and the path up to the door.',
    symmetryTip: 'The door sits left of centre at X 2..4; mark it on the sill before you build the walls.',
    blueprintId: 'floor',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Pillars',
    title: 'Four Sandstone Pillars',
    subtitle: 'Stand a 2 × 2 Smooth Sandstone pillar at each corner, banded with Cut Sandstone.',
    dimensions: '17 × 14 blocks · Y 1–10',
    yRange: [1, 10],
    cameraPos: [22, 16, -20],
    cameraTarget: [0, 5, 5],
    instructions: [
      { title: 'Corner pillars', detail: 'Each pillar is 2 × 2 and 10 tall: Cut Sandstone at Y 1, 5 and 10, Smooth Sandstone between. The front pair stands one block proud of the wall.', coords: 'X -8..-7 & 7..8, Z -1..0 & 11..12, Y 1–10' },
      { title: 'Oak post', detail: 'A Stripped Oak Log post left of the door.', coords: 'X 6, Z 0, Y 2–8' },
    ],
    kidJob: 'Count the bands: the Cut Sandstone rings go at the bottom, the middle and the top.',
    symmetryTip: 'Build one front pillar, then copy it across: the right one is at X -8..-7.',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Walls',
    title: 'Plaster Walls, Door & Windows',
    subtitle: 'White Concrete walls between the pillars, a Cut Sandstone top course, a glass door, a display window and a side service window.',
    dimensions: '17 × 13 blocks · Y 2–9',
    yRange: [2, 9],
    cameraPos: [20, 12, -18],
    cameraTarget: [0, 5, 5],
    instructions: [
      { title: 'Walls', detail: 'White Concrete from Y 2 to 8 on all four sides, with a Cut Sandstone course at Y 9. Chiseled Sandstone vents at Y 8: X -6, -5, 4 and 5.', coords: 'Y 2–9' },
      { title: 'Front door and window', detail: 'Door: Orange Stained Glass Panes at X 4 and 2, an opening at X 3, a Spruce lintel at Y 6. Display window: Glass Panes X -5..-1, Y 3–6, with a Spruce header at Y 7.', coords: 'Z 0' },
      { title: 'Side windows', detail: 'Left wall: a Birch counter at Y 2 and an open service window above it (Y 3–4). Right wall: Glass Panes. Back wall: a 5-wide kitchen window.', coords: 'X 8 & -8, Z 3..8; Z 12' },
    ],
    kidJob: 'Place the orange glass door curtains and the big display window panes.',
    symmetryTip: 'Walls first, then cut the openings: later blocks replace earlier ones.',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Interior',
    title: 'Kitchen, Display Case & Counters',
    subtitle: 'Furnish the shop: a red rug, a kitchen with ovens, a glass display case, the service counter and the window shelf.',
    dimensions: '15 × 11 blocks · Y 2–9',
    yRange: [2, 9],
    cameraPos: [0, 18, -6],
    cameraTarget: [0, 2, 6],
    instructions: [
      { title: 'Kitchen', detail: 'Pale Oak cabinets along the back wall with a Smoker and Furnace for ovens, a cake, macarons, a mixing stand and a flower on top. Spruce cupboards above at Y 7.', coords: 'X -6..6, Z 11, Y 2–7' },
      { title: 'Display case and counters', detail: 'Right: a glass-fronted case of cakes and honey loaves under a Quartz Slab top. Left: a Pale Oak baker counter behind the service window, with cakes and lanterns on the sill.', coords: 'X -6..-4 & 7..8, Z 3..8' },
      { title: 'Rug, shelf and lights', detail: 'A 5 × 5 Red Carpet with a White Carpet centre, cakes on a Birch shelf behind the window, and three ceiling lanterns.', coords: 'X -2..2, Z 3..7' },
    ],
    kidJob: 'Fill the display case and the window shelf with cakes and honey loaves.',
    symmetryTip: 'Use the Inside camera to see past the walls.',
  },
  {
    id: 5,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Awnings',
    title: 'Striped Awning, Signs & Lanterns',
    subtitle: 'A red-and-white wool awning over the front, a quartz canopy and bread sign on the side, a blade sign, lanterns and a cake shelf.',
    dimensions: '21 × 15 blocks · Y 2–12',
    yRange: [2, 12],
    cameraPos: [20, 12, -18],
    cameraTarget: [2, 7, 2],
    instructions: [
      { title: 'Striped awning', detail: 'Three rows stepping down and out (Z -1 at Y 9, Z -2 at Y 8, Z -3 at Y 7), alternating Red and White Wool by X, with red scallops hanging at Y 6. Quartz Slab trims at each end.', coords: 'X -6..6, Z -1..-3, Y 6–9' },
      { title: 'Door canopy and lantern', detail: 'Spruce Slabs over the door, and a lantern on a chain from a slab bracket.', coords: 'X 1..6, Z -1, Y 5–7' },
      { title: 'Side canopy and signs', detail: 'Two rows of Smooth Quartz Slabs over the service window, a Spruce-framed bread sign under them, a quartz blade sign on the front corner, and a Red Terracotta shelf with cakes on the gable.', coords: 'X 9..11, Z -1..9; Y 11–12 for the shelf' },
    ],
    kidJob: 'Lay the awning stripes: red, white, red, white!',
    symmetryTip: 'Start the awning with red at X -6; every even step from there is red.',
  },
  {
    id: 6,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Roof',
    title: 'Stepped Sandstone Roof',
    subtitle: 'Close the ceiling with a Cut Sandstone cornice, then step the roof in toward the ridge, rounding each step with a slab, and add the crown over the awning.',
    dimensions: '19 × 15 blocks · Y 10–16',
    yRange: [10, 16],
    cameraPos: [22, 24, -20],
    cameraTarget: [0, 12, 5],
    instructions: [
      { title: 'Ceiling and cornice', detail: 'Smooth Sandstone over the whole house with a Cut Sandstone edge, one block out on every side.', coords: 'X -9..9, Z -1..13, Y 10' },
      { title: 'Roof steps', detail: 'Half-widths 9, 8, 7, 5 and 3 for Y 11 to 15, full length front to back. Put a Smooth Sandstone Slab on the outer edge of each step, and Cut Sandstone on the front and back faces.', coords: 'Z -1..13, Y 11–16' },
      { title: 'Crown', detail: 'A Cut Sandstone box over the awning with two Chiseled Sandstone lattices and a Smooth Sandstone top.', coords: 'X -4..4, Z -2..2, Y 12–16' },
    ],
    kidJob: 'Place the slabs along the edge of each roof step to round it off.',
    symmetryTip: 'Each roof layer is the same on both sides: count from X 0 outward.',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Cake Top',
    title: 'Giant Strawberry Cake & Chimney',
    subtitle: 'Crown the bakery with a giant wool cake, strawberries, mint leaves and a wooden spoon, and build the brick chimney.',
    dimensions: '14 × 7 blocks · Y 11–23',
    yRange: [11, 23],
    cameraPos: [18, 30, -14],
    cameraTarget: [0, 18, 3],
    instructions: [
      { title: 'Cake', detail: 'A 7 × 4 White Wool sponge with Red Wool jam on the ends, a cream layer on top, then Red Wool strawberries and Lime Wool mint leaves.', coords: 'X -3..3, Z -1..2, Y 17–19' },
      { title: 'Wooden spoon', detail: 'A Spruce Slab on the cream, then four steps climbing to the right: a Spruce Plank with a Spruce Slab on top, each one block up.', coords: 'X -6..-2, Z 1, Y 19–23' },
      { title: 'Chimney', detail: 'A 2 × 2 Brick chimney at the back left with a 4 × 4 Smooth Quartz cap.', coords: 'X 5..6, Z 8..9, Y 11–18' },
    ],
    kidJob: 'Top the cake with strawberries and mint leaves.',
    symmetryTip: 'The cake is centred on X 0, so the strawberries mirror left and right.',
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Garden',
    title: 'Planters, Flowers & Terrace',
    subtitle: 'Planters with potted flowers along the front, flowering bushes by the pillars, flour barrels, and a table and chairs on the terrace.',
    dimensions: '19 × 13 blocks · Y 1–4',
    yRange: [1, 4],
    cameraPos: [20, 9, -16],
    cameraTarget: [3, 2, 2],
    instructions: [
      { title: 'Front planters', detail: 'A Spruce Plank planter under the window with five potted flowers, and one each side of the door.', coords: 'X -6..5, Z -1, Y 1–2' },
      { title: 'Bushes', detail: 'Two-tall Flowering Azalea Leaves bushes in front of each pillar, with a potted flower beside each.', coords: 'X -7..-6 & 6..7, Z -2, Y 1–2' },
      { title: 'Terrace', detail: 'A Birch Fence table with a trapdoor top and a cake, two Quartz Stair chairs, and two flour barrels.', coords: 'X 10..11, Z 5..10, Y 2–4' },
    ],
    kidJob: 'Choose the flowers for every pot!',
    symmetryTip: 'Turn the chairs in the game so their backs face away from the table.',
  },
];

export const BAKERY_HOUSE_PROJECT: BuildProject = {
  id: 'bakery-house',
  projectNumber: '08',
  title: 'Bakery House',
  shortTitle: 'Bakery House',
  tagline:
    'A sandstone corner bakery with a red-and-white striped awning, a side service window and terrace, a cosy kitchen and display case, and a giant strawberry cake on the roof.',
  difficulty: 'Intermediate',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '60–90 min · Cosy Build',
  dimensionsLabel: '26 × 24 × 24',
  footprintCenter: [0, 5],
  footprintRadius: 21,
  heroPalette: ['smooth_sandstone', 'red_wool', 'white_wool', 'white_concrete', 'spruce_planks'],
  phases: [
    { id: 1, title: 'Phase 1 · Floor, Pillars, Walls & Interior', stageRange: 'Steps 1–4' },
    { id: 2, title: 'Phase 2 · Awnings, Roof, Cake & Garden', stageRange: 'Steps 5–8' },
  ],
  steps: BAKERY_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [24, 22, -36], target: [0, 9, 4] },
    { key: 'side', label: 'Terrace', pos: [38, 16, -8], target: [4, 7, 5] },
    { key: 'inside', label: 'Inside', pos: [0, 7, 2], target: [0, 3, 9] },
    { key: 'roof', label: 'Cake', pos: [16, 36, -22], target: [0, 17, 3] },
    { key: 'top', label: 'Top', pos: [0, 62, 6], target: [0, 4, 5] },
  ],
  blueprints: [
    {
      id: 'floor',
      label: 'Floor Plan',
      title: 'Bakery House Floor Plan',
      subtitle: 'Slide from the boardwalk (Y 0) up through the floor, counters and display case.',
      mode: 'top-down',
      xRange: [-9, 11],
      zRange: [-6, 13],
      yRange: [0, 10],
      defaultY: 2,
      linkedStepId: 4,
      layerDescription: (y) =>
        y === 0
          ? 'Lawn & Oak Boardwalk'
          : y === 1
          ? 'Spruce Sill, Oak Floor & Terrace Deck'
          : y === 2
          ? 'Rug, Counters, Ovens & Planters'
          : y <= 4
          ? 'Cakes, Display Case & Service Window'
          : y <= 9
          ? 'Walls, Windows, Awning & Lanterns'
          : 'Ceiling & Cornice',
    },
  ],
  vanillaCorrections: [],
  buildVoxels: () => buildBakeryVoxels(),
};
