import type { VanillaCorrection } from '../blocks';
import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

/**
 * Generates Project 07 — Modern Resort City Metropolis (100% Vanilla Minecraft 1.20/1.21+).
 * Full-scale 4-quadrant metropolis (79 × 70 × 56, 16 steps across 2 phases):
 *   - Grand 4-Way Crossroads: 19-block 4-Lane Main Avenue (X = -9..+9) + 13-block Cross Boulevard (Z = -6..+6)
 *     with 4 traffic signal gantries, zebra crosswalks, yellow curbs & 20 Sea Lantern streetlights
 *   - NW Estate: Build A Modern Pool Villa (15×13×10) + Pool Cabana + Build A2 Steep-Roof Timber Resort Chalet (15×11×14)
 *   - SW Quarter: Twin Narrow Urban Townhouses (Build B1 & B2, 9×11×18 each) + Build C Cozy Wooden Cottage + Corner Bistro
 *   - SE Skyline: Build D1 Flagship 55-Tall Grand Skyscraper (17×17×55) with 2-story Luxury Atrium Lobby & Mezzanine
 *     (marble inlays, concierge desk, lounges, glass balustrades, recessed Sea Lantern ceiling medallions, 5×5 Glass Elevator,
 *     floating spiral stairs, 8 apartment floors & Rooftop Infinity Pool) + Build D2 White Concrete Monolith Tower (11×15×38)
 *     with Rooftop Helipad + Elevated Glass Skybridge (Y = 26..30)
 *   - NE Civic Park: Build E Twin Tiered Quartz Fountains (11×11 + 7×7) + Glass Conservatory Pavilion + Cherry Blossom Park
 *   - Authentic flush 3D Doors (Dark Oak, Spruce & Modern Glass/Iron Doors) placed on every building, balcony & elevator!
 */
