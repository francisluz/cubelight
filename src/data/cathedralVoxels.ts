export interface Voxel {
  x: number;
  y: number;
  z: number;
  blockId: string;
  stepId: number; // 1..N
  label?: string;
  facing?: 'x' | 'z'; // Optional orientation for flush wall-aligned doors
}

/**
 * Exact 13x13 Rainbow Rose Window matrix (Row 0 = top Y=24, Row 12 = bottom Y=12)
 * Matches the radial Smooth Quartz frame, 8 Gold Block spokes, Yellow center star,
 * and concentric Pink -> Light Blue -> Lime -> Orange stained glass rings.
 */
export const ROSE_WINDOW_GRID: string[] = [
  '....QQQQQ....',
  '..QQOOGOOQQ..',
  '.QOGLLGLLGOQ.',
  '.QOLGBGBGLOQ.',
  'QOLBPGGGPBLOQ',
  'QOGBPYYYPBGOQ',
  'QGGGGYYYGGGGQ',
  'QOGBPYYYPBGOQ',
  'QOLBPGGGPBLOQ',
  '.QOLGBGBGLOQ.',
  '.QOGLLGLLGOQ.',
  '..QQOOGOOQQ..',
  '....QQQQQ....',
];

export const ROSE_LEGEND: Record<string, string> = {
  Q: 'smooth_quartz',
  G: 'gold_block',
  Y: 'yellow_glass',
  P: 'pink_glass',
  B: 'light_blue_glass',
  L: 'lime_glass',
  O: 'orange_glass',
  U: 'purple_glass',
};

const RAINBOW_WOOL_ORDER = [
  'red_wool',
  'orange_wool',
  'yellow_wool',
  'lime_wool',
  'light_blue_wool',
  'purple_wool',
  'pink_wool',
];

const RAINBOW_GLASS_ORDER = [
  'pink_glass',
  'yellow_glass',
  'light_blue_glass',
  'lime_glass',
  'orange_glass',
];

/**
 * Generates the complete, deterministic, watertight 100% Vanilla Minecraft voxel model
 * of the Rainbow & Candy Pastel Cathedral across all 12 LEGO manual steps.
 *
 * Coordinate convention:
 * - X: -17..+17 (0 is cathedral centerline; front facade is X=-12..+12)
 * - Y: 0..57 (0 is sunny garden grass; 1..2 plinth; 57 golden finial star)
 * - Z: -6..+47 (0..6 front towers/portal; 7..21 nave; 22..32 crossing/transepts; 33..42 apse)
 */