export function buildModernResortCityVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();

  const set = (
    x: number,
    y: number,
    z: number,
    blockId: string,
    stepId: number,
    label?: string,
    facing?: 'x' | 'z'
  ) => {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    map.set(`${rx},${ry},${rz}`, {
      x: rx,
      y: ry,
      z: rz,
      blockId,
      stepId,
      label,
      ...(facing ? { facing } : {}),
    });
  };

  /** Places a full 2-block-tall Vanilla Minecraft Door cleanly aligned flush with its wall. */
  const placeDoor = (
    x: number,
    bottomY: number,
    z: number,
    doorId: 'dark_oak_door' | 'spruce_door' | 'glass_door',
    facing: 'x' | 'z',
    stepId: number,
    label: string
  ) => {
    set(x, bottomY, z, doorId, stepId, label, facing);
    set(x, bottomY + 1, z, doorId, stepId, label, facing);
  };

  const fillBox = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    blockId: string,
    stepId: number,
    label?: string
  ) => {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    const minZ = Math.min(z1, z2);
    const maxZ = Math.max(z1, z2);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          set(x, y, z, blockId, stepId, label);
        }
      }
    }
  };

  const addTree = (
    tx: number,
    tz: number,
    trunkH: number,
    leafBlock: 'cherry_leaves' | 'oak_leaves',
    stepId: number,
    label: string
  ) => {
    for (let y = 1; y <= trunkH; y++) {
      set(tx, y, tz, 'oak_log', stepId, `${label} Trunk`);
    }
    const topY = trunkH;
    for (let dy = -1; dy <= 2; dy++) {
      const r = dy === 2 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && dy !== 0) continue;
          if ((dy === -1 || dy === 0) && dx === 0 && dz === 0) continue;
          set(tx + dx, topY + dy, tz + dz, leafBlock, stepId, `${label} Canopy`);
        }
      }
    }
    set(tx, topY + 2, tz, leafBlock, stepId, `${label} Crown`);
  };

  // ============================================================================
  // STEP 1: Grand 4-Way Crossroads — 19-Block Main Avenue & 13-Block Cross Boulevard
  // Footprint: X = -37..+41 (79 W), Z = -34..+35 (70 D), Y = 0
  // ============================================================================
  // 1A. East-West 13-Block Cross Boulevard (Z = -6..+6, X = -37..+41)
  for (let x = -37; x <= 41; x++) {
    set(x, 0, -6, 'stone_bricks', 1, 'North Boulevard Sidewalk');
    set(x, 0, -5, 'yellow_concrete', 1, 'North Yellow Curb');
    set(x, 0, 5, 'yellow_concrete', 1, 'South Yellow Curb');
    set(x, 0, 6, 'stone_bricks', 1, 'South Boulevard Sidewalk');

    const isEwCrosswalk = (x >= -10 && x <= -8) || (x >= 8 && x <= 10);
    const ewDash = ((x + 37) % 7) < 3;
    for (let z = -4; z <= 4; z++) {
      let blk = 'black_concrete';
      let lbl = 'Cross Boulevard Asphalt';
      if (isEwCrosswalk && Math.abs(z) <= 3 && Math.abs(z) % 2 === 1) {
        blk = 'white_concrete';
        lbl = 'Boulevard Crosswalk';
      } else if (!isEwCrosswalk && z === 0 && ewDash) {
        blk = 'yellow_concrete';
        lbl = 'Boulevard Center Divider';
      } else if (Math.abs(z) === 4) {
        blk = 'gray_concrete';
        lbl = 'Curb Gutter Lane';
      }
      set(x, 0, z, blk, 1, lbl);
    }
  }

  // 1B. North-South 19-Block 4-Lane Main Avenue (X = -9..+9, Z = -34..+35)
  for (let z = -34; z <= 35; z++) {
    const inCrossRoad = z >= -4 && z <= 4;
    const inCrossCurb = Math.abs(z) === 5 || Math.abs(z) === 6;

    // Sidewalks & Yellow Curbs (break cleanly across the East-West roadway)
    if (!inCrossRoad) {
      set(-9, 0, z, 'stone_bricks', 1, 'West Avenue Sidewalk');
      set(-8, 0, z, 'stone_bricks', 1, 'West Avenue Sidewalk');
      set(-7, 0, z, inCrossCurb ? 'stone_bricks' : 'yellow_concrete', 1, 'West Yellow Curb');

      set(7, 0, z, inCrossCurb ? 'stone_bricks' : 'yellow_concrete', 1, 'East Yellow Curb');
      set(8, 0, z, 'stone_bricks', 1, 'East Avenue Sidewalk');
      set(9, 0, z, 'stone_bricks', 1, 'East Avenue Sidewalk');
    }

    const isNsCrosswalk =
      (z >= -31 && z <= -29) ||
      (z >= -8 && z <= -6) ||
      (z >= 6 && z <= 8) ||
      (z >= 29 && z <= 31);
    const dashCycle = ((z + 34) % 7) < 3;

    for (let x = -6; x <= 6; x++) {
      let roadBlock = 'black_concrete';
      let roadLabel = 'Main Avenue Asphalt';

      if (inCrossRoad) {
        roadBlock = 'black_concrete';
        roadLabel = 'Central Intersection Box';
      } else if (isNsCrosswalk && Math.abs(x) <= 5 && Math.abs(x) % 2 === 1) {
        roadBlock = 'white_concrete';
        roadLabel = 'Pedestrian Crosswalk';
      } else if (!isNsCrosswalk && x === 0) {
        roadBlock = dashCycle ? 'yellow_concrete' : 'white_concrete';
        roadLabel = 'Center Median Divider';
      } else if (!isNsCrosswalk && (x === -3 || x === 3) && dashCycle) {
        roadBlock = 'white_concrete';
        roadLabel = 'Lane Dash Marking';
      } else if (Math.abs(x) === 6) {
        roadBlock = 'gray_concrete';
        roadLabel = 'Curb Gutter Lane';
      }
      set(x, 0, z, roadBlock, 1, roadLabel);
    }
  }

  // ============================================================================
  // STEP 2: 4 Quadrant Grass Plots, 20 Streetlights, Traffic Signals & Hedges
  // ============================================================================
  fillBox(-37, 0, -34, -10, 0, -7, 'grass_block', 2, 'NW Luxury Estate Lot');
  fillBox(-37, 0, 7, -10, 0, 35, 'grass_block', 2, 'SW Residential Quarter Lot');
  fillBox(10, 0, -34, 41, 0, -7, 'grass_block', 2, 'NE Civic Park & Plaza Lot');
  fillBox(10, 0, 7, 41, 0, 35, 'grass_block', 2, 'SE Downtown Skyline Lot');

  // Helper for standard PDF streetlight: 4 Iron Bars -> Smooth Quartz -> Sea Lantern -> Smooth Quartz
  const placeStreetlight = (lx: number, lz: number) => {
    for (let y = 1; y <= 4; y++) set(lx, y, lz, 'iron_bars', 2, 'Streetlight Pole');
    set(lx, 5, lz, 'smooth_quartz', 2, 'Streetlight Collar');
    set(lx, 6, lz, 'sea_lantern', 2, 'Streetlight Lamp');
    set(lx, 7, lz, 'smooth_quartz', 2, 'Streetlight Cap');
  };

  // 12 Main Avenue Streetlights every 10 blocks
  for (const lz of [-30, -20, -10, 10, 20, 30]) {
    placeStreetlight(-8, lz);
    placeStreetlight(8, lz);
  }
  // 8 Cross Boulevard Streetlights
  for (const lx of [-30, -20, 20, 32]) {
    placeStreetlight(lx, -6);
    placeStreetlight(lx, 6);
  }

  // 4 Corner Traffic Signal Gantries framing the Central Crossroads
  for (const [sx, sz, armDx] of [
    [-8, -6, 1],
    [8, -6, -1],
    [-8, 6, 1],
    [8, 6, -1],
  ] as const) {
    for (let y = 1; y <= 6; y++) set(sx, y, sz, 'polished_deepslate', 2, 'Traffic Signal Post');
    for (let i = 1; i <= 4; i++) {
      set(sx + armDx * i, 6, sz, 'iron_bars', 2, 'Signal Cantilever Arm');
    }
    set(sx + armDx * 3, 5, sz, 'black_concrete', 2, 'Traffic Signal Housing');
    set(sx + armDx * 4, 5, sz, sz < 0 ? 'lime_concrete' : 'red_concrete', 2, 'Traffic Signal Light');
  }

  // 1-block Oak Leaf street hedges lining all 4 quadrants (with clean gates)
  for (let z = -33; z <= 34; z++) {
    if (z >= -7 && z <= 7) continue;
    const westGate =
      (z >= -28 && z <= -24) ||
      (z >= -15 && z <= -11) ||
      (z >= 11 && z <= 16) ||
      (z >= 22 && z <= 27);
    if (!westGate) set(-10, 1, z, 'oak_leaves', 2, 'West Avenue Hedge');

    const eastGate =
      (z >= -27 && z <= -23) ||
      (z >= -15 && z <= -11) ||
      (z >= 14 && z <= 20) ||
      (z >= 28 && z <= 32);
    if (!eastGate) set(10, 1, z, 'oak_leaves', 2, 'East Avenue Hedge');
  }
  for (let x = -36; x <= 40; x++) {
    if (x >= -10 && x <= 10) continue;
    const northGate =
      (x >= -30 && x <= -26) || (x >= -17 && x <= -13) || (x >= 16 && x <= 21) || (x >= 33 && x <= 37);
    if (!northGate) set(x, 1, -7, 'oak_leaves', 2, 'North Boulevard Hedge');

    const southGate =
      (x >= -32 && x <= -28) || (x >= -19 && x <= -15) || (x >= 17 && x <= 21) || (x >= 28 && x <= 30) || (x >= 34 && x <= 37);
    if (!southGate) set(x, 1, 7, 'oak_leaves', 2, 'South Boulevard Hedge');
  }

  // ============================================================================
  // STEP 3: Build A (Part 1) — Modern Pool Villa Base, Glowing Pool & Black Spine
  // Exact 15 W (X = -25..-11) × 13 D (Z = -32..-20) × 10 H
  // ============================================================================
  fillBox(-25, 1, -32, -11, 1, -20, 'black_concrete', 3, 'Villa Black Concrete Base');

  // Glowing Smooth Quartz & Sea Lantern Swimming Pool (X = -16..-12 × Z = -30..-22)
  for (let x = -17; x <= -11; x++) {
    for (let z = -31; z <= -21; z++) {
      const inWater = x >= -16 && x <= -12 && z >= -30 && z <= -22;
      if (inWater) {
        const isLight = (x === -15 || x === -13) && (z === -29 || z === -26 || z === -23);
        set(x, 0, z, isLight ? 'sea_lantern' : 'smooth_quartz', 3, 'Villa Pool Glowing Floor');
        set(x, 1, z, 'water_block', 3, 'Villa Swimming Pool');
      } else {
        set(x, 1, z, 'smooth_quartz', 3, 'Smooth Quartz Pool Coping');
      }
    }
  }

  // Glass pool deck rail + modern Glass Gate Door opening to the Main Avenue
  for (let z = -32; z <= -20; z++) {
    if (z === -26) continue;
    set(-11, 2, z, 'clear_glass', 3, 'Pool Glass Fence');
  }
  placeDoor(-11, 2, -26, 'glass_door', 'x', 3, 'Pool Deck Glass Gate');
  for (let x = -17; x <= -11; x++) {
    set(x, 2, -32, 'clear_glass', 3, 'Pool Glass Fence');
    set(x, 2, -20, 'clear_glass', 3, 'Pool Glass Fence');
  }
  fillBox(-10, 0, -27, -10, 0, -25, 'smooth_quartz', 3, 'Villa Avenue Walkway');

  // Center 5 × 5 Black Spine (X = -21..-17, Z = -31..-27, Y = 1..10)
  for (let y = 1; y <= 10; y++) {
    for (let x = -21; x <= -17; x++) {
      for (let z = -31; z <= -27; z++) {
        const onPerim = x === -21 || x === -17 || z === -31 || z === -27;
        if (y === 1 || y === 6 || y === 10) {
          set(x, y, z, 'black_concrete', 3, 'Villa Black Spine');
        } else if (onPerim) {
          const isTallGlass = (z === -31 || z === -27) && x >= -20 && x <= -18 && y >= 2 && y <= 9;
          const isGroundPass = x === -21 && z === -29 && (y === 2 || y === 3);
          const isUpperPass = x === -17 && z === -29 && (y === 7 || y === 8);
          if (isGroundPass || isUpperPass) continue;
          set(
            x,
            y,
            z,
            isTallGlass ? 'clear_glass' : 'black_concrete',
            3,
            isTallGlass ? 'Spine Feature Window' : 'Villa Black Spine'
          );
        }
      }
    }
  }
  // Real Glass interior door between spine & upper suite
  placeDoor(-17, 7, -29, 'glass_door', 'x', 3, 'Villa Upper Suite Glass Door');
  set(-19, 5, -29, 'sea_lantern', 3, 'Villa Spine Light');
  set(-19, 9, -29, 'sea_lantern', 3, 'Villa Upper Light');

  // ============================================================================
  // STEP 4: Build A (Part 2) — White Entrance Wing (Double Dark Oak Doors),
  // Cantilevered Upper Suite & West Pool Cabana
  // ============================================================================
  fillBox(-25, 1, -30, -22, 1, -22, 'oak_planks', 4, 'Villa Living Floor');
  fillBox(-25, 5, -30, -21, 5, -22, 'white_concrete', 4, 'Villa Lower Roof');
  for (let y = 2; y <= 4; y++) {
    for (let x = -25; x <= -21; x++) {
      for (let z = -30; z <= -22; z++) {
        const isEdge = x === -25 || z === -30 || z === -22;
        if (!isEdge) continue;
        if (x === -21 && z <= -27) continue;
        const isDoubleDoor = z === -30 && (x === -24 || x === -23) && (y === 2 || y === 3);
        const isSideWin = x === -25 && z >= -28 && z <= -24 && (y === 2 || y === 3);
        const isBackWin = z === -22 && x >= -24 && x <= -22 && (y === 2 || y === 3);
        if (isDoubleDoor) continue;
        set(
          x,
          y,
          z,
          isSideWin || isBackWin ? 'clear_glass' : 'white_concrete',
          4,
          isSideWin || isBackWin ? 'Villa Living Window' : 'Villa White Wall'
        );
      }
    }
  }
  // Real Double Dark Oak Doors + 2 Smooth Quartz entry steps + flanking Lanterns!
  placeDoor(-24, 2, -30, 'dark_oak_door', 'z', 4, 'Villa Double Dark Oak Door');
  placeDoor(-23, 2, -30, 'dark_oak_door', 'z', 4, 'Villa Double Dark Oak Door');
  fillBox(-24, 1, -32, -23, 1, -31, 'smooth_quartz', 4, 'Smooth Quartz Entry Steps');
  set(-25, 2, -31, 'lantern', 4, 'Villa Entry Lantern');
  set(-22, 2, -31, 'lantern', 4, 'Villa Entry Lantern');
  set(-23, 4, -26, 'sea_lantern', 4, 'Villa Living Ceiling Light');

  // Cantilevered Upper Box (9 × 7: X = -19..-11, Z = -28..-22, Y = 6..10)
  fillBox(-19, 6, -28, -11, 6, -22, 'white_concrete', 4, 'Cantilever Floor Slab');
  fillBox(-19, 10, -28, -11, 10, -22, 'white_concrete', 4, 'Cantilever Roof Slab');
  for (let y = 7; y <= 9; y++) {
    for (let z = -28; z <= -22; z++) {
      set(-11, y, z, 'white_concrete', 4, 'Cantilever Outer Frame');
      if (z >= -27 && z <= -23) set(-12, y, z, 'spruce_planks', 4, 'Warm Spruce Accent');
    }
    for (let x = -19; x <= -12; x++) {
      set(x, y, -22, 'white_concrete', 4, 'Cantilever Back Wall');
      if (x >= -17 && x <= -13) set(x, y, -23, 'spruce_planks', 4, 'Warm Spruce Accent');
    }
    for (let x = -17; x <= -12; x++) {
      set(x, y, -28, 'clear_glass', 4, 'Cantilever Panoramic Glass');
    }
  }
  // Real Glass Balcony Door opening onto the West roof terrace
  placeDoor(-21, 7, -25, 'glass_door', 'x', 4, 'Upper Terrace Glass Door');
  set(-15, 9, -25, 'sea_lantern', 4, 'Upper Suite Light');
  set(-15, 6, -25, 'sea_lantern', 4, 'Overhang Pool Downlight');

  // Private West Garden Cabana Pavilion (X = -35..-29, Z = -31..-23, Y = 1..5)
  fillBox(-35, 1, -31, -29, 1, -23, 'spruce_planks', 4, 'Cabana Timber Deck');
  fillBox(-35, 5, -31, -29, 5, -23, 'white_concrete', 4, 'Cabana Flat Roof');
  for (let y = 2; y <= 4; y++) {
    for (let x = -35; x <= -29; x++) {
      for (let z = -31; z <= -23; z++) {
        const edge = x === -35 || x === -29 || z === -31 || z === -23;
        if (!edge) continue;
        if (x === -29 && z === -27 && y <= 3) continue;
        const isWin = (z === -31 || z === -23) && x >= -33 && x <= -31 && y <= 3;
        set(x, y, z, isWin ? 'clear_glass' : 'white_concrete', 4, 'Pool Cabana Wall');
      }
    }
  }
  placeDoor(-29, 2, -27, 'spruce_door', 'x', 4, 'Pool Cabana Spruce Door');
  set(-32, 4, -27, 'lantern', 4, 'Cabana Lantern');
  // Garden path connecting Cabana to Villa
  fillBox(-28, 0, -27, -26, 0, -27, 'smooth_quartz', 4, 'Cabana Walk');

  // ============================================================================
  // STEP 5: Build A2 — Grand Steep-Roof Timber Resort Chalet & Reflective Pool
  // Inspired by Page 4 top photo: X = -35..-11, Z = -18..-8, Y = 1..15
  // ============================================================================
  // Elevated stone terrace & glowing reflective poolside courtyard (X = -20..-11)
  fillBox(-35, 1, -18, -11, 1, -8, 'stone_bricks', 5, 'Chalet Stone Terrace');
  for (let x = -19; x <= -12; x++) {
    for (let z = -17; z <= -9; z++) {
      const inCanal = x >= -18 && x <= -13 && z >= -16 && z <= -10;
      if (inCanal) {
        const isGlow = (x === -17 || x === -14) && (z === -15 || z === -13 || z === -11);
        set(x, 0, z, isGlow ? 'sea_lantern' : 'polished_deepslate', 5, 'Reflective Pool Bed');
        set(x, 1, z, 'water_block', 5, 'Chalet Reflecting Pool');
      } else {
        set(x, 1, z, 'spruce_planks', 5, 'Timber Pool Deck');
      }
    }
  }
  // Perimeter warm deck lanterns matching Page 4's glowing night waterfront
  for (const [lx, lz] of [
    [-19, -17],
    [-15, -17],
    [-12, -17],
    [-12, -13],
    [-12, -9],
    [-15, -9],
    [-19, -9],
  ]) {
    set(lx, 2, lz, 'lantern', 5, 'Perimeter Deck Lantern');
  }

  // Timber Chalet Main Ground Hall (X = -34..-21, Z = -17..-9, Y = 1..5)
  fillBox(-34, 1, -17, -21, 1, -9, 'oak_planks', 5, 'Chalet Warm Oak Floor');
  for (let y = 2; y <= 5; y++) {
    for (let x = -34; x <= -21; x++) {
      for (let z = -17; z <= -9; z++) {
        const onEdge = x === -34 || x === -21 || z === -17 || z === -9;
        if (!onEdge) continue;
        const isBeam =
          (x === -34 || x === -28 || x === -21) && (z === -17 || z === -9);
        const isPoolDoors = x === -21 && (z === -14 || z === -12) && (y === 2 || y === 3);
        const isBlvdDoor = z === -9 && x === -28 && (y === 2 || y === 3);
        if (isPoolDoors || isBlvdDoor) continue;
        const isPanoramic =
          (x === -21 && z >= -16 && z <= -10 && y >= 2 && y <= 4) ||
          ((z === -17 || z === -9) && x >= -32 && x <= -23 && x !== -28 && (y === 3 || y === 4));
        set(
          x,
          y,
          z,
          isBeam ? 'oak_log' : isPanoramic ? 'clear_glass' : 'spruce_planks',
          5,
          isBeam ? 'Exposed Oak Timber Beam' : isPanoramic ? 'Chalet Panoramic Window' : 'Spruce Timber Wall'
        );
      }
    }
  }
  // Real Chalet Spruce Doors (grand double pool doors + boulevard door)
  placeDoor(-21, 2, -14, 'spruce_door', 'x', 5, 'Chalet Poolside Spruce Door');
  placeDoor(-21, 2, -12, 'spruce_door', 'x', 5, 'Chalet Poolside Spruce Door');
  placeDoor(-28, 2, -9, 'spruce_door', 'z', 5, 'Chalet Boulevard Door');
  // Interior glowing chalet fireplace & warm loft light
  fillBox(-33, 2, -14, -32, 15, -12, 'stone_bricks', 5, 'Chalet Stone Chimney');
  set(-27, 4, -13, 'lantern', 5, 'Chalet Chandelier');
  set(-24, 4, -13, 'lantern', 5, 'Chalet Chandelier');

  // Dramatic Steep Tiered A-Frame / Gable Roof (Y = 6..13) with exposed ridge beams
  for (let step = 0; step <= 5; step++) {
    const ry = 6 + step;
    const zMin = -18 + step;
    const zMax = -8 - step;
    for (let x = -35; x <= -20; x++) {
      const isTrim = x === -35 || x === -20;
      set(x, ry, zMin, isTrim ? 'oak_log' : step % 2 === 0 ? 'spruce_planks' : 'oak_planks', 5, 'Steep Chalet Roof');
      set(x, ry, zMax, isTrim ? 'oak_log' : step % 2 === 0 ? 'spruce_planks' : 'oak_planks', 5, 'Steep Chalet Roof');
      // Seal gable ends cleanly with glazed loft windows on pool side (X = -21)
      if ((x === -34 || x === -21) && zMax > zMin + 1) {
        for (let gz = zMin + 1; gz <= zMax - 1; gz++) {
          const isLoftGlass = x === -21 && ry <= 10 && Math.abs(gz + 13) <= 2;
          set(x, ry, gz, isLoftGlass ? 'clear_glass' : 'birch_planks', 5, 'Chalet Gable Loft');
        }
      }
    }
  }
  // Heavy exposed Oak Log roof ridge beam capping Y = 12..13
  for (let x = -35; x <= -20; x++) {
    set(x, 12, -13, 'oak_log', 5, 'Exposed Roof Ridge Beam');
  }
  set(-20, 11, -13, 'lantern', 5, 'Gable Peak Lantern');

  // ============================================================================
  // STEP 6: Build B1 & B2 — Twin Narrow Urban Townhouses (Two 9 × 11 × 18 Homes)
  // Facing Main Avenue (+X): B1 at Z = +9..+17, B2 at Z = +20..+28, X = -22..-12
  // ============================================================================
  const buildTownhouse = (zStart: number, tag: string) => {
    const zMid = zStart + 4;
    const zEnd = zStart + 8;

    // Driveway apron & pedestrian entry walk to Main Avenue
    fillBox(-11, 0, zMid - 2, -10, 0, zEnd, 'stone_bricks', 6, `${tag} Driveway`);
    fillBox(-22, 1, zStart, -12, 1, zEnd, 'polished_deepslate', 6, `${tag} Base Slab`);
    for (const fy of [6, 10, 14]) {
      fillBox(-21, fy, zStart + 1, -13, fy, zEnd - 1, 'oak_planks', 6, `${tag} Floor`);
      set(-17, fy + 3, zMid, 'sea_lantern', 6, `${tag} Ceiling Light`);
    }
    fillBox(-22, 17, zStart, -12, 17, zEnd, 'polished_deepslate', 6, `${tag} Roof Deck`);

    // Exterior Deepslate Brick shell (Y = 2..17) + Black Concrete roof parapet (Y = 18)
    for (let y = 2; y <= 17; y++) {
      for (let x = -22; x <= -12; x++) {
        for (let z = zStart; z <= zEnd; z++) {
          const isFront = x === -12;
          const isBack = x === -22;
          const isSide = z === zStart || z === zEnd;
          if (!isFront && !isBack && !isSide) continue;

          // Ground garage opening (Z = zMid-2..zMid+1, 4 wide) + side Dark Oak Door (Z = zEnd-1)
          if (isFront && z >= zMid - 2 && z <= zMid + 1 && y >= 2 && y <= 5) continue;
          if (isFront && z === zEnd - 1 && (y === 2 || y === 3)) continue;

          // Recessed upper balcony glass openings
          if (
            isFront &&
            z >= zStart + 1 &&
            z <= zEnd - 1 &&
            ((y >= 7 && y <= 9) || (y >= 11 && y <= 13) || (y >= 15 && y <= 16))
          ) {
            continue;
          }

          const isSideWin = isSide && x >= -19 && x <= -15 && (y === 8 || y === 12 || y === 15);
          const isBackWin = isBack && Math.abs(z - zMid) <= 2 && (y === 3 || y === 8 || y === 12 || y === 15);
          set(
            x,
            y,
            z,
            isSideWin || isBackWin ? 'clear_glass' : 'polished_deepslate',
            6,
            isSideWin || isBackWin ? `${tag} Window` : `${tag} Deepslate Wall`
          );
        }
      }
    }

    // Black Concrete parapet crown (Y = 18) + Rooftop Glass Hatch Door
    for (let x = -22; x <= -12; x++) {
      for (let z = zStart; z <= zEnd; z++) {
        if (x === -22 || x === -12 || z === zStart || z === zEnd) {
          set(x, 18, z, 'black_concrete', 6, `${tag} Black Roof Trim`);
        }
      }
    }
    fillBox(-21, 18, zStart + 1, -18, 20, zStart + 3, 'black_concrete', 6, `${tag} Roof Stairwell`);
    placeDoor(-18, 18, zStart + 2, 'glass_door', 'x', 6, `${tag} Roof Terrace Door`);

    // Recessed slatted Spruce Garage Door (X = -13)
    for (let y = 2; y <= 5; y++) {
      for (let z = zMid - 2; z <= zMid + 1; z++) {
        set(-13, y, z, z % 2 === 0 ? 'spruce_planks' : 'oak_log', 6, `${tag} Slatted Garage`);
      }
    }
    // Real Ground-Floor Dark Oak Front Door right beside the garage!
    placeDoor(-12, 2, zEnd - 1, 'dark_oak_door', 'x', 6, `${tag} Dark Oak Front Door`);

    // 3 Stacked Notched Black Concrete Balcony Bands + Real Glass Balcony Doors!
    for (const bandY of [7, 11, 15]) {
      for (let y = bandY; y <= bandY + 1; y++) {
        for (let z = zStart + 1; z <= zEnd - 1; z++) {
          if (z === zEnd - 2) continue; // reserve for balcony Glass Door
          set(-13, y, z, 'clear_glass', 6, `${tag} Balcony Window`);
        }
      }
      placeDoor(-13, bandY, zEnd - 2, 'glass_door', 'x', 6, `${tag} Balcony Glass Door`);
      // 2-tall Black Concrete ribbon with signature 1-block notch on right side (zEnd)
      for (let z = zStart; z <= zEnd - 1; z++) {
        set(-11, bandY, z, 'black_concrete', 6, `${tag} Black Balcony Band`);
        set(-11, bandY + 1, z, 'black_concrete', 6, `${tag} Black Balcony Band`);
        set(-12, bandY, z, 'black_concrete', 6, `${tag} Balcony Floor`);
      }
      set(-12, bandY + 1, zStart + 1, 'oak_leaves', 6, `${tag} Balcony Planter`);
    }

    // Potted Oak Leaf bushes & End Rod lamps flanking front
    for (const bz of [zStart, zEnd]) {
      set(-11, 1, bz, 'polished_deepslate', 6, `${tag} Planter Pot`);
      set(-11, 2, bz, 'oak_leaves', 6, `${tag} Entry Bush`);
      set(-11, 3, bz, 'end_rod', 6, `${tag} Accent Lamp`);
    }
  };

  buildTownhouse(9, 'Townhouse North');
  buildTownhouse(20, 'Townhouse South');

  // ============================================================================
  // STEP 7: Build C — Cozy Wooden Cottage (11 × 9 × 10) in SW Quarter
  // X = -35..-25 (11 W: 5-wide porch -35..-31 + 6-wide cabin -30..-25), Z = +9..+17 (9 D)
  // ============================================================================
  fillBox(-31, 0, 7, -29, 0, 8, 'stone_bricks', 7, 'Cottage Boulevard Path');

  // 5 × 5 Spruce Porch Deck (X = -35..-31, Z = +10..+14, Y = 1..5)
  fillBox(-35, 1, 10, -31, 1, 14, 'spruce_planks', 7, 'Spruce Front Porch');
  for (const pz of [10, 14]) {
    for (let y = 2; y <= 4; y++) set(-35, y, pz, 'oak_log', 7, 'Porch Timber Post');
    for (let x = -34; x <= -31; x++) set(x, 2, pz, 'spruce_planks', 7, 'Porch Rail');
  }
  set(-35, 2, 11, 'spruce_planks', 7, 'Porch Rail');
  set(-35, 2, 13, 'spruce_planks', 7, 'Porch Rail');
  fillBox(-33, 5, 10, -31, 5, 14, 'spruce_planks', 7, 'Porch Canopy');
  fillBox(-35, 4, 10, -34, 4, 14, 'spruce_planks', 7, 'Porch Eaves');
  set(-35, 3, 11, 'lantern', 7, 'Porch Hanging Lantern');
  set(-35, 3, 13, 'lantern', 7, 'Porch Hanging Lantern');

  // Main 6 × 8 Cottage Cabin (X = -30..-25, Z = +9..+16, Y = 1..5)
  fillBox(-30, 1, 9, -25, 1, 16, 'oak_planks', 7, 'Cottage Oak Floor');
  for (let y = 2; y <= 5; y++) {
    for (let x = -30; x <= -25; x++) {
      for (let z = 9; z <= 16; z++) {
        const edge = x === -30 || x === -25 || z === 9 || z === 16;
        if (!edge) continue;
        const corner = (x === -30 || x === -25) && (z === 9 || z === 16);
        const isDoor = x === -30 && z === 12 && (y === 2 || y === 3);
        if (isDoor) continue;
        const isWin =
          (x === -30 && (z === 14 || z === 15) && (y === 3 || y === 4)) ||
          ((z === 9 || z === 16) && (x === -28 || x === -27) && (y === 3 || y === 4));
        set(
          x,
          y,
          z,
          corner ? 'oak_log' : isWin ? 'clear_glass' : (x + y + z) % 3 === 0 ? 'sand_block' : 'birch_planks',
          7,
          corner ? 'Cottage Corner Beam' : isWin ? 'Cottage 2×2 Window' : 'Birch & Sandstone Wall'
        );
      }
    }
  }
  // Real Spruce Front Door!
  placeDoor(-30, 2, 12, 'spruce_door', 'x', 7, 'Cottage Spruce Door');
  set(-27, 5, 12, 'lantern', 7, 'Cottage Interior Lantern');

  // Steep Watertight Gable Roof (Y = 6..10) + 2×2 Stone Brick Chimney
  for (let step = 0; step <= 4; step++) {
    const ry = 6 + step;
    const zMin = 8 + step;
    const zMax = 17 - step;
    for (let x = -31; x <= -24; x++) {
      set(x, ry, zMin, step % 2 === 0 ? 'spruce_planks' : 'oak_planks', 7, 'Cottage Gable Roof');
      set(x, ry, zMax, step % 2 === 0 ? 'spruce_planks' : 'oak_planks', 7, 'Cottage Gable Roof');
      if ((x === -30 || x === -25) && zMax > zMin + 1) {
        for (let gz = zMin + 1; gz <= zMax - 1; gz++) {
          set(x, ry, gz, 'birch_planks', 7, 'Cottage Gable End');
        }
      }
    }
  }
  for (let x = -31; x <= -24; x++) {
    set(x, 10, 12, 'spruce_planks', 7, 'Cottage Ridge Beam');
    set(x, 10, 13, 'spruce_planks', 7, 'Cottage Ridge Beam');
  }
  fillBox(-28, 1, 14, -27, 11, 15, 'stone_bricks', 7, '2×2 Stone Brick Chimney');

  // ============================================================================
  // STEP 8: Boutique Corner Bistro & Bakery Loft (11 × 11 × 9, X = -35..-25, Z = +21..+31)
  // ============================================================================
  fillBox(-35, 1, 21, -25, 1, 31, 'smooth_quartz', 8, 'Bistro Ground Tile');
  fillBox(-35, 5, 21, -25, 5, 31, 'oak_planks', 8, 'Bistro Loft Floor');
  fillBox(-35, 9, 21, -25, 9, 31, 'white_concrete', 8, 'Bistro Roof Slab');
  for (let y = 2; y <= 8; y++) {
    for (let x = -35; x <= -25; x++) {
      for (let z = 21; z <= 31; z++) {
        const edge = x === -35 || x === -25 || z === 21 || z === 31;
        if (!edge || y === 5) continue;
        const corner = (x === -35 || x === -25) && (z === 21 || z === 31);
        const isEastDoors = x === -25 && (z === 25 || z === 26) && (y === 2 || y === 3);
        const isNorthDoor = z === 21 && x === -30 && (y === 2 || y === 3);
        const isLoftDoor = x === -25 && z === 26 && (y === 6 || y === 7);
        if (isEastDoors || isNorthDoor || isLoftDoor) continue;
        const isShopWin =
          y <= 4 &&
          ((x === -25 && z >= 22 && z <= 30) || (z === 21 && x >= -34 && x <= -26));
        const isLoftWin =
          y >= 6 && y <= 8 &&
          ((x === -25 && z >= 23 && z <= 29) || (z === 21 && x >= -33 && x <= -27));
        set(
          x,
          y,
          z,
          corner ? 'black_concrete' : isShopWin || isLoftWin ? 'clear_glass' : y <= 4 ? 'stone_bricks' : 'white_concrete',
          8,
          'Corner Bistro Facade'
        );
      }
    }
  }
  // Real Bistro Double Glass Doors, North Dark Oak Patio Door & Loft Balcony Door!
  placeDoor(-25, 2, 25, 'glass_door', 'x', 8, 'Bistro Double Glass Door');
  placeDoor(-25, 2, 26, 'glass_door', 'x', 8, 'Bistro Double Glass Door');
  placeDoor(-30, 2, 21, 'dark_oak_door', 'z', 8, 'Bistro Patio Dark Oak Door');
  placeDoor(-25, 6, 26, 'glass_door', 'x', 8, 'Bistro Loft Glass Door');

  // Striped Red/White Parisian Shop Awning + Espresso Bar + Rooftop Parapet
  for (let z = 22; z <= 30; z++) {
    set(-24, 4, z, z % 2 === 0 ? 'red_concrete' : 'white_concrete', 8, 'Bistro Striped Awning');
  }
  for (let x = -34; x <= -26; x++) {
    set(x, 4, 20, x % 2 === 0 ? 'red_concrete' : 'white_concrete', 8, 'Bistro Striped Awning');
  }
  // Espresso bar counter & bookshelves inside café
  fillBox(-33, 2, 24, -32, 2, 28, 'spruce_planks', 8, 'Espresso Counter');
  fillBox(-34, 2, 24, -34, 4, 28, 'bookshelf', 8, 'Bakery Display Shelves');
  set(-30, 4, 26, 'sea_lantern', 8, 'Bistro Ceiling Light');
  set(-30, 8, 26, 'sea_lantern', 8, 'Loft Ceiling Light');
  // Rooftop safety glass parapet & garden pots
  for (let x = -35; x <= -25; x++) {
    set(x, 10, 21, 'white_glass', 8, 'Bistro Roof Rail');
    set(x, 10, 31, 'white_glass', 8, 'Bistro Roof Rail');
  }
  for (let z = 22; z <= 30; z++) {
    set(-35, 10, z, 'white_glass', 8, 'Bistro Roof Rail');
    set(-25, 10, z, 'white_glass', 8, 'Bistro Roof Rail');
  }
  set(-24, 3, 24, 'lantern', 8, 'Bistro Entry Lantern');
  set(-24, 3, 27, 'lantern', 8, 'Bistro Entry Lantern');

  // ============================================================================
  // STEP 9: Build D1 (Part 1) — Grand Skyscraper LUXURY GROUND LOBBY (Y = 1..5)
  // Verified 17 × 17 Lot (X = +11..+27, Z = +9..+25), 15 × 15 Core (+12..+26, +10..+24)
  // ============================================================================
  // 9A. Geometric Marble & Deepslate Lobby Floor + Crimson Welcome Runners (Y = 1)
  for (let x = 11; x <= 27; x++) {
    for (let z = 9; z <= 25; z++) {
      const isOuterPlinth = x === 11 || x === 27 || z === 9 || z === 25;
      const isInlayRing = x === 14 || x === 24 || z === 12 || z === 22;
      const isWestRunner = x >= 11 && x <= 16 && z >= 16 && z <= 18;
      const isNorthRunner = z >= 9 && z <= 14 && x >= 18 && x <= 20;
      let floorBlk = (x + z) % 2 === 0 ? 'smooth_quartz' : 'light_gray_concrete';
      if (isOuterPlinth) {
        floorBlk = (x + z) % 4 === 0 ? 'sea_lantern' : 'white_concrete';
      } else if (isWestRunner || isNorthRunner) {
        floorBlk = x === 19 || z === 17 ? 'red_wool' : 'gold_block';
      } else if (isInlayRing && x >= 14 && x <= 24 && z >= 12 && z <= 22) {
        floorBlk = 'polished_deepslate';
      }
      set(x, 1, z, floorBlk, 9, 'Grand Lobby Marble Floor');
    }
  }

  // Helper for Tower D1 structural core (4 corner 2×2 Black Concrete columns + 15×15 Curtain Wall + 5×5 Glass Elevator)
  const buildTowerD1CoreLayer = (
    y: number,
    stepId: number,
    opts: { isLobby?: boolean; isMezz?: boolean; isSkybridgeFloor?: boolean } = {}
  ) => {
    const corners: [number, number][] = [
      [12, 10],
      [25, 10],
      [12, 23],
      [25, 23],
    ];
    for (const [cx, cz] of corners) {
      for (let dx = 0; dx <= 1; dx++) {
        for (let dz = 0; dz <= 1; dz++) {
          set(cx + dx, y, cz + dz, 'black_concrete', stepId, '2×2 Black Corner Column');
        }
      }
    }

    // North (Z = 10) & South (Z = 24) curtain walls
    for (let x = 14; x <= 24; x++) {
      const isMullion = x === 17 || x === 21;
      const isNorthLobbyPortal = opts.isLobby && x >= 18 && x <= 20 && y >= 2 && y <= 4;
      const isSouthBalcDoor = !opts.isLobby && !opts.isMezz && x === 19 && (y % 5 === 2 || y % 5 === 3);
      if (!isNorthLobbyPortal) {
        set(x, y, 10, isMullion ? 'black_concrete' : 'clear_glass', stepId, 'Tower Curtain Wall');
      }
      if (!isSouthBalcDoor) {
        set(x, y, 24, isMullion ? 'black_concrete' : 'clear_glass', stepId, 'Tower Curtain Wall');
      }
    }

    // West (X = 12) & East (X = 26) curtain walls
    for (let z = 12; z <= 22; z++) {
      const isMullion = z === 15 || z === 19;
      const isWestLobbyPortal = opts.isLobby && z >= 16 && z <= 18 && y >= 2 && y <= 4;
      const isWestBalcDoor = !opts.isLobby && !opts.isMezz && z === 17 && (y % 5 === 2 || y % 5 === 3);
      const isMezzBalcDoor = opts.isMezz && z === 17 && (y === 7 || y === 8);
      const isSkybridgeOpening = opts.isSkybridgeFloor && z >= 16 && z <= 18 && y >= 27 && y <= 29;
      if (!isWestLobbyPortal && !isWestBalcDoor && !isMezzBalcDoor) {
        set(12, y, z, isMullion ? 'black_concrete' : 'clear_glass', stepId, 'Tower Curtain Wall');
      }
      if (!isSkybridgeOpening) {
        set(26, y, z, isMullion ? 'black_concrete' : 'clear_glass', stepId, 'Tower Curtain Wall');
      }
    }

    // Central 5 × 5 Black-Framed Glass Elevator Core (X = +17..+21, Z = +15..+19)
    for (let x = 17; x <= 21; x++) {
      for (let z = 15; z <= 19; z++) {
        const onShaft = x === 17 || x === 21 || z === 15 || z === 19;
        if (!onShaft) continue;
        const isCorner = (x === 17 || x === 21) && (z === 15 || z === 19);
        const isDoorLevel = opts.isLobby
          ? y === 2 || y === 3
          : opts.isMezz
          ? y === 7 || y === 8
          : y % 5 === 2 || y % 5 === 3;
        const isWestElevDoor = x === 17 && z === 17 && isDoorLevel;
        const isEastElevDoor = opts.isLobby && x === 21 && z === 17 && isDoorLevel;
        if (isWestElevDoor || isEastElevDoor) continue;
        set(
          x,
          y,
          z,
          isCorner ? 'black_concrete' : 'clear_glass',
          stepId,
          '5×5 Glass Elevator Core'
        );
      }
    }
    // Rideable Vanilla Water Bubble Column inside Elevator Center
    set(19, y, 17, 'water_block', stepId, 'Bubble Column Water Elevator');
  };

  for (let y = 2; y <= 5; y++) {
    buildTowerD1CoreLayer(y, 9, { isLobby: true });
  }

  // 9B. Grand Double Glass Entrance Doors & Illuminated Porte-Cochère Marquee Canopies!
  // West Main Avenue Entrance (X = +12, Z = +16..+18)
  placeDoor(12, 2, 16, 'glass_door', 'x', 9, 'Grand Lobby Glass Door');
  set(12, 2, 17, 'black_concrete', 9, 'Revolving Portal Mullion');
  set(12, 3, 17, 'black_concrete', 9, 'Revolving Portal Mullion');
  set(12, 4, 16, 'clear_glass', 9, 'Lobby Transom Glass');
  set(12, 4, 17, 'clear_glass', 9, 'Lobby Transom Glass');
  set(12, 4, 18, 'clear_glass', 9, 'Lobby Transom Glass');
  placeDoor(12, 2, 18, 'glass_door', 'x', 9, 'Grand Lobby Glass Door');
  // West Porte-Cochère Canopy overhanging the sidewalk
  fillBox(10, 5, 15, 12, 5, 19, 'black_concrete', 9, 'West Porte-Cochère Canopy');
  set(10, 5, 16, 'sea_lantern', 9, 'Canopy Downlight');
  set(10, 5, 18, 'sea_lantern', 9, 'Canopy Downlight');
  set(11, 2, 15, 'polished_deepslate', 9, 'Lobby Entry Planter');
  set(11, 3, 15, 'cherry_leaves', 9, 'Lobby Entry Bonsai');
  set(11, 2, 19, 'polished_deepslate', 9, 'Lobby Entry Planter');
  set(11, 3, 19, 'cherry_leaves', 9, 'Lobby Entry Bonsai');

  // North Cross-Boulevard Entrance (Z = +10, X = +18..+20)
  placeDoor(18, 2, 10, 'glass_door', 'z', 9, 'Boulevard Lobby Glass Door');
  set(19, 2, 10, 'black_concrete', 9, 'Portal Mullion');
  set(19, 3, 10, 'black_concrete', 9, 'Portal Mullion');
  set(18, 4, 10, 'clear_glass', 9, 'Lobby Transom Glass');
  set(19, 4, 10, 'clear_glass', 9, 'Lobby Transom Glass');
  set(20, 4, 10, 'clear_glass', 9, 'Lobby Transom Glass');
  placeDoor(20, 2, 10, 'glass_door', 'z', 9, 'Boulevard Lobby Glass Door');
  fillBox(17, 5, 8, 21, 5, 10, 'black_concrete', 9, 'North Porte-Cochère Canopy');
  set(18, 5, 8, 'sea_lantern', 9, 'Canopy Downlight');
  set(20, 5, 8, 'sea_lantern', 9, 'Canopy Downlight');

  // Real Elevator Glass Doors (West & East sides of 5×5 Core)
  placeDoor(17, 2, 17, 'glass_door', 'x', 9, 'Elevator Lobby Glass Door');
  placeDoor(21, 2, 17, 'glass_door', 'x', 9, 'Elevator Concierge Glass Door');

  // 9C. Rich Ground Lobby Furnishings: Grand Reception Desk, Designer Lounges, Planters & Floating Stairs!
  // Concierge & Reception Desk along East side (X = 23..25, Z = 15..19)
  for (let z = 15; z <= 19; z++) {
    set(23, 2, z, z === 17 ? 'spruce_planks' : 'smooth_quartz', 9, 'Grand Reception Counter');
  }
  set(23, 3, 15, 'lantern', 9, 'Concierge Desk Lamp');
  set(23, 3, 19, 'lantern', 9, 'Concierge Desk Lamp');
  // Gold architectural crest & bookshelf backdrop behind concierge
  for (let z = 16; z <= 18; z++) {
    set(25, 2, z, 'bookshelf', 9, 'Concierge Archive Wall');
    set(25, 3, z, 'bookshelf', 9, 'Concierge Archive Wall');
    set(25, 4, z, 'gold_block', 9, 'Hotel Gold Crest');
  }

  // NW & SW Designer Lobby Lounge Seating Pods (Sofas, Oak Coffee Tables, Bamboo Planters, End Rod Lamps)
  // SW Lounge (X = 14..16, Z = 20..22)
  set(14, 2, 21, 'white_wool', 9, 'Designer Lounge Sofa');
  set(14, 2, 22, 'white_wool', 9, 'Designer Lounge Sofa');
  set(15, 2, 22, 'white_wool', 9, 'Designer Lounge Sofa');
  set(16, 2, 21, 'oak_planks', 9, 'Oak Coffee Table');
  set(14, 2, 20, 'end_rod', 9, 'Modern Floor Lamp');
  set(14, 3, 20, 'end_rod', 9, 'Modern Floor Lamp');
  // Indoor Lobby Bamboo & Leaf Atrium Planters in all 4 lobby quadrants
  for (const [px, pz] of [
    [14, 12],
    [24, 12],
    [24, 22],
  ]) {
    set(px, 2, pz, 'polished_deepslate', 9, 'Atrium Planter Box');
    set(px, 3, pz, 'bamboo_block', 9, 'Indoor Atrium Bamboo');
    set(px, 4, pz, 'oak_leaves', 9, 'Indoor Atrium Foliage');
  }
  // North Waiting Bench & Display
  set(15, 2, 12, 'white_wool', 9, 'Lobby Lounge Sofa');
  set(16, 2, 12, 'white_wool', 9, 'Lobby Lounge Sofa');
  set(15, 2, 13, 'oak_planks', 9, 'Lobby Coffee Table');

  // Floating White Smooth Quartz Spiral Stairs ascending around the 5×5 Elevator Core (Y = 2..5)
  set(17, 2, 14, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(18, 2, 14, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(19, 3, 14, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(20, 3, 14, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(21, 4, 14, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(22, 4, 15, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(22, 5, 16, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');
  set(22, 5, 17, 'smooth_quartz', 9, 'Floating Quartz Spiral Stair');

  // ============================================================================
  // STEP 10: Build D1 (Part 2) — DOUBLE-HEIGHT UPPER ATRIUM MEZZANINE (Y = 6..10)
  // Directly matches Page 4 bottom-right: recessed Sea Lantern ceiling medallions,
  // glass balustrades overlooking the lobby, mezzanine lounge & continuing spiral stairs!
  // ============================================================================
  // 10A. Wrap-Around Mezzanine Gallery Deck (Y = 6) leaving NW & North double-height atrium OPEN!
  for (let x = 11; x <= 27; x++) {
    for (let z = 9; z <= 25; z++) {
      const isOuterBalcony = x === 11 || x === 27 || z === 9 || z === 25;
      const inElevator = x >= 18 && x <= 20 && z >= 16 && z <= 18;
      // Leave sweeping double-height Atrium Void over the front West/North lobby (X = 13..16, Z = 11..19 and X = 17..22, Z = 11..13)
      const inAtriumVoid =
        (x >= 13 && x <= 16 && z >= 11 && z <= 19) ||
        (x >= 17 && x <= 23 && z >= 11 && z <= 13);
      if (inElevator || inAtriumVoid) continue;
      const isMezzInterior = x >= 13 && x <= 25 && z >= 11 && z <= 23;
      set(
        x,
        6,
        z,
        isOuterBalcony ? 'white_concrete' : isMezzInterior ? 'smooth_quartz' : 'white_concrete',
        10,
        'Upper Atrium Mezzanine Deck'
      );
    }
  }
  set(19, 6, 17, 'water_block', 10, 'Bubble Column Water Elevator');

  // Outer White Stained Glass balcony rail (Y = 7)
  for (let x = 11; x <= 27; x++) {
    set(x, 7, 9, 'white_glass', 10, 'Mezzanine Balcony Rail');
    set(x, 7, 25, 'white_glass', 10, 'Mezzanine Balcony Rail');
  }
  for (let z = 10; z <= 24; z++) {
    set(11, 7, z, 'white_glass', 10, 'Mezzanine Balcony Rail');
    set(27, 7, z, 'white_glass', 10, 'Mezzanine Balcony Rail');
  }

  // Interior Clear Glass Mezzanine Balustrades overlooking the Ground Lobby!
  for (let x = 13; x <= 21; x++) {
    set(x, 7, 20, 'clear_glass', 10, 'Mezzanine Atrium Glass Railing');
  }
  for (let z = 14; z <= 20; z++) {
    set(22, 7, z, 'clear_glass', 10, 'Mezzanine Atrium Glass Railing');
  }
  for (let x = 22; x <= 24; x++) {
    set(x, 7, 14, 'clear_glass', 10, 'Mezzanine Atrium Glass Railing');
  }

  // Build Mezzanine outer glass walls & elevator shaft (Y = 7..10)
  for (let y = 7; y <= 10; y++) {
    buildTowerD1CoreLayer(y, 10, { isMezz: true });
  }
  // Mezzanine Elevator Glass Door + Balcony Terrace Glass Door
  placeDoor(17, 7, 17, 'glass_door', 'x', 10, 'Mezzanine Elevator Glass Door');
  placeDoor(12, 7, 17, 'glass_door', 'x', 10, 'Mezzanine Balcony Glass Door');

  // Mezzanine Library Alcove & Sky-Lounge Furniture (Y = 7..8)
  for (let x = 15; x <= 19; x++) {
    set(x, 7, 23, 'bookshelf', 10, 'Mezzanine Library Wall');
    set(x, 8, 23, 'bookshelf', 10, 'Mezzanine Library Wall');
  }
  set(23, 7, 21, 'white_wool', 10, 'Mezzanine Lounge Chair');
  set(24, 7, 21, 'oak_planks', 10, 'Mezzanine Coffee Table');
  set(24, 7, 22, 'white_wool', 10, 'Mezzanine Lounge Chair');
  set(14, 7, 22, 'polished_deepslate', 10, 'Mezzanine Planter');
  set(14, 8, 22, 'cherry_leaves', 10, 'Mezzanine Cherry Bonsai');

  // Spiral Floating White Quartz Stairs continuing up from Mezzanine (Y = 7..10)
  set(18, 7, 20, 'smooth_quartz', 10, 'Floating Mezzanine Stair');
  set(19, 8, 20, 'smooth_quartz', 10, 'Floating Mezzanine Stair');
  set(20, 9, 20, 'smooth_quartz', 10, 'Floating Mezzanine Stair');
  set(21, 10, 20, 'smooth_quartz', 10, 'Floating Mezzanine Stair');

  // ICONIC RECESSED SEA LANTERN CEILING MEDALLIONS (Y = 10) — Straight from Page 4!
  const medallionCenters: [number, number][] = [
    [15, 13],
    [23, 13],
    [15, 21],
    [23, 21],
  ];
  for (const [mx, mz] of medallionCenters) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const isCenter = Math.abs(dx) + Math.abs(dz) <= 1;
        set(
          mx + dx,
          10,
          mz + dz,
          isCenter ? 'sea_lantern' : 'smooth_quartz',
          10,
          'Recessed Sea Lantern Ceiling Medallion'
        );
      }
    }
  }

  // Helper to stamp a complete 5-block Repeating Luxury Apartment Floor Module (baseY .. baseY + 4)
  const buildApartmentFloor = (
    baseY: number,
    stepId: number,
    floorNum: number,
    isSkybridgeFloor = false
  ) => {
    // Projecting 17×17 White Concrete Balcony Slab (Y = baseY)
    for (let x = 11; x <= 27; x++) {
      for (let z = 9; z <= 25; z++) {
        if (x >= 18 && x <= 20 && z >= 16 && z <= 18) continue; // elevator shaft void
        if (x === 22 && z >= 17 && z <= 19) continue; // stairwell void
        const isBalconyEdge = x === 11 || x === 27 || z === 9 || z === 25;
        const isInterior = x >= 13 && x <= 25 && z >= 11 && z <= 23;
        set(
          x,
          baseY,
          z,
          isBalconyEdge ? 'white_concrete' : isInterior ? 'oak_planks' : 'white_concrete',
          stepId,
          `Floor ${floorNum} Slab & Balcony`
        );
      }
    }
    set(19, baseY, 17, 'water_block', stepId, 'Bubble Column Water Elevator');

    // Outer 17×17 White Stained Glass Balcony Safety Railings (Y = baseY + 1)
    for (let x = 11; x <= 27; x++) {
      set(x, baseY + 1, 9, 'white_glass', stepId, `Floor ${floorNum} Balcony Glass Rail`);
      set(x, baseY + 1, 25, 'white_glass', stepId, `Floor ${floorNum} Balcony Glass Rail`);
    }
    for (let z = 10; z <= 24; z++) {
      set(11, baseY + 1, z, 'white_glass', stepId, `Floor ${floorNum} Balcony Glass Rail`);
      if (!(isSkybridgeFloor && z >= 16 && z <= 18)) {
        set(27, baseY + 1, z, 'white_glass', stepId, `Floor ${floorNum} Balcony Glass Rail`);
      }
    }

    // 4-block walls, 2×2 Black Concrete columns & 5×5 Glass Elevator Core
    for (let dy = 1; dy <= 4; dy++) {
      buildTowerD1CoreLayer(baseY + dy, stepId, { isSkybridgeFloor });
    }

    // Real Doors on EVERY Apartment Floor: Elevator Glass Door + 2 Balcony Glass Doors + Interior Suite Dark Oak Door!
    placeDoor(17, baseY + 1, 17, 'glass_door', 'x', stepId, `Floor ${floorNum} Elevator Door`);
    placeDoor(12, baseY + 1, 17, 'glass_door', 'x', stepId, `Floor ${floorNum} West Balcony Door`);
    placeDoor(19, baseY + 1, 24, 'glass_door', 'z', stepId, `Floor ${floorNum} South Balcony Door`);
    // Interior suite partition + Dark Oak Suite Door
    for (let y = baseY + 1; y <= baseY + 3; y++) {
      for (let z = 11; z <= 14; z++) {
        if (z === 13 && y <= baseY + 2) continue;
        set(19, y, z, 'white_concrete', stepId, `Floor ${floorNum} Suite Wall`);
      }
    }
    placeDoor(19, baseY + 1, 13, 'dark_oak_door', 'x', stepId, `Floor ${floorNum} Suite Dark Oak Door`);

    // Floating White Quartz Spiral Stairs
    set(18, baseY + 1, 14, 'smooth_quartz', stepId, 'Floating Quartz Stair');
    set(20, baseY + 2, 14, 'smooth_quartz', stepId, 'Floating Quartz Stair');
    set(22, baseY + 3, 15, 'smooth_quartz', stepId, 'Floating Quartz Stair');
    set(22, baseY + 4, 17, 'smooth_quartz', stepId, 'Floating Quartz Stair');

    // Ceiling Sea Lanterns
    for (const [lx, lz] of [
      [15, 13],
      [23, 13],
      [15, 21],
      [23, 21],
    ]) {
      set(lx, baseY + 4, lz, 'sea_lantern', stepId, `Floor ${floorNum} Ceiling Sea Lantern`);
    }
  };

  // ============================================================================
  // STEP 11: Build D1 (Part 3) — Apartment Floors 1–4 (Y = 11..30)
  // ============================================================================
  buildApartmentFloor(11, 11, 1, false);
  buildApartmentFloor(16, 11, 2, false);
  buildApartmentFloor(21, 11, 3, false);
  buildApartmentFloor(26, 11, 4, true); // Skybridge connects into East wall at Y = 26..30!

  // ============================================================================
  // STEP 12: Build D1 (Part 4) — Upper Floors 5–8 & Rooftop Infinity Pool (Y = 31..55)
  // ============================================================================
  buildApartmentFloor(31, 12, 5, false);
  buildApartmentFloor(36, 12, 6, false);
  buildApartmentFloor(41, 12, 7, false);
  buildApartmentFloor(46, 12, 8, false);

  // Rooftop Terrace Slab at Y = 51 (17 × 17) with Glowing Skyline Infinity Pool!
  for (let x = 11; x <= 27; x++) {
    for (let z = 9; z <= 25; z++) {
      const isEdge = x === 11 || x === 27 || z === 9 || z === 25;
      const inSkyPool = x >= 13 && x <= 25 && z >= 21 && z <= 23;
      if (inSkyPool) {
        set(x, 50, z, (x + z) % 2 === 0 ? 'sea_lantern' : 'smooth_quartz', 12, 'Sky Pool Glowing Base');
        set(x, 51, z, 'water_block', 12, 'Rooftop Infinity Pool');
      } else {
        set(
          x,
          51,
          z,
          isEdge ? 'white_concrete' : (x + z) % 2 === 0 ? 'light_gray_concrete' : 'smooth_quartz',
          12,
          'Rooftop Terrace Deck'
        );
      }
    }
  }
  // Rooftop White Stained Glass Safety Parapet (Y = 52) & Corner Sea Lantern Beacons
  for (let x = 11; x <= 27; x++) {
    set(x, 52, 9, 'white_glass', 12, 'Rooftop Glass Parapet');
    set(x, 52, 25, 'white_glass', 12, 'Rooftop Glass Parapet');
  }
  for (let z = 10; z <= 24; z++) {
    set(11, 52, z, 'white_glass', 12, 'Rooftop Glass Parapet');
    set(27, 52, z, 'white_glass', 12, 'Rooftop Glass Parapet');
  }
  for (const [rx, rz] of [
    [11, 9],
    [27, 9],
    [11, 25],
    [27, 25],
  ]) {
    set(rx, 52, rz, 'sea_lantern', 12, 'Rooftop Corner Beacon');
  }

  // 5 × 5 Rooftop Penthouse Stairwell Enclosure + Glass Door + Broadcast Spire (Y = 52..55)
  for (let y = 52; y <= 54; y++) {
    for (let x = 17; x <= 21; x++) {
      for (let z = 15; z <= 19; z++) {
        const isWall = x === 17 || x === 21 || z === 15 || z === 19;
        if (y === 54) {
          set(x, y, z, 'white_concrete', 12, 'Penthouse Roof Cap');
        } else if (isWall) {
          if (x === 19 && z === 19 && y <= 53) continue; // Glass Door to Infinity Pool
          const isCorner = (x === 17 || x === 21) && (z === 15 || z === 19);
          set(x, y, z, isCorner ? 'black_concrete' : 'clear_glass', 12, 'Penthouse Stairwell');
        }
      }
    }
  }
  placeDoor(19, 52, 19, 'glass_door', 'z', 12, 'Penthouse Infinity Pool Glass Door');
  set(19, 55, 17, 'end_rod', 12, 'Skyscraper Spire Beacon');

  // ============================================================================
  // STEP 13: Build D2 — White Concrete Monolith Tower & Rooftop Helipad
  // Inspired by Page 2 foreground-right tower: X = +31..+41 (11 W), Z = +10..+24 (15 D), Y = 1..38
  // ============================================================================
  // Ground Marble Lobby (Y = 1..5)
  for (let x = 31; x <= 41; x++) {
    for (let z = 10; z <= 24; z++) {
      set(
        x,
        1,
        z,
        (x + z) % 2 === 0 ? 'smooth_quartz' : 'light_gray_concrete',
        13,
        'Monolith Lobby Floor'
      );
    }
  }
  // Lobby reception desk & ceiling lights
  fillBox(37, 2, 15, 37, 2, 19, 'spruce_planks', 13, 'Monolith Reception Desk');
  set(37, 3, 15, 'lantern', 13, 'Reception Lamp');
  set(37, 3, 19, 'lantern', 13, 'Reception Lamp');

  // Interior floor slabs (6 stories: Y = 6, 11, 16, 21, 26, 31) + Helipad Roof Deck (Y = 36)
  for (const fy of [6, 11, 16, 21, 26, 31]) {
    fillBox(32, fy, 11, 40, fy, 23, 'oak_planks', 13, 'Monolith Floor Slab');
    set(36, fy + 4, 17, 'sea_lantern', 13, 'Monolith Ceiling Light');
  }

  // Crisp White Concrete Monolith Exterior with recessed horizontal dark window slots (Page 2 signature!)
  for (let y = 2; y <= 36; y++) {
    for (let x = 31; x <= 41; x++) {
      for (let z = 10; z <= 24; z++) {
        const edge = x === 31 || x === 41 || z === 10 || z === 24;
        if (!edge) continue;

        // Ground lobby entrance doors (West sky-alley + North boulevard)
        if (x === 31 && (z === 16 || z === 18) && (y === 2 || y === 3)) continue;
        if (z === 10 && (x === 35 || x === 37) && (y === 2 || y === 3)) continue;
        // Skybridge connection opening on West wall at Y = 27..29
        if (x === 31 && z >= 16 && z <= 18 && y >= 27 && y <= 29) continue;

        const isLobbyGlass = y >= 2 && y <= 4 && ((x === 31 && z >= 12 && z <= 22) || (z === 10 && x >= 33 && x <= 39));
        // Iconic recessed vertical ribbon of dark window slots on West/East & North/South faces
        const isWinRow = y >= 7 && y <= 34 && (y % 5 === 2 || y % 5 === 3);
        const isWestEastSlot = (x === 31 || x === 41) && isWinRow && (z === 13 || z === 14 || z === 17 || z === 20 || z === 21);
        const isNorthSouthSlot = (z === 10 || z === 24) && isWinRow && (x === 34 || x === 36 || x === 38);

        if (isLobbyGlass || isWestEastSlot || isNorthSouthSlot) {
          set(x, y, z, 'clear_glass', 13, 'Monolith Window Slot');
        } else {
          set(x, y, z, y === 36 ? 'black_concrete' : 'white_concrete', 13, 'White Concrete Monolith Shell');
        }
      }
    }
  }
  // Real Double Glass Doors at both Monolith entrances!
  placeDoor(31, 2, 16, 'glass_door', 'x', 13, 'Monolith Alley Glass Door');
  placeDoor(31, 2, 18, 'glass_door', 'x', 13, 'Monolith Alley Glass Door');
  placeDoor(35, 2, 10, 'glass_door', 'z', 13, 'Monolith Boulevard Glass Door');
  placeDoor(37, 2, 10, 'glass_door', 'z', 13, 'Monolith Boulevard Glass Door');

  // Rooftop Helipad Deck (Y = 36) with crisp Yellow "H" marking + Rooftop Stairwell Door!
  for (let x = 32; x <= 40; x++) {
    for (let z = 11; z <= 23; z++) {
      const isHBar =
        ((x === 34 || x === 38) && z >= 15 && z <= 21) ||
        (z === 18 && x >= 34 && x <= 38);
      set(x, 36, z, isHBar ? 'yellow_concrete' : 'gray_concrete', 13, isHBar ? 'Helipad H Marking' : 'Rooftop Helipad Pad');
    }
  }
  for (const [hx, hz] of [
    [32, 11],
    [40, 11],
    [32, 23],
    [40, 23],
  ]) {
    set(hx, 37, hz, 'sea_lantern', 13, 'Helipad Perimeter Beacon');
  }
  // Rooftop stairwell access box at North end of helipad + Glass Door
  fillBox(34, 37, 11, 38, 39, 13, 'white_concrete', 13, 'Helipad Stairwell');
  placeDoor(36, 37, 13, 'glass_door', 'z', 13, 'Helipad Access Glass Door');

  // ============================================================================
  // STEP 14: Elevated Glass Skybridge (Y = 26..30) & South Metro Promenade
  // Connects Flagship Tower D1 (X = +27) to White Monolith Tower D2 (X = +31)!
  // ============================================================================
  for (let x = 27; x <= 31; x++) {
    for (let z = 15; z <= 19; z++) {
      const isRail = z === 15 || z === 19;
      // Structural Black Concrete floor & roof trusses + glowing Sea Lantern walkway
      set(
        x,
        26,
        z,
        isRail ? 'black_concrete' : z === 17 ? 'sea_lantern' : 'smooth_quartz',
        14,
        'Skybridge Floor Truss'
      );
      set(
        x,
        30,
        z,
        isRail ? 'black_concrete' : 'white_concrete',
        14,
        'Skybridge Roof Truss'
      );
      // Floor-to-ceiling Clear Glass panoramic walls
      if (isRail) {
        for (let y = 27; y <= 29; y++) {
          set(x, y, z, x === 29 && y === 28 ? 'black_concrete' : 'clear_glass', 14, 'Skybridge Panoramic Glass');
        }
      }
    }
  }
  // Real Double Glass Doors at BOTH ends of the Skybridge!
  placeDoor(27, 27, 16, 'glass_door', 'x', 14, 'Skybridge West Portal Door');
  placeDoor(27, 27, 18, 'glass_door', 'x', 14, 'Skybridge West Portal Door');
  placeDoor(31, 27, 16, 'glass_door', 'x', 14, 'Skybridge East Portal Door');
  placeDoor(31, 27, 18, 'glass_door', 'x', 14, 'Skybridge East Portal Door');

  // Pedestrian Sky-Alley Promenade running underneath the Skybridge (X = +28..+30, Z = +7..+34)
  fillBox(28, 0, 7, 30, 0, 34, 'stone_bricks', 14, 'Sky-Alley Promenade');
  // South Metro Plaza at base of Twin Towers (X = +11..+40, Z = +26..+34)
  for (let x = 11; x <= 40; x++) {
    for (let z = 26; z <= 33; z++) {
      if ((x >= 12 && x <= 16 && z >= 28 && z <= 32) || (x >= 33 && x <= 39 && z >= 28 && z <= 32)) {
        continue; // leave lush grass beds for South Tower Cherry Trees
      }
      set(
        x,
        0,
        z,
        (x + z) % 2 === 0 ? 'stone_bricks' : 'light_gray_concrete',
        14,
        'South Tower Plaza'
      );
    }
  }
  // Illuminated plaza benches & lantern posts under the Skybridge
  for (const lz of [11, 23, 29]) {
    set(28, 1, lz, 'diorite_wall', 14, 'Alley Lamp Post');
    set(28, 2, lz, 'lantern', 14, 'Alley Warm Lantern');
    set(30, 1, lz, 'diorite_wall', 14, 'Alley Lamp Post');
    set(30, 2, lz, 'lantern', 14, 'Alley Warm Lantern');
  }

  // ============================================================================
  // STEP 15: Build E (Part 1) — Twin Tiered Quartz Plaza Fountains & Glass Conservatory
  // NE Civic Plaza: X = +11..+40, Z = -33..-18
  // ============================================================================
  for (let x = 11; x <= 40; x++) {
    for (let z = -33; z <= -18; z++) {
      set(
        x,
        0,
        z,
        (x + z) % 2 === 0 ? 'light_gray_concrete' : 'stone_bricks',
        15,
        'Grand Civic Fountain Plaza'
      );
    }
  }

  // 15A. Main 11 × 11 Tiered Smooth Quartz Fountain centered at (X = +18, Z = -25)
  for (let x = 13; x <= 23; x++) {
    for (let z = -30; z <= -20; z++) {
      const isOuter = x === 13 || x === 23 || z === -30 || z === -20;
      if (isOuter) {
        set(x, 1, z, 'smooth_quartz', 15, '11×11 Fountain Rim');
      } else {
        set(x, 0, z, (x + z) % 2 === 0 ? 'sea_lantern' : 'smooth_quartz', 15, 'Fountain Glowing Base');
        set(x, 1, z, 'water_block', 15, 'Main Fountain Outer Water');
      }
    }
  }
  for (let x = 15; x <= 21; x++) {
    for (let z = -28; z <= -22; z++) {
      const isMid = x === 15 || x === 21 || z === -28 || z === -22;
      set(x, 1, z, 'smooth_quartz', 15, 'Middle Tier Plinth');
      set(x, 2, z, isMid ? 'smooth_quartz' : 'sea_lantern', 15, 'Middle Tier Glow');
      set(x, 3, z, isMid ? 'smooth_quartz' : 'water_block', 15, '7×7 Middle Basin');
    }
  }
  fillBox(17, 1, -26, 19, 4, -24, 'smooth_quartz', 15, '3×3 Center Spout Column');
  for (let x = 17; x <= 19; x++) {
    for (let z = -26; z <= -24; z++) {
      set(x, 5, z, x === 18 && z === -25 ? 'sea_lantern' : 'smooth_quartz', 15, 'Fountain Crown');
    }
  }
  set(18, 6, -25, 'sea_lantern', 15, 'Fountain Spout Lantern');
  set(18, 7, -25, 'water_block', 15, 'Fountain Top Water Source');
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    set(18 + dx, 6, -25 + dz, 'water_block', 15, 'Water Cascade');
    set(18 + dx * 2, 4, -25 + dz * 2, 'water_block', 15, 'Water Cascade');
  }

  // 15B. Companion 7 × 7 Reflecting Plaza Fountain centered at (X = +32, Z = -25)
  for (let x = 29; x <= 35; x++) {
    for (let z = -28; z <= -22; z++) {
      const isRim = x === 29 || x === 35 || z === -28 || z === -22;
      if (isRim) {
        set(x, 1, z, 'smooth_quartz', 15, 'Companion 7×7 Fountain Rim');
      } else {
        set(x, 0, z, (x + z) % 2 === 0 ? 'sea_lantern' : 'smooth_quartz', 15, 'Companion Fountain Floor');
        set(x, 1, z, 'water_block', 15, 'Companion Fountain Water');
      }
    }
  }
  fillBox(31, 1, -26, 33, 3, -24, 'smooth_quartz', 15, 'Companion Fountain Spout');
  set(32, 4, -25, 'sea_lantern', 15, 'Companion Spout Lantern');
  set(32, 5, -25, 'water_block', 15, 'Companion Fountain Cascade');

  // 15C. Modern Glass Conservatory Park Pavilion (9 × 7 × 7, X = +31..+39, Z = -16..-10)
  fillBox(31, 1, -16, 39, 1, -10, 'smooth_quartz', 15, 'Conservatory Floor');
  fillBox(31, 6, -16, 39, 6, -10, 'white_concrete', 15, 'Conservatory Roof Frame');
  fillBox(32, 6, -15, 38, 6, -11, 'clear_glass', 15, 'Conservatory Skylight');
  for (let y = 2; y <= 5; y++) {
    for (let x = 31; x <= 39; x++) {
      for (let z = -16; z <= -10; z++) {
        const edge = x === 31 || x === 39 || z === -16 || z === -10;
        if (!edge) continue;
        const corner = (x === 31 || x === 39) && (z === -16 || z === -10);
        const isWestDoors = x === 31 && (z === -14 || z === -12) && (y === 2 || y === 3);
        const isNorthDoor = z === -16 && x === 35 && (y === 2 || y === 3);
        if (isWestDoors || isNorthDoor) continue;
        set(
          x,
          y,
          z,
          corner ? 'black_concrete' : 'clear_glass',
          15,
          'Glass Conservatory Wall'
        );
      }
    }
  }
  placeDoor(31, 2, -14, 'glass_door', 'x', 15, 'Conservatory Park Glass Door');
  placeDoor(31, 2, -12, 'glass_door', 'x', 15, 'Conservatory Park Glass Door');
  placeDoor(35, 2, -16, 'glass_door', 'z', 15, 'Conservatory Plaza Glass Door');
  // Interior botanical planters & tea counter
  fillBox(36, 2, -14, 37, 2, -12, 'oak_planks', 15, 'Conservatory Tea Bar');
  set(35, 5, -13, 'lantern', 15, 'Conservatory Hanging Lantern');

  // ============================================================================
  // STEP 16: Build E (Part 2) — Cherry Blossom Park, Promenades, Petals & Final Lights
  // ============================================================================
  // Curved Stone Brick park promenades linking Avenue -> Twin Fountains -> Cherry Park -> Boulevard
  fillBox(10, 0, -26, 12, 0, -24, 'stone_bricks', 16, 'Plaza West Gate Walk');
  fillBox(17, 0, -17, 19, 0, -7, 'stone_bricks', 16, 'Cherry Park Promenade');
  fillBox(20, 0, -14, 30, 0, -12, 'stone_bricks', 16, 'Conservatory Garden Path');
  fillBox(34, 0, -9, 36, 0, -7, 'stone_bricks', 16, 'Conservatory Boulevard Walk');

  // 8 Sculpted Cherry Blossom & Oak Trees strictly within lot bounds (ZERO wall collisions!)
  addTree(13, -15, 5, 'cherry_leaves', 16, 'Cherry Blossom Tree');
  addTree(13, -10, 4, 'cherry_leaves', 16, 'Cherry Blossom Tree');
  addTree(24, -10, 5, 'cherry_leaves', 16, 'Cherry Blossom Tree');
  addTree(25, -16, 4, 'oak_leaves', 16, 'Park Oak Tree');
  addTree(38, -31, 5, 'cherry_leaves', 16, 'Plaza Corner Cherry Tree');
  // South Tower Garden Cherry & Oak trees
  addTree(14, 30, 5, 'cherry_leaves', 16, 'South Tower Cherry Tree');
  addTree(36, 30, 5, 'cherry_leaves', 16, 'Monolith Garden Cherry Tree');
  // West Residential Greenbelt Oak Tree between Cottage & Bistro
  addTree(-28, 19, 4, 'oak_leaves', 16, 'Residential Oak Tree');
  addTree(-33, -21, 4, 'cherry_leaves', 16, 'Villa Garden Cherry Tree');

  // Pink Petals & wildflowers under Cherry trees and gardens
  const petals: [number, number][] = [
    [12, -16],
    [14, -14],
    [12, -11],
    [15, -10],
    [22, -10],
    [25, -9],
    [23, -16],
    [27, -16],
    [28, -10],
    [13, 29],
    [15, 31],
    [35, 29],
    [37, 31],
    [-34, -20],
    [-31, -20],
    [-31, 19],
    [-26, 19],
    [-19, 31],
    [-15, 31],
  ];
  for (const [fx, fz] of petals) {
    set(fx, 1, fz, 'flower_patch', 16, 'Pink Petals & Wildflowers');
  }

  // Plaza Oak Plank benches facing both Twin Fountains
  for (const bz of [-27, -26, -24, -23]) {
    set(12, 1, bz, 'oak_planks', 16, 'Civic Plaza Bench');
    set(26, 1, bz, 'oak_planks', 16, 'Civic Plaza Bench');
    set(37, 1, bz, 'oak_planks', 16, 'Civic Plaza Bench');
  }

  // Warm Diorite Wall + Lantern park lamp posts along civic promenades
  for (const [lx, lz] of [
    [16, -16],
    [20, -16],
    [16, -9],
    [20, -9],
    [12, -31],
    [25, -31],
    [36, -31],
    [12, -19],
    [25, -19],
    [36, -19],
  ]) {
    set(lx, 1, lz, 'diorite_wall', 16, 'Park Lamp Post');
    set(lx, 2, lz, 'diorite_wall', 16, 'Park Lamp Post');
    set(lx, 3, lz, 'lantern', 16, 'Warm Park Lantern');
  }

  return Array.from(map.values());
}

export const MODERN_RESORT_CITY_CORRECTIONS: VanillaCorrection[] = [
  {
    draftText: 'Build D: 17×17 Slab + 1-Block Projecting Balcony Ledge',
    issue:
      'Adding a 1-block outward ledge around a 17×17 core expands the tower to 19×19, overflowing a standard 17×17 city lot onto the avenue.',
    vanillaFix:
      'Keep the outer White Concrete balcony edge at 17×17 and inset the 2×2 Black Concrete corner columns & glass curtain walls 1 block inward (15×15 core).',
    whereUsed: 'Steps 9–12 · Flagship Grand Skyscraper',
  },
  {
    draftText: 'Build D: Single-Height Lobby vs Double-Height Mezzanine Photos (Page 4)',
    issue:
      'Page 4 text mentions Y = 1–6 lobby, while the Page 4 interior screenshots show a 2-story glass atrium with an Upper Mezzanine and recessed Sea Lantern ceiling medallions.',
    vanillaFix:
      'Expanded Tower D1 into a full 2-story Luxury Atrium Lobby (Y = 1–5 ground concierge/lounges + Y = 6–10 Upper Mezzanine with glass balustrades and 4 recessed Sea Lantern ceiling medallions) plus 8 apartment floors and a Rooftop Infinity Pool.',
    whereUsed: 'Steps 9–12 · Flagship Grand Skyscraper',
  },
  {
    draftText: 'All Building Entrances, Balconies & Elevators Need Real Doors',
    issue:
      'Open doorways or solid plank blocks make buildings look unfinished and let mobs enter in Survival.',
    vanillaFix:
      'Placed flush 2-block-tall Dark Oak Doors, Spruce Doors, and Modern Glass/Iron Doors across every villa, chalet, townhouse, cottage, café, lobby portal, elevator shaft, apartment balcony, and skybridge entrance.',
    whereUsed: 'Steps 3–15 · All 9 City Buildings',
  },
  {
    draftText: 'Build A: Pool Dug 2 Blocks Down Into Ground',
    issue:
      'Digging 2 blocks below Y = 1 hits Bedrock on classic Superflat worlds and clips below layer Y = 0 in coordinate slicers.',
    vanillaFix:
      'Place the Smooth Quartz & Sea Lantern pool floor at Y = 0 and fill Water Sources flush with the Black Concrete deck at Y = 1 for bright underwater glow on every world type.',
    whereUsed: 'Steps 3 & 5 · Modern Pool Villa & Timber Chalet',
  },
  {
    draftText: 'Build A: 15 Wide Total with 5×5 Spine & 9×7 Cantilever Box',
    issue:
      'Placed side-by-side without overlap, 5 (left wing) + 5 (spine) + 9 (upper box) totals 19 blocks instead of 15.',
    vanillaFix:
      'Anchor the 9-wide cantilevered upper suite 2 blocks onto the 5×5 Black Spine so it overhangs 6 blocks over the pool and fits the exact 15×13 lot.',
    whereUsed: 'Steps 3–4 · Modern Pool Villa',
  },
  {
    draftText: 'Build E: Outward-Facing Smooth Quartz Stairs Holding Water',
    issue:
      'In Vanilla 1.20+, waterlogged stairs spill out of open sides unless their solid back faces outward—and corner waterlogging can leak onto the plaza.',
    vanillaFix:
      'Use solid Smooth Quartz Blocks for both the 11×11 main fountain and 7×7 companion fountain rims so water stays 100% contained over glowing Sea Lanterns.',
    whereUsed: 'Step 15 · Twin Tiered Plaza Fountains',
  },
];

export const MODERN_RESORT_CITY_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Grand Crossroads',
    title: '4-Way Crossroads: 19-Block Avenue & Cross Boulevard',
    subtitle:
      'Lay the massive 79×70 metropolis road grid: a 19-block 4-lane North-South avenue intersecting a 13-block East-West boulevard with crosswalks.',
    dimensions: '79 × 70 grid · Y 0',
    yRange: [0, 0],
    cameraPos: [0, 42, -56],
    cameraTarget: [2, 1, 0],
    blueprintId: 'city-master',
    kidJob: 'Stamp the crisp White Concrete lane dashes and 4-way zebra crosswalk stripes around the central crossroads!',
    symmetryTip: 'Center the Main Avenue median on X = 0 and the Cross Boulevard median on Z = 0 so all 4 quadrants align cleanly.',
    instructions: [
      {
        title: 'Pave 19-block Main Avenue',
        detail: 'Lay 3-block sidewalks (Stone Bricks + Yellow Concrete curb) flanking the 13-block Black Concrete 4-lane roadway.',
        coords: 'X -9..+9, Z -34..+35, Y 0',
      },
      {
        title: 'Intersect 13-block Cross Boulevard',
        detail: 'Run the East-West boulevard across the city with Yellow curbs, center lane markings, and 4-way zebra crosswalks.',
        coords: 'X -37..+41, Z -6..+6, Y 0',
      },
    ],
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Signals & Lots',
    title: '20 Streetlights, Traffic Gantries & 4 Quadrant Lots',
    subtitle:
      'Grade all 4 urban quadrants, erect 20 Sea Lantern avenue streetlights, build 4 overhead traffic signal gantries, and plant lot hedges.',
    dimensions: '79 × 70 blocks · Y 0–7',
    yRange: [0, 7],
    cameraPos: [-36, 28, -44],
    cameraTarget: [0, 3, 0],
    blueprintId: 'city-master',
    kidJob: 'Stack all 20 glowing Sea Lantern streetlights and place the red & lime traffic lights at the crossroads!',
    symmetryTip: 'Every streetlight stacks cleanly: 4 Iron Bars → Smooth Quartz → Sea Lantern → Smooth Quartz.',
    instructions: [
      {
        title: 'Grade 4 quadrants & Oak Leaf hedges',
        detail: 'Lay Grass Blocks in NW, SW, NE, and SE districts and line street edges with 1-block Oak Leaf hedges leaving gates open.',
        coords: '4 Quadrants, Y 0–1',
      },
      {
        title: 'Build 20 streetlights & 4 traffic signals',
        detail: 'Space streetlights every 10 blocks along both roads and hang cantilevered traffic signals at the central intersection.',
        coords: 'X ±8 & Z ±6, Y 1–7',
      },
    ],
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Villa Pool',
    title: 'Build A (Part 1): Modern Pool Villa Base & Spine',
    subtitle:
      'Build the 15×13 Black Concrete deck, glowing Sea Lantern swimming pool, glass fence with Glass Gate Door, and 2-story Black Spine.',
    dimensions: '15 × 13 blocks · Y 0–10',
    yRange: [0, 10],
    cameraPos: [-36, 15, -44],
    cameraTarget: [-18, 4, -26],
    blueprintId: 'pool-villa',
    kidJob: 'Line the swimming pool floor with glowing Sea Lanterns, fill it with Water, and fit the pool Glass Gate Door!',
    symmetryTip: 'Keep the 5×5 Black Spine at X = -21..-17 with floor-to-ceiling 3-wide glass front and back.',
    instructions: [
      {
        title: 'Build 15×13 deck, pool & Glass Gate',
        detail: 'Set Black Concrete base at Y = 1, glow-lined Smooth Quartz pool at Y = 0–1, Clear Glass rail, and a flush Glass Gate Door on X = -11.',
        coords: 'X -25..-11, Z -32..-20, Y 0–3',
      },
      {
        title: 'Raise 5×5 Black Spine & interior door',
        detail: 'Stack the 10-tall Black Spine with 3-wide glass panes and a Glass Door leading into the upper suite.',
        coords: 'X -21..-17, Z -31..-27, Y 1–10',
      },
    ],
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Villa & Cabana',
    title: 'Build A (Part 2): Double Doors, Cantilever Suite & Cabana',
    subtitle:
      'Add the White Wing with Double Dark Oak Doors, hang the 9×7 Spruce-lined cantilevered suite, and build the private West Pool Cabana.',
    dimensions: '25 × 13 estate · Y 1–10',
    yRange: [1, 10],
    cameraPos: [-6, 15, -43],
    cameraTarget: [-22, 6, -26],
    blueprintId: 'pool-villa',
    kidJob: 'Place the Double Dark Oak Doors with flanking Lanterns and add the Spruce Door to the garden Pool Cabana!',
    symmetryTip: 'Anchor the 9-wide cantilever 2 blocks onto the Black Spine so the villa stays strictly 15 blocks wide.',
    instructions: [
      {
        title: 'Frame White Wing & Double Dark Oak Doors',
        detail: 'Raise 4-tall White Concrete walls, Smooth Quartz entry steps, Double Dark Oak Doors, and warm entry Lanterns.',
        coords: 'X -25..-21, Z -30..-22, Y 1–5',
      },
      {
        title: 'Cantilever upper box & West Cabana',
        detail: 'Hang the 9×7 White/Spruce upper suite with Glass Balcony Door over the pool, and build the West Cabana with a Spruce Door.',
        coords: 'X -35..-11, Z -31..-22, Y 1–10',
      },
    ],
  },
  {
    id: 5,
    phase: 1,
    stageNumber: 5,
    shortLabel: 'Timber Chalet',
    title: 'Build A2: Steep-Roof Timber Resort Chalet & Pool',
    subtitle:
      'Construct the Page 4-inspired grand timber chalet with exposed Oak Log beams, steep gable roof, reflective canal pool, and double Spruce Doors.',
    dimensions: '25 × 11 estate · Y 1–15',
    yRange: [1, 15],
    cameraPos: [-6, 16, -24],
    cameraTarget: [-24, 6, -13],
    blueprintId: 'city-master',
    kidJob: 'Place the perimeter night Lanterns around the glowing reflective pool and fit the Double Spruce Chalet Doors!',
    symmetryTip: 'Align the heavy Oak Log ridge beam along Z = -13 and step both steep roof slopes evenly down to Y = 6.',
    instructions: [
      {
        title: 'Lay stone terrace & reflective pool',
        detail: 'Frame the glowing Sea Lantern canal pool in Spruce decking lined with warm Lanterns.',
        coords: 'X -35..-11, Z -18..-8, Y 0–2',
      },
      {
        title: 'Build timber hall, Spruce Doors & steep roof',
        detail: 'Frame panoramic glass walls with Oak Log beams, Double Spruce Doors facing the pool, boulevard Spruce Door, steep roof, and Stone Brick chimney.',
        coords: 'X -35..-20, Z -18..-8, Y 1–15',
      },
    ],
  },
  {
    id: 6,
    phase: 1,
    stageNumber: 6,
    shortLabel: 'Twin Townhouses',
    title: 'Build B1 & B2: Twin 18-Tall Urban Townhouses',
    subtitle:
      'Build two matching 9×11×18 Deepslate townhouses facing Main Avenue with slatted garages, Dark Oak front doors, and 3 Glass-Door balconies each.',
    dimensions: '11 × 20 row · Y 1–20',
    yRange: [1, 20],
    cameraPos: [2, 20, 4],
    cameraTarget: [-17, 9, 18],
    blueprintId: 'city-master',
    kidJob: 'Place the Dark Oak front doors, Glass balcony doors on all 3 floors, and End Rod entry lamps on both homes!',
    symmetryTip: 'Keep the 1-block notch on the south edge of every 2-tall Black Concrete balcony band and mirror both townhouses cleanly.',
    instructions: [
      {
        title: 'Raise twin Deepslate shells & garages',
        detail: 'Build both 9×11×18 shells with recessed Spruce slatted garages and dedicated Dark Oak Front Doors.',
        coords: 'X -22..-12, Z +9..+17 & +20..+28, Y 1–18',
      },
      {
        title: 'Attach notched balconies & Glass Doors',
        detail: 'Project 3 stacked Black Concrete balconies per townhouse with Glass Balcony Doors, Oak Leaf planters, and rooftop access doors.',
        coords: 'X -13..-11, Y 7–20',
      },
    ],
  },
  {
    id: 7,
    phase: 1,
    stageNumber: 7,
    shortLabel: 'Wood Cottage',
    title: 'Build C: Cozy Wooden Cottage & Stone Chimney',
    subtitle:
      'Add a warm Birch & Sandstone cottage with a 5×5 Spruce front porch, Spruce Door, steep watertight gable roof, and 2×2 chimney.',
    dimensions: '11 × 9 blocks · Y 1–11',
    yRange: [1, 11],
    cameraPos: [-46, 13, 2],
    cameraTarget: [-30, 5, 13],
    blueprintId: 'city-master',
    kidJob: 'Hang the glowing porch Lanterns, fit the rustic Spruce Door, and stack the 2×2 Stone Brick chimney!',
    symmetryTip: 'Seal both gable end triangles at X = -30 and X = -25 before capping the steep roof ridge at Y = 10.',
    instructions: [
      {
        title: 'Build 5×5 Spruce porch & Spruce Door',
        detail: 'Frame the raised porch deck with Oak Log posts, railings, sloped canopy, hanging Lanterns, and Spruce Front Door.',
        coords: 'X -35..-30, Z +10..+14, Y 1–5',
      },
      {
        title: 'Raise cabin walls, gable roof & chimney',
        detail: 'Build the 6×8 Birch/Sandstone cabin with 2×2 windows, step the gable roof to Y = 10, and run the 2×2 chimney to Y = 11.',
        coords: 'X -31..-24, Z +8..+17, Y 1–11',
      },
    ],
  },
  {
    id: 8,
    phase: 1,
    stageNumber: 8,
    shortLabel: 'Corner Bistro',
    title: 'Boutique Corner Bistro, Striped Awning & Loft',
    subtitle:
      'Complete the SW neighborhood with a lively 2-story corner café featuring Double Glass Doors, red-and-white awnings, espresso bar, and roof terrace.',
    dimensions: '11 × 11 blocks · Y 1–10',
    yRange: [1, 10],
    cameraPos: [-12, 13, 18],
    cameraTarget: [-30, 5, 26],
    blueprintId: 'city-master',
    kidJob: 'Alternate the bright Red & White Concrete café awnings and stock the indoor bakery Bookshelves!',
    symmetryTip: 'Pair Double Glass Doors on the East street face with a Dark Oak Patio Door on the North garden face.',
    instructions: [
      {
        title: 'Build café shell, doors & striped awning',
        detail: 'Frame ground-floor shop windows, Double Glass Doors, North Dark Oak Patio Door, and alternating Red/White awnings.',
        coords: 'X -35..-24, Z +20..+31, Y 1–5',
      },
      {
        title: 'Add espresso bar, upper loft & roof rail',
        detail: 'Furnish the Spruce espresso counter & Bookshelves, add the White Concrete loft with Glass Door, and cap with a White Glass parapet.',
        coords: 'X -35..-25, Z +21..+31, Y 2–10',
      },
    ],
  },
  {
    id: 9,
    phase: 2,
    stageNumber: 9,
    shortLabel: 'Grand Lobby',
    title: 'Build D1 (Part 1): Luxury Skyscraper Ground Lobby',
    subtitle:
      'Build a richly detailed grand hotel lobby: marble inlays, crimson runners, dual Porte-Cochère Double Glass Doors, concierge desk, lounges, and Glass Elevator.',
    dimensions: '17 × 17 lot · Y 1–5',
    yRange: [1, 5],
    cameraPos: [4, 7, 17],
    cameraTarget: [19, 3, 17],
    blueprintId: 'tower-lobby',
    kidJob: 'Lay the red-and-gold welcome runners, place the designer lounge sofas & indoor Bamboo planters, and fit all Double Glass Doors!',
    symmetryTip: 'Use the "Lobby Interior" camera preset or fly inside with WASD to inspect the reception desk, lounges, and floating spiral stairs.',
    instructions: [
      {
        title: 'Tile marble inlays & dual Porte-Cochère portals',
        detail: 'Lay Smooth Quartz/Deepslate inlays with red/gold runners, 2×2 Black corner piers, and Double Glass Doors under West & North canopies.',
        coords: 'X +10..+27, Z +8..+25, Y 1–5',
      },
      {
        title: 'Furnish concierge, lounges, elevator & stairs',
        detail: 'Build the East Reception Desk with gold crest & Bookshelves, 2 lounge sofa zones, 5×5 Glass Elevator with Glass Doors, and floating Quartz spiral stairs.',
        coords: 'X +13..+25, Z +11..+23, Y 2–5',
      },
    ],
  },
  {
    id: 10,
    phase: 2,
    stageNumber: 10,
    shortLabel: 'Atrium Mezzanine',
    title: 'Build D1 (Part 2): Double-Height Mezzanine & Medallions',
    subtitle:
      'Recreate Page 4’s iconic Upper Atrium Mezzanine: open 2-story lobby void, Clear Glass balustrades, library lounge, and 4 recessed Sea Lantern ceiling medallions.',
    dimensions: '17 × 17 lot · Y 6–10',
    yRange: [6, 10],
    cameraPos: [14, 9, 13],
    cameraTarget: [21, 9, 19],
    blueprintId: 'tower-lobby',
    kidJob: 'Craft all 4 glowing 3×3 recessed Sea Lantern ceiling medallions high above the grand atrium!',
    symmetryTip: 'Leave the NW & North mezzanine floor open so you can look straight up from the ground lobby to the glowing ceiling medallions.',
    instructions: [
      {
        title: 'Build wrap-around mezzanine & glass railings',
        detail: 'Lay the East/South mezzanine gallery at Y = 6, line the atrium drop with Clear Glass balustrades, and add library bookshelves & Glass Doors.',
        coords: 'X +11..+27, Z +9..+25, Y 6–9',
      },
      {
        title: 'Install 4 recessed Sea Lantern ceiling medallions',
        detail: 'Frame four 3×3 Smooth Quartz & Sea Lantern medallions at Y = 10 and extend the floating Quartz spiral stairs up to Floor 1.',
        coords: 'Centers (15,13), (23,13), (15,21), (23,21), Y 10',
      },
    ],
  },
  {
    id: 11,
    phase: 2,
    stageNumber: 11,
    shortLabel: 'Tower Floors 1–4',
    title: 'Build D1 (Part 3): Luxury Apartment Floors 1–4',
    subtitle:
      'Stack 4 modular 5-block apartment stories with projecting 17×17 White Concrete balconies, White Glass railings, Balcony Glass Doors, and Dark Oak suite doors.',
    dimensions: '17 × 17 lot · Y 11–30',
    yRange: [11, 30],
    cameraPos: [-14, 26, -6],
    cameraTarget: [19, 20, 17],
    blueprintId: 'tower-lobby',
    kidJob: 'Place the White Stained Glass balcony railings and Balcony Glass Doors on every single apartment floor!',
    symmetryTip: 'Leave the East curtain wall open on Floor 4 (Y = 26–30, Z = 16–18) ready for the Elevated Glass Skybridge!',
    instructions: [
      {
        title: 'Stack 4 modular 5-block apartment floors',
        detail: 'Stamp 17×17 White Concrete slabs at Y = 11, 16, 21, and 26 with Oak Plank floors, White Glass railings, and 2×2 Black corner columns.',
        coords: 'X +11..+27, Z +9..+25, Y 11–30',
      },
      {
        title: 'Fit elevator, balcony & suite doors',
        detail: 'Place Glass Doors at every elevator stop and West/South balcony, plus interior Dark Oak Suite Doors and ceiling Sea Lanterns.',
        coords: 'Every Floor (Y 12, 17, 22, 27)',
      },
    ],
  },
  {
    id: 12,
    phase: 2,
    stageNumber: 12,
    shortLabel: 'Skyscraper Crown',
    title: 'Build D1 (Part 4): Upper Floors 5–8 & Rooftop Infinity Pool',
    subtitle:
      'Soar 4 more floors to Y = 55 and crown the flagship skyscraper with a glowing Rooftop Infinity Pool, glass parapet, penthouse Glass Door, and spire.',
    dimensions: '17 × 17 × 55 · Flagship Complete',
    yRange: [31, 55],
    cameraPos: [-18, 56, -8],
    cameraTarget: [19, 44, 17],
    blueprintId: 'tower-lobby',
    kidJob: 'Fill the glowing Rooftop Infinity Pool 51 blocks in the sky and cap the penthouse with the End Rod spire!',
    symmetryTip: 'Floors 5–8 start at Y = 31, 36, 41, and 46, landing the rooftop pool deck cleanly at Y = 51.',
    instructions: [
      {
        title: 'Complete upper apartment floors 5–8',
        detail: 'Repeat the 5-block modular apartment blueprint four more times from Y = 31 through Y = 50.',
        coords: 'X +11..+27, Z +9..+25, Y 31–50',
      },
      {
        title: 'Build Rooftop Infinity Pool & Penthouse',
        detail: 'Tile the terrace at Y = 51 with a Sea Lantern Infinity Pool, White Glass parapet, 5×5 Penthouse with Glass Door, and beacon spire.',
        coords: 'X +11..+27, Z +9..+25, Y 51–55',
      },
    ],
  },
  {
    id: 13,
    phase: 2,
    stageNumber: 13,
    shortLabel: 'Monolith Tower',
    title: 'Build D2: White Concrete Monolith Tower & Helipad',
    subtitle:
      'Raise Page 2’s iconic crisp White Concrete monolith beside the flagship tower with recessed window slots, Double Glass Lobby Doors, and a rooftop Helipad.',
    dimensions: '11 × 15 × 39 · Y 1–39',
    yRange: [1, 39],
    cameraPos: [62, 34, -8],
    cameraTarget: [36, 18, 17],
    blueprintId: 'city-master',
    kidJob: 'Paint the bright Yellow Concrete "H" on the rooftop Helipad and light all 4 corner landing beacons!',
    symmetryTip: 'Leave the West wall open at Y = 27–29 (Z = 16–18) directly aligned with Tower D1 Floor 4 for the Skybridge!',
    instructions: [
      {
        title: 'Build lobby, Double Glass Doors & White shell',
        detail: 'Tile the ground lobby with reception desk, fit Double Glass Doors on West & North faces, and raise the 36-tall White Concrete tower with recessed glass slots.',
        coords: 'X +31..+41, Z +10..+24, Y 1–36',
      },
      {
        title: 'Cap with Yellow "H" Helipad & access door',
        detail: 'Lay the Gray Concrete helipad at Y = 36 with Yellow "H" markings, Sea Lantern landing beacons, and a rooftop stairwell Glass Door.',
        coords: 'X +31..+41, Z +10..+24, Y 36–39',
      },
    ],
  },
  {
    id: 14,
    phase: 2,
    stageNumber: 14,
    shortLabel: 'Glass Skybridge',
    title: 'Elevated Glass Skybridge & South Metro Plaza',
    subtitle:
      'Link both skyscrapers 26 blocks in the sky with a panoramic Glass & Black Concrete Skybridge, Double Glass Doors at both ends, and a lit alley promenade below.',
    dimensions: 'Twin-Tower Link · Y 0–30',
    yRange: [0, 30],
    cameraPos: [29, 32, -8],
    cameraTarget: [29, 25, 17],
    blueprintId: 'city-master',
    kidJob: 'Run the glowing Sea Lantern walkway straight across the Glass Skybridge and fit all 4 Glass Portal Doors!',
    symmetryTip: 'Center the 5-wide Skybridge on Z = 17 spanning X = +27..+31 so both towers join flush.',
    instructions: [
      {
        title: 'Span the Elevated Glass Skybridge',
        detail: 'Connect Tower D1 and Tower D2 at Y = 26–30 with Black Concrete trusses, Sea Lantern walkway, Clear Glass walls, and Double Glass Doors at both portals.',
        coords: 'X +27..+31, Z +15..+19, Y 26–30',
      },
      {
        title: 'Pave Sky-Alley & South Metro Plaza',
        detail: 'Lay the Stone Brick pedestrian mall beneath the Skybridge and tile the South Tower Plaza with glowing Diorite Lantern posts.',
        coords: 'X +11..+40, Z +7..+34, Y 0–2',
      },
    ],
  },
  {
    id: 15,
    phase: 2,
    stageNumber: 15,
    shortLabel: 'Twin Fountains',
    title: 'Build E (Part 1): Twin Tiered Fountains & Glass Conservatory',
    subtitle:
      'Pave the grand NE Civic Plaza with the 11×11 main tiered fountain, a companion 7×7 reflecting fountain, and a sunlit Glass Conservatory Pavilion.',
    dimensions: '30 × 24 civic square · Y 0–7',
    yRange: [0, 7],
    cameraPos: [6, 20, -46],
    cameraTarget: [25, 3, -22],
    blueprintId: 'city-master',
    kidJob: 'Start the water cascades on both glowing Quartz fountains and fit the 3 Glass Doors on the sunlit Conservatory!',
    symmetryTip: 'Align both fountain centers along Z = -25 (Main 11×11 at X = +18, Companion 7×7 at X = +32).',
    instructions: [
      {
        title: 'Build 11×11 Main & 7×7 Companion Fountains',
        detail: 'Pave the civic plaza, stack the 3-tier 11×11 Smooth Quartz & Sea Lantern fountain, and pair it with a glowing 7×7 reflecting fountain.',
        coords: 'X +11..+40, Z -33..-18, Y 0–7',
      },
      {
        title: 'Construct Glass Conservatory Pavilion',
        detail: 'Build the 9×7 Black-framed Glass Conservatory with skylight roof, 3 flush Glass Doors, Oak tea bar, and hanging Lantern.',
        coords: 'X +31..+39, Z -16..-10, Y 1–6',
      },
    ],
  },
  {
    id: 16,
    phase: 2,
    stageNumber: 16,
    shortLabel: 'Cherry Park',
    title: 'Build E (Part 2): Cherry Blossom Park & Metropolis Polish',
    subtitle:
      'Plant 9 sculpted Cherry Blossom & Oak trees across the park and tower plazas, lay Stone Brick promenades, scatter Pink Petals, and light every walkway.',
    dimensions: '79 × 70 × 56 · Full Metropolis Complete',
    yRange: [0, 55],
    cameraPos: [-52, 48, -58],
    cameraTarget: [4, 14, 2],
    blueprintId: 'city-master',
    kidJob: 'Scatter Pink Petals beneath every Cherry Blossom tree and place the warm park Lanterns and Plaza Benches!',
    symmetryTip: 'Press F for Full Screen 3D and fly down the 4-way boulevard and straight through the Grand Skyscraper Atrium using WASD + Q/E!',
    instructions: [
      {
        title: 'Plant Cherry Blossom & Oak Parkland',
        detail: 'Grow 9 sculpted Cherry & Oak trees framing the Civic Plaza, Cherry Park, South Tower Gardens, and residential greenbelts.',
        coords: 'NE Park, SE Gardens & West Lots, Y 1–8',
      },
      {
        title: 'Finish promenades, benches, petals & lights',
        detail: 'Connect Stone Brick park paths, line the fountains with Oak Plank benches, scatter Pink Petals, and erect 10 glowing park Lantern posts.',
        coords: 'Full Metropolis, Y 0–3',
      },
    ],
  },
];