export function buildCathedralVoxels(rosePetalOverrides?: {
  inner?: string;
  mid?: string;
  outer?: string;
  rim?: string;
}): Voxel[] {
  const map = new Map<string, Voxel>();

  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    const key = `${x},${y},${z}`;
    map.set(key, { x, y, z, blockId, stepId, label });
  };

  const setIfEmpty = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    const key = `${x},${y},${z}`;
    if (!map.has(key)) {
      map.set(key, { x, y, z, blockId, stepId, label });
    }
  };

  const clear = (x: number, y: number, z: number) => {
    map.delete(`${x},${y},${z}`);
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
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
        for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) {
          set(x, y, z, blockId, stepId, label);
        }
      }
    }
  };

  const insideCathedralFootprint = (x: number, z: number): boolean => {
    // Front towers + portal bay: Z 0..6, X -12..12
    if (z >= 0 && z <= 6 && Math.abs(x) <= 12) return true;
    // Nave: Z 7..21, X -8..8
    if (z >= 7 && z <= 21 && Math.abs(x) <= 8) return true;
    // Crossing & Transepts: Z 22..32, X -12..12
    if (z >= 22 && z <= 32 && Math.abs(x) <= 12) return true;
    // 5-sided Polygonal Apse: Z 33..42
    if (z >= 33 && z <= 37 && Math.abs(x) <= 7) return true;
    if (z >= 38 && z <= 42) {
      const maxX = 7 - (z - 37);
      if (Math.abs(x) <= maxX) return true;
    }
    return false;
  };

  // Helper: pitched roof Y height for a given |x| from 0..8 (watertight 1-block steps)
  // |x| = 8 -> 21, 7 -> 22, 6 -> 23, 5 -> 24, 4 -> 25, 3 -> 26, 2 -> 26, 1 -> 27, 0 -> 27
  const naveRoofY = (absX: number): number => {
    const heights = [27, 27, 26, 26, 25, 24, 23, 22, 21];
    return heights[Math.min(8, Math.max(0, absX))];
  };

  // =========================================================================
  // STEP 1 (Stage 1): Sunny Garden Lawn & Cross-Shaped Quartz/Pink Plinth
  // =========================================================================
  for (let x = -17; x <= 17; x++) {
    for (let z = -6; z <= 47; z++) {
      if (z < 0 && Math.abs(x) <= 2) {
        set(x, 0, z, 'stone_bricks', 1, 'Entrance Pathway');
      } else {
        set(x, 0, z, 'grass_block', 1, 'Sunny Meadow');
      }
    }
  }

  // 2-block-tall bright plinth under the cathedral cross footprint (Y = 1..2)
  for (let x = -13; x <= 13; x++) {
    for (let z = -1; z <= 43; z++) {
      if (insideCathedralFootprint(x, z)) {
        const isEdge =
          !insideCathedralFootprint(x + 1, z) ||
          !insideCathedralFootprint(x - 1, z) ||
          !insideCathedralFootprint(x, z + 1) ||
          !insideCathedralFootprint(x, z - 1);
        set(x, 1, z, isEdge ? 'smooth_quartz' : 'white_concrete', 1, 'Plinth Foundation');
        if (isEdge) {
          set(x, 2, z, (x + z) % 2 === 0 ? 'smooth_quartz' : 'pink_terracotta', 1, 'Plinth Trim');
        }
      }
    }
  }
  // Front entrance stairs leading up onto plinth
  for (let x = -2; x <= 2; x++) {
    set(x, 1, -1, 'smooth_quartz', 1, 'Entrance Steps');
    set(x, 1, 0, 'smooth_quartz', 1, 'Entrance Steps');
    set(x, 2, 0, 'red_wool', 1, 'Welcome Carpet');
  }

  // =========================================================================
  // STEP 2 (Stage 2): Pastel Checkerboard Floor, Rainbow Aisle & Candy Pews
  // =========================================================================
  for (let x = -11; x <= 11; x++) {
    for (let z = 1; z <= 41; z++) {
      if (!insideCathedralFootprint(x, z)) continue;
      const isOuter =
        !insideCathedralFootprint(x + 1, z) ||
        !insideCathedralFootprint(x - 1, z) ||
        !insideCathedralFootprint(x, z + 1) ||
        !insideCathedralFootprint(x, z - 1);
      if (isOuter) continue;

      if (Math.abs(x) <= 1 && z >= 1 && z <= 33) {
        const colorIdx = (z - 1) % RAINBOW_WOOL_ORDER.length;
        set(x, 2, z, RAINBOW_WOOL_ORDER[colorIdx], 2, 'Rainbow Center Aisle');
      } else {
        const checker = (x + z) % 2 === 0;
        const pastel = (Math.floor(x / 2) + Math.floor(z / 2)) % 2 === 0 ? 'pink_wool' : 'light_blue_wool';
        set(x, 2, z, checker ? 'white_concrete' : pastel, 2, 'Pastel Checkerboard Floor');
      }
    }
  }

  // Candy Pews along left and right sides of the Nave (Z = 8, 11, 14, 17, 20)
  const pewColors = ['cherry_planks', 'birch_planks', 'pink_wool', 'light_blue_wool', 'yellow_wool'];
  [8, 11, 14, 17, 20].forEach((z, idx) => {
    const benchMat = pewColors[idx % pewColors.length];
    for (const side of [-1, 1]) {
      for (let dx = 3; dx <= 6; dx++) {
        set(side * dx, 3, z, benchMat, 2, `Candy Pew Row ${idx + 1}`);
      }
      set(side * 2, 3, z, 'birch_planks', 2, 'Pew Armrest');
    }
  });

  // =========================================================================
  // STEP 3 (Stage 3): Nave & Transept Pastel Pillars & Sky Stained Glass
  // =========================================================================
  // Nave outer side walls (X = ±8, Z = 6..22, Y = 3..21) — seals flush to Front Towers (Z=6) & Transepts (Z=22)
  for (const side of [-1, 1]) {
    const wx = side * 8;
    for (let z = 6; z <= 22; z++) {
      const isPillar = z === 6 || z === 7 || z === 11 || z === 15 || z === 19 || z === 22;
      for (let y = 3; y <= 21; y++) {
        if (isPillar) {
          const isBand = y === 3 || y === 11 || y === 20 || y === 21;
          set(wx, y, z, isBand ? 'gold_block' : y % 3 === 0 ? 'pink_terracotta' : 'smooth_quartz', 3, 'Pastel Nave Pillar');
        } else {
          const inWindow = y >= 6 && y <= 16 && z !== 6 && z !== 7 && z !== 11 && z !== 15 && z !== 19 && z !== 22;
          if (inWindow) {
            const glassColor =
              y === 16 ? 'yellow_glass' : (z + Math.floor(y / 3)) % 2 === 0 ? 'light_blue_glass' : 'pink_glass';
            set(wx, y, z, glassColor, 3, 'Sky Stained Glass');
          } else {
            set(wx, y, z, y === 19 ? 'cherry_planks' : y === 21 ? 'gold_block' : 'smooth_quartz', 3, 'Nave Wall');
          }
        }
      }
    }
  }

  // Interior arcade columns supporting ceiling ribs (X = ±5, Z = 11, 15, 19)
  for (const side of [-1, 1]) {
    for (const z of [11, 15, 19]) {
      for (let y = 3; y <= 21; y++) {
        const block = y === 3 || y === 12 || y === 20 ? 'gold_block' : y % 4 === 0 ? 'pink_terracotta' : 'smooth_quartz';
        set(side * 5, y, z, block, 3, 'Interior Column');
      }
    }
  }

  // Transept wings (Z = 22..32, X = ±12)
  for (const side of [-1, 1]) {
    const tx = side * 12;
    // End wall of transept (Y = 3..21)
    for (let z = 22; z <= 32; z++) {
      const isCorner = z === 22 || z === 32;
      for (let y = 3; y <= 21; y++) {
        if (isCorner) {
          set(tx, y, z, y % 5 === 0 ? 'gold_block' : 'pink_terracotta', 3, 'Transept Corner Pier');
        } else if (z >= 25 && z <= 29 && y >= 7 && y <= 17) {
          const g = RAINBOW_GLASS_ORDER[(z - 25) % RAINBOW_GLASS_ORDER.length];
          set(tx, y, z, g, 3, 'Transept Rainbow Window');
        } else {
          set(tx, y, z, 'smooth_quartz', 3, 'Transept Wall');
        }
      }
    }
    // Front & rear side walls of transept:
    // Front Z = 22 connects to Nave at X = ±8..±11
    for (let dx = 8; dx <= 11; dx++) {
      for (let y = 3; y <= 21; y++) {
        const isWin = dx >= 9 && dx <= 10 && y >= 7 && y <= 15;
        set(side * dx, y, 22, isWin ? 'yellow_glass' : y === 21 ? 'gold_block' : 'smooth_quartz', 3, 'Transept Side Wall');
      }
    }
    // Rear Z = 32 connects seamlessly all the way to Apse wall at X = ±7..±11 (closes the X=±7 slit!)
    for (let dx = 7; dx <= 11; dx++) {
      for (let y = 3; y <= 21; y++) {
        const isWin = dx >= 9 && dx <= 10 && y >= 7 && y <= 15;
        const mat = dx === 7 ? (y % 5 === 0 ? 'gold_block' : 'pink_terracotta') : isWin ? 'yellow_glass' : y === 21 ? 'gold_block' : 'smooth_quartz';
        set(side * dx, y, 32, mat, 3, 'Transept Rear Wall');
      }
    }
  }

  // 4 Grand Central Crossing Piers (X = ±5, Z = 22 and Z = 32, Y = 3..27)
  for (const sx of [-1, 1]) {
    for (const pz of [22, 32]) {
      for (let y = 3; y <= 27; y++) {
        const mat = y === 3 || y === 14 || y === 27 ? 'gold_block' : y % 3 === 0 ? 'pink_terracotta' : 'smooth_quartz';
        set(sx * 5, y, pz, mat, 3, 'Crossing Pier');
      }
    }
  }

  // =========================================================================
  // STEP 4 (Stage 4): Watertight Vaulted Roofs, Transept Gables, Crossing Vault & Buttresses
  // =========================================================================
  // 1) Front Vestibule Roof connecting Front Facade (Z=2) cleanly to Nave (Z=7) between the Twin Towers (X = -6..+6)
  for (let z = 3; z <= 6; z++) {
    for (let absX = 0; absX <= 6; absX++) {
      const y = naveRoofY(absX);
      const nextY = absX < 6 ? naveRoofY(absX + 1) : y;
      const mat = absX % 2 === 0 ? 'oxidized_copper' : 'prismarine_bricks';
      for (const sx of absX === 0 ? [0] : [-absX, absX]) {
        set(sx, y, z, mat, 4, 'Front Bay Roof');
        // Seal vertical step-down between adjacent roof slopes so zero diagonal slits appear
        if (nextY < y) {
          set(sx, y - 1, z, 'smooth_quartz', 4, 'Vaulted Roof Lining');
        }
      }
    }
    set(0, 28, z, z % 2 === 0 ? 'gold_block' : 'cherry_planks', 4, 'Roof Cresting');
  }

  // 2) Main Pitched Pastel Turquoise/Pink Nave Roof (Z = 7..22, X = -8..+8, Y = 21..28)
  for (let z = 7; z <= 22; z++) {
    const isRib = z === 7 || z === 11 || z === 15 || z === 19 || z === 22;
    for (let absX = 0; absX <= 8; absX++) {
      const y = naveRoofY(absX);
      const nextY = absX < 8 ? naveRoofY(absX + 1) : y;
      const roofMat = isRib
        ? absX % 2 === 0
          ? 'cherry_planks'
          : 'gold_block'
        : absX % 2 === 0
        ? 'oxidized_copper'
        : 'prismarine_bricks';
      for (const sx of absX === 0 ? [0] : [-absX, absX]) {
        set(sx, y, z, roofMat, 4, isRib ? 'Arched Ceiling Rib' : 'Aqua Pitched Roof');
        // Watertight inner lining wherever slope steps down by 1 block
        if (nextY < y) {
          set(sx, y - 1, z, isRib ? 'cherry_planks' : 'smooth_quartz', 4, isRib ? 'Arched Ceiling Rib' : 'Vaulted Ceiling');
        }
      }
    }
    set(0, 28, z, z % 2 === 0 ? 'gold_block' : 'cherry_planks', 4, 'Roof Cresting');
  }

  // 3) Transept Pitched Roofs (X = ±5..±12, Z = 22..32) + Sealed Transept End Gables
  for (const side of [-1, 1]) {
    for (let dx = 5; dx <= 12; dx++) {
      const isGable = dx === 12;
      for (let step = 0; step <= 5; step++) {
        const y = 22 + step;
        const zFront = 22 + step;
        const zBack = 32 - step;
        const mat = isGable
          ? step % 2 === 0
            ? 'gold_block'
            : 'cherry_planks'
          : step % 2 === 0
          ? 'oxidized_copper'
          : 'light_blue_concrete';
        set(side * dx, y, zFront, mat, 4, isGable ? 'Transept Gable Trim' : 'Transept Roof');
        set(side * dx, y, zBack, mat, 4, isGable ? 'Transept Gable Trim' : 'Transept Roof');
        // Watertight inner step lining along roof slope
        if (step > 0) {
          set(side * dx, y - 1, zFront, 'smooth_quartz', 4, 'Transept Ceiling Lining');
          set(side * dx, y - 1, zBack, 'smooth_quartz', 4, 'Transept Ceiling Lining');
        }
        // Fill solid triangular gable wall at X = ±12 (Y = 22..26) so transept ends have zero open gaps!
        if (isGable && step > 0) {
          for (let gz = zFront + 1; gz <= zBack - 1; gz++) {
            const isGableWindow = gz === 27 && y <= 25;
            set(side * 12, y - 1, gz, isGableWindow ? 'yellow_glass' : 'smooth_quartz', 4, 'Transept Gable Wall');
          }
        }
      }
      set(side * dx, 27, 27, 'gold_block', 4, 'Transept Ridge');
      set(side * dx, 28, 27, dx === 12 ? 'end_rod' : dx % 2 === 0 ? 'cherry_planks' : 'gold_block', 4, 'Transept Cresting');
    }
  }

  // 4) Central Crossing Vaulted Ceiling & Roof Deck (X = -5..+5, Z = 22..32, Y = 22..27)
  // Closes all upper wall gaps around the crossing so the Central Spire sits watertight at Y = 28!
  for (let x = -5; x <= 5; x++) {
    for (let z = 22; z <= 32; z++) {
      // Solid watertight Crossing Roof Deck at Y = 27 (bright coffered ceiling inside, solid base for Spire Drum)
      const isBorder = Math.abs(x) === 5 || z === 22 || z === 32;
      const isRibCross = x === 0 || z === 27;
      set(
        x,
        27,
        z,
        isBorder ? 'gold_block' : isRibCross ? 'cherry_planks' : 'smooth_quartz',
        4,
        'Crossing Vault Ceiling'
      );
    }
  }
  // Upper crossing spandrel arches above Nave/Transept/Apse transitions (Y = 22..26)
  for (let y = 22; y <= 26; y++) {
    const span = 27 - y; // tapers smoothly into pointed arch opening
    // Left & Right crossing upper spandrels (X = ±5, Z = 22..32)
    for (const sx of [-5, 5]) {
      for (let dz = -5; dz <= 5; dz++) {
        if (Math.abs(dz) >= span) {
          set(sx, y, 27 + dz, Math.abs(dz) === span ? 'cherry_planks' : 'smooth_quartz', 4, 'Crossing Arch Spandrel');
        }
      }
    }
    // Front & Rear crossing upper spandrels (Z = 22 & 32, X = -5..+5)
    for (const pz of [22, 32]) {
      for (let dx = -5; dx <= 5; dx++) {
        if (Math.abs(dx) >= span) {
          set(dx, y, pz, Math.abs(dx) === span ? 'cherry_planks' : 'smooth_quartz', 4, 'Crossing Arch Spandrel');
        }
      }
    }
  }
  // Seal the narrow vertical collar between Nave roof (X=±6..±8) and Crossing wall (X=±5) at Z=22
  for (const side of [-1, 1]) {
    for (let dx = 6; dx <= 7; dx++) {
      const roofTop = naveRoofY(dx);
      for (let y = 21; y <= roofTop; y++) {
        set(side * dx, y, 22, 'smooth_quartz', 4, 'Crossing Roof Collar');
      }
    }
  }

  // 5) Flying Buttresses outside the Nave (X = ±9..±10, Z = 11, 15, 19)
  for (const side of [-1, 1]) {
    for (const z of [11, 15, 19]) {
      for (let y = 1; y <= 17; y++) {
        const mat =
          y <= 5
            ? RAINBOW_WOOL_ORDER[(y - 1) % RAINBOW_WOOL_ORDER.length]
            : y === 17
            ? 'gold_block'
            : y % 3 === 0
            ? 'pink_terracotta'
            : 'smooth_quartz';
        set(side * 10, y, z, mat, 4, 'Pastel Buttress Pier');
      }
      set(side * 10, 18, z, 'cherry_planks', 4, 'Buttress Pinnacle');
      set(side * 10, 19, z, 'end_rod', 4, 'Buttress Tip');
      set(side * 9, 14, z, 'cherry_planks', 4, 'Flying Buttress Arch');
      set(side * 9, 15, z, 'smooth_quartz', 4, 'Flying Buttress Arch');
      set(side * 9, 16, z, 'gold_block', 4, 'Flying Buttress Arch');
    }
  }

  // =========================================================================
  // STEP 5 (Stage 5A): Watertight 5-Sided Polygonal Apse Shell & Full-Coverage Half-Dome
  // =========================================================================
  // Straight side walls: X = ±7, Z = 33..37
  for (const side of [-1, 1]) {
    for (let z = 33; z <= 37; z++) {
      const isCorner = z === 33 || z === 37;
      for (let y = 3; y <= 23; y++) {
        if (isCorner) {
          set(side * 7, y, z, y % 5 === 0 ? 'gold_block' : 'pink_terracotta', 5, 'Apse Corner Column');
        } else if (y >= 6 && y <= 16) {
          const g = RAINBOW_GLASS_ORDER[(z - 34) % RAINBOW_GLASS_ORDER.length];
          set(side * 7, y, z, g, 5, 'Apse Lancet Window');
        } else {
          set(side * 7, y, z, y === 23 ? 'gold_block' : 'smooth_quartz', 5, 'Apse Wall');
        }
      }
    }
  }

  // 45-degree diagonal facets: Z = 38..41, X = ±6 down to ±3 + airtight outer corner backing!
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 4; i++) {
      const z = 37 + i;
      const x = side * (7 - i);
      const isDiagEnd = i === 4;
      for (let y = 3; y <= 23; y++) {
        if (isDiagEnd) {
          set(x, y, z, y % 5 === 0 ? 'gold_block' : 'pink_terracotta', 5, 'Apse Corner Column');
        } else if (y >= 6 && y <= 16) {
          set(x, y, z, RAINBOW_GLASS_ORDER[i % RAINBOW_GLASS_ORDER.length], 5, 'Apse Diagonal Window');
        } else {
          set(x, y, z, y === 23 ? 'gold_block' : 'smooth_quartz', 5, 'Apse Diagonal Wall');
        }
        // Watertight corner backing block at (x, z - 1) outside diagonal step so zero corner slits appear!
        const backX = side * (8 - i);
        const isBackingBand = y === 3 || y === 13 || y === 23;
        setIfEmpty(
          backX,
          y,
          z,
          isBackingBand ? 'gold_block' : 'smooth_quartz',
          5,
          'Apse Diagonal Buttress'
        );
      }
    }
  }

  // Rear flat center wall: X = -2..+2, Z = 42 + sealed corners at X = ±3, Z = 42
  for (let x = -3; x <= 3; x++) {
    for (let y = 3; y <= 23; y++) {
      if (Math.abs(x) === 3) {
        set(x, y, 42, y % 5 === 0 ? 'gold_block' : 'pink_terracotta', 5, 'Apse Rear Corner');
        continue;
      }
      const isWin = Math.abs(x) <= 1 && y >= 6 && y <= 16;
      set(
        x,
        y,
        42,
        isWin ? RAINBOW_GLASS_ORDER[(x + 2) % RAINBOW_GLASS_ORDER.length] : y === 23 ? 'gold_block' : 'smooth_quartz',
        5,
        isWin ? 'Apse Rear Lancet Window' : 'Apse Rear Wall'
      );
    }
  }

  // Seal the rear Crossing-to-Apse transition wall above the Transept/Apse junction (Z = 32, X = ±6..±7, Y = 22..26)
  for (const side of [-1, 1]) {
    for (let dx = 6; dx <= 7; dx++) {
      for (let y = 22; y <= 24; y++) {
        set(side * dx, y, 32, 'smooth_quartz', 5, 'Apse Transition Wall');
      }
    }
  }

  // Watertight Half-Dome Apse Roof (Y = 23..30) — starts directly on the Apse wall perimeter (Y=23..24)
  // and steps smoothly inward with overlapping rings so there are ZERO open moats or ceiling holes!
  for (let tier = 0; tier <= 6; tier++) {
    const y = 24 + tier;
    const outerMaxX = Math.max(0, 7 - tier);
    const outerMaxZ = 42 - tier;
    const innerMaxX = Math.max(-1, 5 - tier);
    const innerMaxZ = 40 - tier;

    for (let x = -outerMaxX; x <= outerMaxX; x++) {
      for (let z = 33; z <= outerMaxZ; z++) {
        // Match the 5-sided polygonal apse shape as it shrinks inward each tier
        const straightOk = z <= 37 - Math.floor(tier * 0.4) && Math.abs(x) <= outerMaxX;
        const diagOk =
          z > 37 - Math.floor(tier * 0.4) &&
          Math.abs(x) + (z - (37 - Math.floor(tier * 0.4))) <= outerMaxX + 1;
        if (!straightOk && !diagOk) continue;

        const isHollowInterior =
          tier < 5 &&
          Math.abs(x) <= innerMaxX &&
          z >= 33 &&
          z <= innerMaxZ &&
          Math.abs(x) + Math.max(0, z - (37 - Math.floor(tier * 0.4))) <= innerMaxX;
        if (isHollowInterior) continue;

        const mat = tier === 6 ? 'gold_block' : tier % 2 === 0 ? 'purpur_block' : 'cherry_planks';
        set(x, y, z, mat, 5, 'Apse Half-Dome Roof');
      }
    }
  }
  // Close the vertical front edge of the Apse Half-Dome seamlessly against Crossing rear wall (Z = 32, Y = 24..29)
  for (let y = 24; y <= 29; y++) {
    const halfW = Math.max(1, 6 - (y - 24));
    for (let x = -halfW; x <= halfW; x++) {
      setIfEmpty(x, y, 32, y === 29 ? 'gold_block' : 'smooth_quartz', 5, 'Apse Dome Backplate');
    }
  }
  set(0, 31, 36, 'gold_block', 5, 'Apse Roof Finial');
  set(0, 32, 36, 'end_rod', 5, 'Apse Roof Tip');

  // =========================================================================
  // STEP 6 (Stage 5B): Gem Altar & 4-Pillar Pastel Domed Canopy (Centered X=0, Z=37)
  // =========================================================================
  const az = 37;
  // Layer 1: 3-Step Rainbow Wool & Quartz Base (Y = 3..5)
  for (let dx = -4; dx <= 4; dx++) {
    for (let dz = -4; dz <= 4; dz++) {
      const edge = Math.abs(dx) === 4 || Math.abs(dz) === 4;
      set(dx, 3, az + dz, edge ? 'smooth_quartz' : 'red_wool', 6, 'Altar Step 1 Base');
    }
  }
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      const edge = Math.abs(dx) === 3 || Math.abs(dz) === 3;
      const fill = (dx + dz) % 2 === 0 ? 'orange_wool' : 'yellow_wool';
      set(dx, 4, az + dz, edge ? 'smooth_quartz' : fill, 6, 'Altar Step 2 Platform');
    }
  }
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      const fill = Math.abs(dx) <= 1 && Math.abs(dz) <= 1 ? 'light_blue_wool' : 'lime_wool';
      set(dx, 5, az + dz, edge ? 'smooth_quartz' : fill, 6, 'Altar Step 3 Stage');
    }
  }

  // Layer 2: Gem Altar Table (Y = 6..8)
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const isEmerald = (dx + dz) % 2 === 0;
      set(dx, 6, az + dz, isEmerald ? 'emerald_block' : 'diamond_block', 6, 'Gem Altar Base');
    }
  }
  set(-1, 7, az, 'gold_block', 6, 'Gem Altar Top');
  set(0, 7, az, 'diamond_block', 6, 'Gem Altar Centerpiece');
  set(1, 7, az, 'gold_block', 6, 'Gem Altar Top');
  set(-1, 8, az, 'candle', 6, 'Colorful Candles');
  set(0, 8, az, 'candle', 6, 'Altar Center Candles');
  set(1, 8, az, 'candle', 6, 'Colorful Candles');

  // Layer 3: 4 Canopy Pillars (X = ±2, Z = az ± 2, Y = 6..13) + Arch Spans connecting them
  for (const sx of [-2, 2]) {
    for (const sz of [-2, 2]) {
      set(sx, 6, az + sz, 'gold_block', 6, 'Canopy Pillar Base');
      for (let y = 7; y <= 9; y++) set(sx, y, az + sz, 'pink_terracotta', 6, 'Canopy Pillar');
      set(sx, 10, az + sz, 'gold_block', 6, 'Canopy Pillar Band');
      for (let y = 11; y <= 12; y++) set(sx, y, az + sz, 'pink_terracotta', 6, 'Canopy Pillar');
      set(sx, 13, az + sz, 'gold_block', 6, 'Canopy Capital');
      // Corner hanging lantern directly beneath the canopy corner overhang
      set(sx, 13, az + sz + (sz > 0 ? 1 : -1), 'lantern', 6, 'Canopy Hanging Lantern');
    }
  }
  // Archway corner haunches at Y=13 connecting the 4 pillars cleanly into the canopy rim
  for (const s of [-2, 2]) {
    set(-1, 13, az + s, 'cherry_planks', 6, 'Canopy Archway Span');
    set(1, 13, az + s, 'cherry_planks', 6, 'Canopy Archway Span');
    set(s, 13, az - 1, 'cherry_planks', 6, 'Canopy Archway Span');
    set(s, 13, az + 1, 'cherry_planks', 6, 'Canopy Archway Span');
  }

  // Layer 4: Pastel & Gold Domed Canopy (Y = 14..19) — watertight stepped dome
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      if (Math.abs(dx) === 2 || Math.abs(dz) === 2) {
        const isCorner = Math.abs(dx) === 2 && Math.abs(dz) === 2;
        set(dx, 14, az + dz, isCorner ? 'gold_block' : 'cherry_planks', 6, 'Canopy Rim');
      }
    }
  }
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      const onRim = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      set(
        dx,
        15,
        az + dz,
        onRim ? ((dx + dz) % 2 === 0 ? 'light_blue_concrete' : 'pink_concrete') : 'smooth_quartz',
        6,
        'Canopy Pastel Dome'
      );
    }
  }
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      const isCorner = Math.abs(dx) === 1 && Math.abs(dz) === 1;
      set(dx, 16, az + dz, isCorner ? 'gold_block' : 'cherry_planks', 6, 'Canopy Upper Dome');
    }
  }
  set(0, 17, az, 'gold_block', 6, 'Canopy Peak');
  set(-1, 17, az, 'prismarine_bricks', 6, 'Canopy Aqua Trim');
  set(1, 17, az, 'prismarine_bricks', 6, 'Canopy Aqua Trim');
  set(0, 17, az - 1, 'prismarine_bricks', 6, 'Canopy Aqua Trim');
  set(0, 17, az + 1, 'prismarine_bricks', 6, 'Canopy Aqua Trim');
  set(0, 18, az, 'gold_block', 6, 'Canopy Spire');
  set(0, 19, az, 'end_rod', 6, 'Canopy Spire Tip');

  // =========================================================================
  // STEP 7 (Stage 6A): Front Facade Center Wall & Recessed Gothic Entrance Portal
  // =========================================================================
  // Full backing wall at Z = 2 (X = -6..+6, Y = 3..25) — covers Rose Window corners seamlessly!
  fillBox(-6, 3, 2, 6, 25, 2, 'smooth_quartz', 7, 'Front Facade Backing');

  // Carve Recessed Entrance Portal at Z = 2 (5 wide, X = -2..+2, Y = 3..8) matching inner doorway cleanly
  for (let x = -2; x <= 2; x++) {
    for (let y = 3; y <= 8; y++) {
      if (Math.abs(x) === 2 && y === 8) continue;
      clear(x, y, 2);
    }
  }

  // Outer stepped pink/cherry arch at Z = 0..1 (9 wide × 10 tall)
  for (let y = 3; y <= 7; y++) {
    set(-4, y, 1, 'pink_terracotta', 7, 'Portal Outer Column');
    set(4, y, 1, 'pink_terracotta', 7, 'Portal Outer Column');
    set(-4, y, 0, y === 3 ? 'gold_block' : 'smooth_quartz', 7, 'Portal Buttress');
    set(4, y, 0, y === 3 ? 'gold_block' : 'smooth_quartz', 7, 'Portal Buttress');
    // Side recess cheeks at X = ±3, Z = 1..2 so portal recess is solid with zero side gaps!
    set(-3, y, 1, 'smooth_quartz', 7, 'Portal Recess Wall');
    set(3, y, 1, 'smooth_quartz', 7, 'Portal Recess Wall');
  }
  // Stepped arch ring Y = 8..11
  for (let step = 0; step <= 3; step++) {
    const y = 8 + step;
    const x = 4 - step;
    set(-x, y, 1, step === 3 ? 'gold_block' : 'cherry_planks', 7, 'Portal Stepped Arch');
    set(x, y, 1, step === 3 ? 'gold_block' : 'cherry_planks', 7, 'Portal Stepped Arch');
    set(-x, y, 0, 'smooth_quartz', 7, 'Portal Arch Rim');
    set(x, y, 0, 'smooth_quartz', 7, 'Portal Arch Rim');
    // Recessed tympanum fill inside arch at Z = 1 above doorway (Y = 8..10)
    for (let tx = -(x - 1); tx <= x - 1; tx++) {
      if (y >= 8) {
        set(tx, y, 1, y === 8 && Math.abs(tx) <= 1 ? 'yellow_glass' : 'smooth_quartz', 7, 'Portal Arch Tympanum');
      }
    }
  }
  set(0, 11, 1, 'gold_block', 7, 'Portal Keystone');
  set(0, 11, 0, 'gold_block', 7, 'Portal Keystone');

  // Inner Doorway at Z = 3 (5 wide × 7 tall) with Birch/Cherry Doors & Yellow Transom
  for (let y = 3; y <= 8; y++) {
    set(-2, y, 3, 'smooth_quartz', 7, 'Inner Door Frame');
    set(2, y, 3, 'smooth_quartz', 7, 'Inner Door Frame');
  }
  for (let x = -1; x <= 1; x++) {
    set(x, 8, 3, 'cherry_planks', 7, 'Door Arch');
    set(x, 6, 3, 'yellow_glass', 7, 'Sunny Glass Transom');
    set(x, 7, 3, 'yellow_glass', 7, 'Sunny Glass Transom');
  }
  for (let y = 3; y <= 5; y++) {
    set(-1, y, 3, 'birch_planks', 7, 'Double Birch/Cherry Door');
    set(1, y, 3, 'birch_planks', 7, 'Double Birch/Cherry Door');
  }
  // Porch Lights (Diorite Walls + Lanterns at X = ±3, Z = 0)
  for (const sx of [-3, 3]) {
    set(sx, 3, 0, 'diorite_wall', 7, 'Porch Light Post');
    set(sx, 4, 0, 'diorite_wall', 7, 'Porch Light Post');
    set(sx, 5, 0, 'lantern', 7, 'Porch Lantern');
  }

  // =========================================================================
  // STEP 8 (Stage 6B): 13×13 Rainbow Rose Window (Y=12..24) & Stepped Front Gable
  // =========================================================================
  const roseMap: Record<string, string> = {
    ...ROSE_LEGEND,
    ...(rosePetalOverrides?.inner ? { P: rosePetalOverrides.inner } : {}),
    ...(rosePetalOverrides?.mid ? { B: rosePetalOverrides.mid } : {}),
    ...(rosePetalOverrides?.outer ? { L: rosePetalOverrides.outer } : {}),
    ...(rosePetalOverrides?.rim ? { O: rosePetalOverrides.rim } : {}),
  };

  for (let row = 0; row < 13; row++) {
    const y = 24 - row;
    const line = ROSE_WINDOW_GRID[row];
    for (let col = 0; col < 13; col++) {
      const ch = line[col];
      const x = col - 6;
      if (ch === '.') continue;
      const blockId = roseMap[ch] ?? 'smooth_quartz';
      if (ch === 'Q') {
        set(x, y, 1, 'smooth_quartz', 8, 'Rose Window Frame');
        set(x, y, 2, 'smooth_quartz', 8, 'Rose Window Frame');
      } else {
        clear(x, y, 1);
        set(x, y, 2, blockId, 8, ch === 'G' ? 'Rose Window Gold Spoke' : 'Rainbow Rose Glass');
      }
    }
  }

  // Front Triangular Stepped Gable (Y = 26..34, Z = 1..2) — solid backing meets Front Bay Roof seamlessly!
  for (let step = 0; step <= 6; step++) {
    const y = 26 + step;
    const halfW = 6 - step;
    for (let x = -halfW; x <= halfW; x++) {
      const isEdge = Math.abs(x) === halfW;
      const isSlit = !isEdge && ((x === 0 && y <= 30) || (Math.abs(x) === 2 && y <= 29));
      if (isEdge) {
        set(x, y, 1, step % 2 === 0 ? 'gold_block' : 'cherry_planks', 8, 'Gable Stepped Trim');
        set(x, y, 2, 'cherry_planks', 8, 'Gable Roof Edge');
      } else if (isSlit) {
        set(x, y, 2, x === 0 ? 'yellow_glass' : 'pink_glass', 8, 'Gable Lancet Slit');
      } else {
        set(x, y, 2, 'smooth_quartz', 8, 'Gable Wall');
      }
    }
  }
  set(0, 33, 1, 'gold_block', 8, 'Gable Peak');
  set(0, 34, 1, 'end_rod', 8, 'Gable Peak Finial');

  // =========================================================================
  // STEP 9 (Stage 7A): Twin Front Bell Towers (7×7 Footprint Each, X = ±6..±12, Z = 0..6)
  // =========================================================================
  for (const side of [-1, 1]) {
    const cx = side * 9;
    const cz = 3;

    // Lower Shaft (Y = 3..25)
    for (let y = 3; y <= 25; y++) {
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          const onPerimeter = Math.abs(dx) === 3 || Math.abs(dz) === 3;
          if (!onPerimeter) continue;
          const x = cx + dx;
          const z = cz + dz;

          // Only skip the Rose Window circular glass/frame positions at X=±6, Z=1..2 so corners stay sealed!
          if (Math.abs(x) === 6 && (z === 1 || z === 2) && y >= 12 && y <= 24) {
            const roseRow = 24 - y;
            const roseCol = x + 6;
            if (ROSE_WINDOW_GRID[roseRow]?.[roseCol] !== '.') continue;
          }

          const isCorner = Math.abs(dx) === 3 && Math.abs(dz) === 3;
          const isGoldBand = y === 12 || y === 25;
          const isFrontWindow = dz === -3 && Math.abs(dx) <= 1 && y >= 14 && y <= 20;
          const isSideWindow = dx === side * 3 && Math.abs(dz) <= 1 && y >= 14 && y <= 20;

          if (isCorner) {
            const rainbowStripe = y >= 4 && y <= 10 ? RAINBOW_WOOL_ORDER[(y - 4) % RAINBOW_WOOL_ORDER.length] : null;
            set(x, y, z, isGoldBand ? 'gold_block' : rainbowStripe ?? 'pink_terracotta', 9, 'Tower Corner Pilaster');
          } else if (isFrontWindow || isSideWindow) {
            set(x, y, z, y === 20 ? 'pink_glass' : 'yellow_glass', 9, 'Tower Lancet Window');
          } else if (isGoldBand) {
            set(x, y, z, 'gold_block', 9, 'Tower Gold Cornice');
          } else {
            set(x, y, z, 'smooth_quartz', 9, 'Bell Tower Shaft');
          }
        }
      }
    }

    // Solid Belfry Floor at Y = 25 (prevents looking straight down hollow shaft)
    fillBox(cx - 2, 25, cz - 2, cx + 2, 25, cz + 2, 'smooth_quartz', 9, 'Belfry Floor');

    // Open Belfry Level (Y = 26..34)
    for (let y = 26; y <= 34; y++) {
      for (let dx = -3; dx <= 3; dx++) {
        for (let dz = -3; dz <= 3; dz++) {
          const onPerimeter = Math.abs(dx) === 3 || Math.abs(dz) === 3;
          if (!onPerimeter) continue;
          const inCornerPier = Math.abs(dx) >= 2 && Math.abs(dz) >= 2;
          const isArchTop = y >= 32;
          if (y === 34) {
            set(cx + dx, y, cz + dz, 'gold_block', 9, 'Belfry Gold Cornice');
          } else if (inCornerPier) {
            set(cx + dx, y, cz + dz, Math.abs(dx) === 3 && Math.abs(dz) === 3 ? 'pink_terracotta' : 'smooth_quartz', 9, 'Belfry Corner Pier');
          } else if (isArchTop) {
            set(cx + dx, y, cz + dz, y === 33 ? 'cherry_planks' : 'smooth_quartz', 9, 'Belfry Arch');
          }
        }
      }
    }
    // Solid Belfry Ceiling Deck at Y = 34 (seals transition from 7x7 Belfry to 5x5 Spire!)
    fillBox(cx - 2, 34, cz - 2, cx + 2, 34, cz + 2, 'smooth_quartz', 9, 'Belfry Ceiling');

    // Hanging Golden Bell & Lantern inside Belfry (anchored to Y=34 ceiling!)
    set(cx, 33, cz, 'chain', 9, 'Bell Chain');
    set(cx, 32, cz, 'gold_block', 9, 'Belfry Bell');
    set(cx, 31, cz, 'lantern', 9, 'Belfry Lantern');

    // 4 Corner Pinnacles at Belfry Roof
    for (const px of [-3, 3]) {
      for (const pz of [-3, 3]) {
        set(cx + px, 35, cz + pz, 'pink_terracotta', 9, 'Tower Pinnacle');
        set(cx + px, 36, cz + pz, 'gold_block', 9, 'Tower Pinnacle');
        set(cx + px, 37, cz + pz, 'end_rod', 9, 'Tower Pinnacle Tip');
      }
    }

    // Watertight Turquoise & Gold Needle Spire (Y = 35..48)
    for (let y = 35; y <= 38; y++) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const onRim = Math.abs(dx) === 2 || Math.abs(dz) === 2;
          if (onRim || y === 38) {
            set(cx + dx, y, cz + dz, y === 35 ? 'oxidized_copper' : 'prismarine_bricks', 9, 'Turquoise Spire Base');
          }
        }
      }
    }
    for (let y = 39; y <= 43; y++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const onRim = Math.abs(dx) === 1 || Math.abs(dz) === 1;
          if (onRim || y === 43) {
            set(cx + dx, y, cz + dz, y === 41 ? 'gold_block' : 'oxidized_copper', 9, 'Turquoise Spire Shaft');
          }
        }
      }
    }
    for (let y = 44; y <= 46; y++) {
      set(cx, y, cz, 'prismarine_bricks', 9, 'Spire Needle');
    }
    set(cx, 47, cz, 'gold_block', 9, 'Spire Gold Tip');
    set(cx, 48, cz, 'end_rod', 9, 'Spire Finial');
  }

  // =========================================================================
  // STEP 10 (Stage 7B): Watertight Central Crossing Spire (3 Tiers, Centered X=0, Z=27)
  // =========================================================================
  const sz = 27;

  // Tier 1: Square Drum Base (9x9, Y = 28..33) seated directly on Crossing Roof Deck (Y=27)
  for (let y = 28; y <= 33; y++) {
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const onRim = Math.abs(dx) === 4 || Math.abs(dz) === 4;
        if (!onRim && y !== 33) continue;
        const isCorner = Math.abs(dx) >= 3 && Math.abs(dz) >= 3;
        if (y === 33) {
          // Solid top collar deck at Y=33 seals transition from 9x9 Drum into 7x7 Octagon!
          set(dx, y, sz + dz, onRim ? 'gold_block' : 'smooth_quartz', 10, 'Spire Drum Gold Rim');
        } else if (isCorner) {
          set(dx, y, sz + dz, 'pink_terracotta', 10, 'Spire Drum Corner Pier');
        } else {
          set(dx, y, sz + dz, 'smooth_quartz', 10, 'Spire Drum Wall');
        }
      }
    }
  }

  // Tier 2: Octagonal Lantern Tower Mid-Section (7x7 cut corners, Y = 34..42)
  for (let y = 34; y <= 42; y++) {
    for (let dx = -3; dx <= 3; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        const manhattan = Math.abs(dx) + Math.abs(dz);
        if (manhattan > 5) continue;
        const onOctagon =
          (Math.abs(dx) === 3 && Math.abs(dz) <= 1) ||
          (Math.abs(dz) === 3 && Math.abs(dx) <= 1) ||
          (Math.abs(dx) === 2 && Math.abs(dz) === 2);

        // Seal the top octagon roof deck at Y=42 so Tier 3 seats flush with zero gaps!
        if (y === 42) {
          set(dx, y, sz + dz, onOctagon ? 'gold_block' : 'smooth_quartz', 10, 'Lantern Tower Roof');
          continue;
        }
        if (!onOctagon) continue;

        const isGoldFrame = y === 34 || (Math.abs(dx) === 2 && Math.abs(dz) === 2);
        const isSlit = (dx === 0 || dz === 0) && y >= 36 && y <= 40;

        if (isGoldFrame) {
          set(dx, y, sz + dz, 'gold_block', 10, 'Lantern Tower Gold Trim');
        } else if (isSlit) {
          set(dx, y, sz + dz, y % 2 === 0 ? 'pink_glass' : 'yellow_glass', 10, 'Lantern Slit Window');
        } else {
          set(dx, y, sz + dz, 'smooth_quartz', 10, 'Lantern Tower Wall');
        }
      }
    }
  }
  // Glowing lanterns hanging inside & outside the octagonal lantern tier
  set(0, 41, sz, 'chain', 10, 'Lantern Core Chain');
  set(0, 40, sz, 'glowstone', 10, 'Lantern Tower Core');
  set(0, 39, sz, 'lantern', 10, 'Lantern Tower Light');
  for (const [lx, lz] of [
    [-3, -2],
    [3, -2],
    [-3, 2],
    [3, 2],
  ]) {
    set(lx, 38, sz + lz, 'lantern', 10, 'Exterior Tower Lantern');
  }

  // Tier 3: Watertight Turquoise & Aqua Needle Spire (Y = 43..54) + Golden Finial Star (Y = 55..57)
  for (let y = 43; y <= 46; y++) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && y >= 45) continue;
        const onRim = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        if (onRim || y === 46) {
          set(dx, y, sz + dz, y === 44 ? 'prismarine_bricks' : 'oxidized_copper', 10, 'Central Turquoise Spire');
        }
      }
    }
  }
  for (let y = 47; y <= 50; y++) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const onRim = Math.abs(dx) === 1 || Math.abs(dz) === 1;
        if (onRim || y === 50) {
          set(dx, y, sz + dz, y === 48 ? 'gold_block' : 'oxidized_copper', 10, 'Central Spire Taper');
        }
      }
    }
  }
  for (let y = 51; y <= 53; y++) {
    set(0, y, sz, 'prismarine_bricks', 10, 'Central Spire Needle');
  }
  // Golden 3D Finial Star (Y = 54..57)
  set(0, 54, sz, 'gold_block', 10, 'Golden Star Base');
  set(0, 55, sz, 'gold_block', 10, 'Golden Star Core');
  set(-1, 55, sz, 'end_rod', 10, 'Golden Star Ray');
  set(1, 55, sz, 'end_rod', 10, 'Golden Star Ray');
  set(0, 55, sz - 1, 'end_rod', 10, 'Golden Star Ray');
  set(0, 55, sz + 1, 'end_rod', 10, 'Golden Star Ray');
  set(0, 56, sz, 'gold_block', 10, 'Golden Star Crown');
  set(0, 57, sz, 'end_rod', 10, 'Golden Star Peak');

  // =========================================================================
  // STEP 11 (Stage 8A): Rainbow & Gold Chandeliers + Interior Banners
  // =========================================================================
  const chandelierZs = [11, 17, 27];
  chandelierZs.forEach((cz, idx) => {
    // Anchored flush right under the Y=27 vault peak / crossing ceiling (Y = 26)
    const topY = 26;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const w = RAINBOW_WOOL_ORDER[(dx + dz + 4 + idx) % RAINBOW_WOOL_ORDER.length];
        set(dx, topY, cz + dz, w, 11, 'Chandelier Ceiling Anchor');
      }
    }
    // Chains dropping straight down from ceiling anchor
    for (let y = topY - 1; y >= 19; y--) {
      set(0, y, cz, 'chain', 11, 'Chandelier Chain');
    }
    // Glowstone light core + Gold Block frame (Y = 16..18)
    set(0, 18, cz, 'gold_block', 11, 'Chandelier Gold Crown');
    set(0, 17, cz, 'glowstone', 11, 'Chandelier Glowstone Core');
    set(0, 16, cz, 'gold_block', 11, 'Chandelier Gold Base');
    set(0, 15, cz, 'lantern', 11, 'Chandelier Bottom Lantern');

    // Gold frame arms + hanging lanterns
    for (const [dx, dz] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      set(dx, 17, cz + dz, 'gold_block', 11, 'Chandelier Gold Arm');
      set(dx, 16, cz + dz, 'lantern', 11, 'Chandelier Lantern');
    }
    // Vibrant Rainbow Wool & Stained Glass Cascade ring (5x5 diamond at Y = 17)
    const ringCoords: [number, number][] = [
      [-2, 0],
      [-1, -1],
      [0, -2],
      [1, -1],
      [2, 0],
      [1, 1],
      [0, 2],
      [-1, 1],
    ];
    ringCoords.forEach(([dx, dz], rIdx) => {
      const mat =
        rIdx % 2 === 0
          ? RAINBOW_WOOL_ORDER[(rIdx + idx) % RAINBOW_WOOL_ORDER.length]
          : RAINBOW_GLASS_ORDER[(rIdx + idx) % RAINBOW_GLASS_ORDER.length];
      set(dx, 17, cz + dz, mat, 11, 'Rainbow Chandelier Cascade');
      if (rIdx % 2 === 0) {
        set(dx, 16, cz + dz, RAINBOW_GLASS_ORDER[(rIdx + 2) % RAINBOW_GLASS_ORDER.length], 11, 'Rainbow Fringe');
      }
    });
  });

  // Interior Rainbow Banners on the Nave Pillars (X = ±4, Z = 11, 15, 19, Y = 12..13)
  [11, 15, 19].forEach((bz, bIdx) => {
    for (const side of [-1, 1]) {
      const bannerColor = RAINBOW_WOOL_ORDER[(bIdx * 2 + (side > 0 ? 1 : 0)) % RAINBOW_WOOL_ORDER.length];
      set(side * 4, 13, bz, bannerColor, 11, 'Interior Rainbow Banner');
      set(side * 4, 12, bz, bannerColor, 11, 'Interior Rainbow Banner');
    }
  });

  // =========================================================================
  // STEP 12 (Stage 8B): Courtyard Fence, Cherry Blossom & Oak Trees, Flower Garden
  // =========================================================================
  for (let x = -16; x <= 16; x++) {
    for (const fz of [-5, 46]) {
      if (fz === -5 && Math.abs(x) <= 3) continue;
      set(x, 1, fz, 'diorite_wall', 12, 'Courtyard Fence');
      if (Math.abs(x) % 5 === 0 || Math.abs(x) === 16) {
        set(x, 2, fz, 'gold_block', 12, 'Fence Post Cap');
        set(x, 3, fz, 'lantern', 12, 'Garden Lantern');
      }
    }
  }
  for (let z = -5; z <= 46; z++) {
    for (const fx of [-16, 16]) {
      set(fx, 1, z, 'diorite_wall', 12, 'Courtyard Fence');
      if ((z + 5) % 6 === 0) {
        set(fx, 2, z, 'gold_block', 12, 'Fence Post Cap');
        set(fx, 3, z, 'lantern', 12, 'Garden Lantern');
      }
    }
  }

  const placeTree = (tx: number, tz: number, isCherry: boolean) => {
    const leafMat = isCherry ? 'cherry_leaves' : 'oak_leaves';
    const trunkH = isCherry ? 5 : 4;
    for (let y = 1; y <= trunkH; y++) {
      set(tx, y, tz, 'oak_log', 12, isCherry ? 'Cherry Tree Trunk' : 'Oak Tree Trunk');
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
        set(tx + dx, trunkH, tz + dz, leafMat, 12, isCherry ? 'Cherry Blossom Canopy' : 'Oak Tree Canopy');
        set(tx + dx, trunkH + 1, tz + dz, leafMat, 12, isCherry ? 'Cherry Blossom Canopy' : 'Oak Tree Canopy');
      }
    }
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        set(tx + dx, trunkH + 2, tz + dz, leafMat, 12, isCherry ? 'Cherry Blossom Canopy' : 'Oak Tree Canopy');
      }
    }
    set(tx, trunkH + 3, tz, leafMat, 12, isCherry ? 'Cherry Blossom Top' : 'Oak Tree Top');
  };

  placeTree(-13, -3, true);
  placeTree(13, -3, true);
  placeTree(-13, 14, false);
  placeTree(13, 14, false);
  placeTree(-13, 38, true);
  placeTree(13, 38, true);
  placeTree(-8, 43, false);
  placeTree(8, 43, false);

  const flowerSpots: [number, number][] = [
    [-6, -3],
    [-4, -2],
    [4, -2],
    [6, -3],
    [-9, -2],
    [9, -2],
    [-13, 7],
    [13, 7],
    [-12, 18],
    [12, 18],
    [-14, 28],
    [14, 28],
    [-11, 35],
    [11, 35],
    [-4, 44],
    [0, 44],
    [4, 44],
  ];
  for (const [fx, fz] of flowerSpots) {
    set(fx, 1, fz, 'flower_patch', 12, 'Flowers & Pink Petals');
  }

  return Array.from(map.values());
}

export function tallyBlocks(voxels: Voxel[], filterStepId?: number): { blockId: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const v of voxels) {
    if (filterStepId !== undefined && v.stepId !== filterStepId) continue;
    counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([blockId, count]) => ({ blockId, count }))
    .sort((a, b) => b.count - a.count);
}