export const MODERN_RESORT_CITY_PROJECT: BuildProject = {
  id: 'modern-resort-city',
  projectNumber: '07',
  title: 'Modern Resort City',
  shortTitle: 'Modern Resort City',
  tagline:
    'Ambitious 4-quadrant Vanilla metropolis (9 buildings, 16 steps): 4-way crossroads, twin skyscrapers linked by a Glass Skybridge, 2-story Luxury Atrium Lobby, Timber Chalet, Pool Villa, Twin Townhouses, Bistro, Twin Fountains & Cherry Park — complete with flush 3D Doors.',
  difficulty: 'Masterpiece',
  mcVersion: 'Vanilla 1.20 / 1.21+',
  estimatedTime: '12–18 hrs · Grand Metropolis Challenge',
  dimensionsLabel: '79 × 70 × 56',
  footprintCenter: [2, 0],
  footprintRadius: 48,
  heroPalette: [
    'black_concrete',
    'white_concrete',
    'sea_lantern',
    'dark_oak_door',
    'cherry_leaves',
  ],
  phases: [
    { id: 1, title: 'Phase 1 · Crossroads, Villas, Chalet & Townhouse Quarter', stageRange: 'Steps 1–8' },
    { id: 2, title: 'Phase 2 · Twin Skyscrapers, Luxury Atrium, Skybridge & Park', stageRange: 'Steps 9–16' },
  ],
  steps: MODERN_RESORT_CITY_STEPS,
  cameraPresets: [
    { key: 'overview', label: 'Metropolis Aerial', pos: [-54, 48, -58], target: [4, 14, 2] },
    { key: 'avenue', label: '4-Way Avenue', pos: [0, 8, -44], target: [0, 10, 14] },
    { key: 'lobby', label: 'Lobby Interior', pos: [14, 4.2, 16], target: [23, 3.8, 17] },
    { key: 'mezzanine', label: 'Atrium Ceiling', pos: [15, 5.5, 13], target: [21, 10, 19] },
    { key: 'skybridge', label: 'Twin Towers', pos: [29, 34, -14], target: [27, 26, 17] },
    { key: 'estate', label: 'Villa & Chalet', pos: [-4, 18, -42], target: [-23, 6, -20] },
    { key: 'top', label: 'Master Plan', pos: [2, 108, -2], target: [2, 1, 0] },
  ],
  blueprints: [
    {
      id: 'city-master',
      label: 'Full Metropolis Grid',
      title: 'Modern Resort City — Master Metropolis Plan (79 × 70)',
      subtitle:
        'Slide Y from 0 to 55 to inspect all 4 urban quadrants, 9 buildings, doors, skybridge, and twin fountains.',
      mode: 'top-down',
      xRange: [-37, 41],
      zRange: [-34, 35],
      yRange: [0, 55],
      defaultY: 2,
      linkedStepId: 1,
      layerDescription: (y) => {
        if (y === 0) return 'Y = 0 · 4-Way Crossroads, Crosswalks, Pool Floors & Civic Plaza';
        if (y === 1) return 'Y = 1 · Hedges, Pools, Lobby Marble Inlays, Fountains & Terraces';
        if (y <= 5) return `Y = ${y} · Ground Stories, Doors, Lobby Reception/Lounges & Porch Canopies`;
        if (y <= 10) return `Y = ${y} · Upper Atrium Mezzanine, Sea Lantern Medallions, Villa Suite & Chalet Roof`;
        if (y <= 25) return `Y = ${y} · Twin Townhouses (to Y 20) & Twin Skyscraper Lower Floors`;
        if (y <= 30) return `Y = ${y} · Elevated Glass Skybridge (Y 26–30) Linking Both Skyscrapers`;
        if (y <= 39) return `Y = ${y} · Monolith Tower Rooftop Helipad (Y 36) & Flagship Floors`;
        return `Y = ${y} · Flagship Upper Stories, Rooftop Infinity Pool (Y 51) & Broadcast Spire`;
      },
    },
    {
      id: 'tower-lobby',
      label: 'Build D1 · Luxury Atrium',
      title: 'Build D1 — Flagship Skyscraper 2-Story Atrium & Floors (17 × 17 × 55)',
      subtitle:
        'Inspect the marble floor inlays, Double Glass Doors, concierge desk, lounges, Mezzanine void, and Sea Lantern medallions.',
      mode: 'top-down',
      xRange: [10, 27],
      zRange: [8, 25],
      yRange: [1, 55],
      defaultY: 2,
      linkedStepId: 9,
      layerDescription: (y) => {
        if (y === 1) return 'Y = 1 · Marble & Deepslate Lobby Inlays + Crimson & Gold Welcome Runners';
        if (y <= 5) return `Y = ${y} · Double Glass Doors, Concierge Desk, Lounges, 5×5 Glass Elevator & Spiral Stairs`;
        if (y === 6) return 'Y = 6 · Upper Atrium Mezzanine Deck (Open NW/North Double-Height Atrium Void)';
        if (y <= 9) return `Y = ${y} · Clear Glass Atrium Balustrades, Library Nook & Continuing Spiral Stairs`;
        if (y === 10) return 'Y = 10 · 4 Recessed 3×3 Sea Lantern Ceiling Medallions';
        if (y <= 50) {
          const fl = Math.floor((y - 11) / 5) + 1;
          return `Y = ${y} · Luxury Apartment Floor ${fl} (Balcony Glass Doors & Dark Oak Suite Door)`;
        }
        if (y === 51) return 'Y = 51 · Rooftop Terrace Deck & Glowing Skyline Infinity Pool';
        return `Y = ${y} · Rooftop White Glass Parapet, Penthouse Glass Door & Spire`;
      },
    },
    {
      id: 'pool-villa',
      label: 'Build A · Pool Villa',
      title: 'Build A — Modern Pool Villa & Cabana Blueprint (25 × 13 × 10)',
      subtitle:
        'Verify the Double Dark Oak Doors, Pool Glass Gate, 5×5 Black Spine, and cantilevered 9×7 upper suite.',
      mode: 'top-down',
      xRange: [-35, -11],
      zRange: [-32, -20],
      yRange: [0, 10],
      defaultY: 2,
      linkedStepId: 3,
      layerDescription: (y) => {
        if (y === 0) return 'Y = 0 · Smooth Quartz & Sea Lantern Underwater Pool Floor';
        if (y === 1) return 'Y = 1 · 15×13 Black Concrete Deck, Water Pool & Cabana Deck';
        if (y <= 5) return `Y = ${y} · Double Dark Oak Doors, Pool Glass Gate, Cabana Spruce Door & Black Spine`;
        if (y === 6) return 'Y = 6 · Cantilevered 9×7 Upper Box Floor Overhanging the Pool';
        return `Y = ${y} · Panoramic Glass Suite, Upper Glass Balcony Door & Flat Roof`;
      },
    },
  ],
  referenceSheets: [],
  referencePdf: {
    title: 'Minecraft Modern City Visual Blueprint (Uploaded PDF)',
    subtitle: '5-Page Master Plan · Expanded & Verified for Vanilla 1.20 / 1.21+',
    url: '/assets/aistudio/Minecraft_Modern_City_Visual_Blueprint_e82d4eb9.pdf',
    caption:
      'Your uploaded 5-page visual blueprint audited and expanded into a full 4-quadrant, 9-building twin-skyscraper metropolis with a richly detailed 2-story atrium lobby and flush 3D doors everywhere.',
  },
  vanillaCorrections: MODERN_RESORT_CITY_CORRECTIONS,
  buildVoxels: () => buildModernResortCityVoxels(),
};
