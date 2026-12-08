import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

function buildLegoStoreVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    map.set(`${x},${y},${z}`, { x, y, z, blockId, stepId, label });
  };

  // =========================================================================
  // STEP 1: City Sidewalk Plaza, Street Curb & Green Baseplate Floor (Y = 0..1)
  // =========================================================================
  for (let x = -12; x <= 12; x++) {
    for (let z = -12; z <= 12; z++) {
      const isStreet = z <= -11;
      const isCurb = z === -10;
      const isCrosswalk = isStreet && Math.abs(x) <= 3 && x % 2 === 0;
      const inStoreFootprint = x >= -9 && x <= 9 && z >= -6 && z <= 9;

      if (isStreet) {
        set(x, 0, z, isCrosswalk ? 'white_concrete' : 'gray_concrete', 1, isCrosswalk ? 'Street Crosswalk' : 'City Road');
      } else if (isCurb) {
        set(x, 0, z, 'polished_deepslate', 1, 'Sidewalk Curb');
      } else if (inStoreFootprint) {
        set(x, 0, z, 'gray_concrete', 1, 'Store Subfloor');
      } else {
        // Checkerboard city plaza sidewalk tiles
        const isTile = (x + z) % 2 === 0;
        set(x, 0, z, isTile ? 'light_gray_concrete' : 'smooth_quartz', 1, 'City Plaza Sidewalk');
      }
    }
  }

  // Showroom Baseplate Floor at Y = 1 (X = -9..+9, Z = -6..+9)
  for (let x = -9; x <= 9; x++) {
    for (let z = -6; z <= 9; z++) {
      const isPerimeter = x === -9 || x === 9 || z === -6 || z === 9;
      const isEntryMat = z === -6 && Math.abs(x) <= 2;
      if (isEntryMat) {
        set(x, 1, z, 'red_concrete', 1, 'Welcome Entrance Mat');
      } else if (isPerimeter) {
        set(x, 1, z, 'gray_concrete', 1, 'Storefront Plinth');
      } else {
        // Cheerful showroom checkerboard baseplate (White Concrete + Light Gray + colorful center aisle studs)
        const isAisle = Math.abs(x) <= 1 && z <= 5;
        if (isAisle) {
          set(x, 1, z, z % 2 === 0 ? 'yellow_concrete' : 'white_concrete', 1, 'Showroom Main Aisle');
        } else {
          set(x, 1, z, (x + z) % 2 === 0 ? 'white_concrete' : 'light_gray_concrete', 1, 'Showroom Tile Floor');
        }
      }
    }
  }

  // =========================================================================
  // STEP 2: Bright Yellow Flagship Walls & Panoramic Showcase Windows (Y = 2..7)
  // =========================================================================
  for (let y = 2; y <= 7; y++) {
    for (let x = -9; x <= 9; x++) {
      for (let z = -6; z <= 9; z++) {
        const onPerimeter = x === -9 || x === 9 || z === -6 || z === 9;
        if (!onPerimeter) continue;

        const isCorner = (x === -9 || x === 9) && (z === -6 || z === 9);
        const isDoorway = z === -6 && Math.abs(x) <= 2 && y <= 5;
        const isFrontWindow =
          z === -6 &&
          y >= 3 &&
          y <= 6 &&
          ((x >= -8 && x <= -4) || (x >= 4 && x <= 8));
        const isSideWindow =
          (x === -9 || x === 9) &&
          y >= 3 &&
          y <= 5 &&
          ((z >= -4 && z <= -1) || (z >= 2 && z <= 5));

        if (isDoorway) continue;

        if (y === 7) {
          // Signature bright red & white upper header band wrapping the whole store
          set(x, y, z, (x + z) % 4 === 0 ? 'white_concrete' : 'red_concrete', 2, 'Storefront Header Band');
        } else if (isCorner) {
          set(x, y, z, y === 2 ? 'gray_concrete' : 'yellow_concrete', 2, 'Flagship Corner Pier');
        } else if (isFrontWindow || isSideWindow) {
          set(x, y, z, 'clear_glass', 2, 'Panoramic Showcase Window');
        } else if (z === -6 && Math.abs(x) === 3 && y <= 6) {
          set(x, y, z, 'red_concrete', 2, 'Entrance Door Frame');
        } else if (z === -6 && Math.abs(x) <= 2 && y === 6) {
          set(x, y, z, 'red_concrete', 2, 'Entrance Transom Beam');
        } else if (y === 2) {
          set(x, y, z, 'gray_concrete', 2, 'Exterior Kick Plate');
        } else {
          set(x, y, z, 'yellow_concrete', 2, 'Yellow Flagship Wall');
        }
      }
    }
  }

  // =========================================================================
  // STEP 3: Iconic Rainbow Pick-a-Brick Wall & Boxed Set Shelving (Y = 2..6)
  // =========================================================================
  // Rear Rainbow Pick-a-Brick Wall (Z = 8, X = -7..+7, Y = 2..6)
  const pickColors = [
    'red_concrete',
    'orange_wool',
    'yellow_concrete',
    'lime_concrete',
    'light_blue_wool',
    'blue_concrete',
    'purple_wool',
    'pink_concrete',
  ];
  for (let x = -8; x <= 8; x++) {
    set(x, 2, 8, 'white_concrete', 3, 'Pick-a-Brick Base Cabinet');
    set(x, 6, 8, x % 2 === 0 ? 'glowstone' : 'white_concrete', 3, 'Pick-a-Brick Light Valance');
    for (let y = 3; y <= 5; y++) {
      if (x === -8 || x === 8 || x === 0) {
        set(x, y, 8, 'white_concrete', 3, 'Pick-a-Brick Divider');
      } else {
        const idx = Math.abs(x + 7) % pickColors.length;
        set(x, y, 8, pickColors[idx], 3, 'Pick-a-Brick Color Bin');
      }
    }
  }

  // Left & Right Retail Boxed-Set Shelves (X = -8 & X = +8, Z = -2..+6, Y = 2..5)
  const boxColors = ['blue_concrete', 'red_concrete', 'yellow_concrete', 'lime_concrete', 'pink_wool'];
  for (const sx of [-8, 8]) {
    for (let z = -2; z <= 6; z++) {
      set(sx, 2, z, 'white_concrete', 3, 'Retail Shelf Base');
      set(sx, 4, z, 'white_concrete', 3, 'Retail Shelf Tier');
      const box = boxColors[Math.abs(z + sx) % boxColors.length];
      set(sx, 3, z, z % 3 === 0 ? 'white_concrete' : box, 3, 'Boxed LEGO Set');
      set(sx, 5, z, z % 2 === 0 ? box : 'clear_glass', 3, 'Display Case Box');
    }
  }

  // =========================================================================
  // STEP 4: Build-a-Minifigure Tables, Checkout & Window Displays (Y = 2..5)
  // =========================================================================
  // Left Build Play Table (Blue Brick Table at X = -5..-3, Z = 1..3)
  for (let x = -5; x <= -3; x++) {
    for (let z = 1; z <= 3; z++) {
      set(x, 2, z, 'blue_concrete', 4, 'Build-a-Minifigure Table');
      if (x === -4 && z === 2) {
        set(x, 3, z, 'yellow_concrete', 4, 'Center Brick Bin');
      }
    }
  }
  // Right Build Play Table (Red Brick Table at X = +3..+5, Z = 1..3)
  for (let x = 3; x <= 5; x++) {
    for (let z = 1; z <= 3; z++) {
      set(x, 2, z, 'red_concrete', 4, 'Play & Build Table');
      if (x === 4 && z === 2) {
        set(x, 3, z, 'lime_concrete', 4, 'Center Brick Bin');
      }
    }
  }
  // Colorful kids' play stools around the tables
  for (const [sx, sz, col] of [
    [-6, 2, 'yellow_concrete'],
    [-4, 4, 'lime_concrete'],
    [6, 2, 'yellow_concrete'],
    [4, 4, 'blue_concrete'],
  ] as const) {
    set(sx, 2, sz, col, 4, 'Builder Stool');
  }

  // Modern Checkout Counter near front-left (X = -7..-4, Z = -3)
  for (let x = -7; x <= -4; x++) {
    set(x, 2, -3, x === -7 || x === -4 ? 'yellow_concrete' : 'white_concrete', 4, 'Checkout Counter');
  }
  set(-6, 3, -3, 'gray_concrete', 4, 'Cash Register');
  set(-4, 3, -3, 'lantern', 4, 'Counter Lamp');

  // Front Left Window Display: Mini Brick Castle (X = -7..-5, Z = -5, Y = 2..5)
  for (let x = -7; x <= -5; x++) {
    set(x, 2, -5, 'white_concrete', 4, 'Window Display Pedestal');
    set(x, 3, -5, 'smooth_quartz', 4, 'Mini Display Castle');
  }
  set(-7, 4, -5, 'smooth_quartz', 4, 'Castle Tower');
  set(-5, 4, -5, 'smooth_quartz', 4, 'Castle Tower');
  set(-7, 5, -5, 'blue_concrete', 4, 'Castle Spire');
  set(-5, 5, -5, 'blue_concrete', 4, 'Castle Spire');
  set(-6, 4, -5, 'gold_block', 4, 'Castle Gatehouse');

  // Front Right Window Display: Cute Brick Green Dragon (X = +5..+7, Z = -5, Y = 2..5)
  for (let x = 5; x <= 7; x++) {
    set(x, 2, -5, 'white_concrete', 4, 'Window Display Pedestal');
  }
  set(5, 3, -5, 'lime_concrete', 4, 'Brick Dragon Tail');
  set(6, 3, -5, 'lime_concrete', 4, 'Brick Dragon Body');
  set(7, 3, -5, 'yellow_concrete', 4, 'Brick Dragon Belly');
  set(6, 4, -5, 'lime_concrete', 4, 'Brick Dragon Neck');
  set(7, 4, -5, 'lime_concrete', 4, 'Brick Dragon Head');
  set(7, 5, -5, 'red_concrete', 4, 'Brick Dragon Crest');

  // =========================================================================
  // STEP 5: Watertight Ceiling, Recessed Track Lights & Roof Parapet (Y = 6..9)
  // =========================================================================
  // Front overhanging entrance rain awning (Z = -7, X = -3..+3, Y = 6)
  for (let x = -3; x <= 3; x++) {
    set(x, 6, -7, x % 2 === 0 ? 'red_concrete' : 'white_concrete', 5, 'Entrance Awning');
  }

  // Solid watertight ceiling deck across full store footprint at Y = 8 (zero leaks!)
  for (let x = -9; x <= 9; x++) {
    for (let z = -6; z <= 9; z++) {
      const isPerimeter = x === -9 || x === 9 || z === -6 || z === 9;
      const isLightTile =
        !isPerimeter &&
        (x === -5 || x === 0 || x === 5) &&
        (z === -3 || z === 1 || z === 5);
      if (isPerimeter) {
        set(x, 8, z, 'red_concrete', 5, 'Roof Parapet Wall');
      } else if (isLightTile) {
        set(x, 8, z, 'glowstone', 5, 'Showroom Track Light');
      } else {
        set(x, 8, z, 'white_concrete', 5, 'Watertight Showroom Ceiling');
      }
    }
  }
  // Upper parapet coping trim at Y = 9 around the perimeter
  for (let x = -9; x <= 9; x++) {
    set(x, 9, -6, 'white_concrete', 5, 'Roof Coping Trim');
    set(x, 9, 9, 'white_concrete', 5, 'Roof Coping Trim');
  }
  for (let z = -6; z <= 9; z++) {
    set(-9, 9, z, 'white_concrete', 5, 'Roof Coping Trim');
    set(9, 9, z, 'white_concrete', 5, 'Roof Coping Trim');
  }

  // =========================================================================
  // STEP 6: Iconic Red & Yellow Brick Logo Storefront Marquee (Y = 8..13)
  // =========================================================================
  // Giant square red marquee sign mounted centered above the front door (X = -5..+5, Z = -7, Y = 8..13)
  for (let x = -5; x <= 5; x++) {
    for (let y = 8; y <= 13; y++) {
      const isBorder = x === -5 || x === 5 || y === 8 || y === 13;
      if (isBorder) {
        set(x, y, -7, y === 13 || y === 8 ? 'white_concrete' : 'yellow_concrete', 6, 'Marquee Border Frame');
      } else {
        set(x, y, -7, 'red_concrete', 6, 'Flagship Red Marquee');
      }
      // Solid rear structural backing at Z = -6
      set(x, y, -6, 'red_concrete', 6, 'Marquee Structural Backing');
    }
  }
  // Crisp stylized pixel-block "B / L" yellow-and-white emblem lettering on the marquee face (Z = -8)
  const logoPixels: [number, number, string][] = [
    // Stylized "L"
    [-3, 12, 'white_concrete'],
    [-3, 11, 'white_concrete'],
    [-3, 10, 'white_concrete'],
    [-3, 9, 'white_concrete'],
    [-2, 9, 'white_concrete'],
    // Stylized 2x2 golden brick icon in center
    [0, 11, 'yellow_concrete'],
    [1, 11, 'yellow_concrete'],
    [0, 10, 'yellow_concrete'],
    [1, 10, 'yellow_concrete'],
    [0, 12, 'glowstone'],
    [1, 12, 'glowstone'],
    // Accent stud on right
    [3, 11, 'white_concrete'],
    [3, 10, 'white_concrete'],
    [3, 9, 'white_concrete'],
  ];
  for (const [lx, ly, mat] of logoPixels) {
    set(lx, ly, -8, mat, 6, 'Marquee Brick Emblem');
  }

  // =========================================================================
  // STEP 7: Giant Stackable 2×4 LEGO Bricks Roof Sculpture (Y = 9..16)
  // =========================================================================
  // Helper to stamp an authentic oversized 2x4 LEGO brick (8 long × 4 wide × 3 tall + 8 studs on top!)
  const stampGiantBrick = (
    x0: number,
    y0: number,
    z0: number,
    lengthX: number,
    widthZ: number,
    colorId: string,
    brickLabel: string
  ) => {
    for (let dx = 0; dx < lengthX; dx++) {
      for (let dz = 0; dz < widthZ; dz++) {
        for (let dy = 0; dy < 3; dy++) {
          set(x0 + dx, y0 + dy, z0 + dz, colorId, 7, brickLabel);
        }
      }
    }
    // 2 rows × 4 columns of raised LEGO studs on top (at y0 + 3)
    for (let sx = 0; sx < lengthX; sx += 2) {
      for (let sz = 0; sz < widthZ; sz += 2) {
        set(x0 + sx, y0 + 3, z0 + sz, colorId, 7, `${brickLabel} Stud`);
      }
    }
  };

  // Giant Blue 2×4 Brick on the left roof (X = -8..-1, Z = -2..+1, Y = 9..12)
  stampGiantBrick(-8, 9, -2, 8, 4, 'blue_concrete', 'Giant Blue 2×4 Brick');

  // Giant Lime Green 2×4 Brick on the right roof (X = +1..+8, Z = +2..+5, Y = 9..12)
  stampGiantBrick(1, 9, 2, 8, 4, 'lime_concrete', 'Giant Green 2×4 Brick');

  // Giant Yellow 2×4 Brick stacked heroically across both (X = -4..+3, Z = 0..+3, Y = 12..15)
  stampGiantBrick(-4, 12, 0, 8, 4, 'yellow_concrete', 'Giant Yellow 2×4 Brick');

  // =========================================================================
  // STEP 8: Giant Sidewalk Minifigure Statue, Street Lamps & Planters (Y = 1..9)
  // =========================================================================
  // Giant Brick-Built Minifigure Greeter Statue on the right plaza (X = 6..8, Z = -9)
  // Feet & Blue Legs (Y = 1..3)
  set(6, 1, -9, 'blue_concrete', 8, 'Minifigure Foot');
  set(8, 1, -9, 'blue_concrete', 8, 'Minifigure Foot');
  set(6, 2, -9, 'blue_concrete', 8, 'Minifigure Leg');
  set(8, 2, -9, 'blue_concrete', 8, 'Minifigure Leg');
  for (let x = 6; x <= 8; x++) {
    set(x, 3, -9, 'blue_concrete', 8, 'Minifigure Hips');
  }
  // Red Torso & Waving Yellow Hands (Y = 4..6)
  for (let x = 6; x <= 8; x++) {
    for (let y = 4; y <= 6; y++) {
      set(x, y, -9, 'red_concrete', 8, 'Minifigure Torso');
    }
  }
  // Left & Right Arms + Waving Hand
  set(5, 6, -9, 'red_concrete', 8, 'Minifigure Arm');
  set(5, 7, -9, 'yellow_concrete', 8, 'Waving Minifigure Hand');
  set(9, 5, -9, 'red_concrete', 8, 'Minifigure Arm');
  set(9, 4, -9, 'yellow_concrete', 8, 'Minifigure Hand');
  // Yellow Minifigure Head & Iconic Top Stud (Y = 7..9)
  for (let x = 6; x <= 8; x++) {
    set(x, 7, -9, 'yellow_concrete', 8, 'Minifigure Head');
    set(x, 8, -9, x === 7 ? 'yellow_concrete' : 'yellow_concrete', 8, 'Minifigure Head');
  }
  set(7, 9, -9, 'yellow_concrete', 8, 'Minifigure Head Stud');

  // Sidewalk Street Lamps flanking the plaza (-10, -9) and (+11, -9)
  for (const lx of [-10, 11]) {
    set(lx, 1, -9, 'polished_deepslate', 8, 'Street Lamp Base');
    for (let y = 2; y <= 5; y++) {
      set(lx, y, -9, 'diorite_wall', 8, 'Street Lamp Post');
    }
    set(lx, 6, -9, 'glowstone', 8, 'Street Lamp Globe');
    set(lx, 7, -9, 'polished_deepslate', 8, 'Street Lamp Cap');
  }

  // Cheerful Brick Bench & Flowering Sidewalk Planters on the left plaza
  for (let x = -8; x <= -5; x++) {
    set(x, 1, -9, x === -8 || x === -5 ? 'red_concrete' : 'yellow_concrete', 8, 'Sidewalk Brick Bench');
  }
  for (const [px, pz] of [
    [-11, -7],
    [-11, -6],
    [11, -7],
    [11, -6],
  ]) {
    set(px, 1, pz, 'gray_concrete', 8, 'Plaza Planter Box');
    set(px, 2, pz, 'flower_patch', 8, 'Sidewalk Flowers');
  }

  return Array.from(map.values());
}

const LEGO_STORE_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Plaza & Floor',
    title: 'City Sidewalk Plaza, Crosswalk & Baseplate Floor',
    subtitle: 'Pave a crisp 25×25 city street corner with a zebra crosswalk, tiled plaza sidewalk, and a bright showroom floor inside.',
    dimensions: '25 × 25 blocks · Y 0–1',
    yRange: [0, 1],
    cameraPos: [-20, 16, -21],
    cameraTarget: [0, 1, 0],
    instructions: [
      {
        title: 'Lay the city street, crosswalk & sidewalk plaza',
        detail: 'Run Gray Concrete road across Z = -12..-11 with White Concrete crosswalk stripes, a Polished Deepslate curb at Z = -10, and checkerboard Light Gray & Quartz plaza tiles.',
        coords: 'X -12..+12, Z -12..+12, Y 0',
      },
      {
        title: 'Build the 19×16 store foundation & showroom aisle',
        detail: 'Outline X = -9..+9, Z = -6..+9 in Gray Concrete with a Red Concrete entrance mat at Z = -6 and a cheerful Yellow-and-White showroom center aisle.',
        coords: 'X -9..+9, Z -6..+9, Y 1',
      },
    ],
    kidJob: 'Let your 6-year-old place the Red welcome mat, the bright Yellow center aisle stripes, and the zebra crosswalk!',
    symmetryTip: 'Center the store footprint at X = 0 so the front entrance aligns straight with the street crosswalk.',
    blueprintId: 'showroom',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Yellow Walls',
    title: 'Bright Yellow Flagship Walls & Showcase Windows',
    subtitle: 'Raise glossy Yellow Concrete walls wrapped in a Red-and-White header band with wide floor-to-ceiling Clear Glass storefront windows.',
    dimensions: '19 × 16 blocks · Y 2–7',
    yRange: [2, 7],
    cameraPos: [-19, 13, -18],
    cameraTarget: [0, 4, 0],
    instructions: [
      {
        title: 'Raise Yellow Concrete walls & Red entrance frame',
        detail: 'Lay a Gray Concrete kick plate at Y = 2, stack bright Yellow Concrete up to Y = 6, leave a 5-wide doorway at X = -2..+2 framed in Red Concrete, and ring Y = 7 with a Red & White fascia band.',
        coords: 'X -9..+9, Z -6..+9, Y 2–7',
      },
      {
        title: 'Glaze panoramic showcase windows',
        detail: 'Fill the two big front display bays (X = -8..-4 and X = +4..+8, Y = 3..6) and side windows with Clear Glass.',
        coords: 'Front Z -6 & Sides X ±9, Y 3–6',
      },
    ],
    kidJob: 'Hand over the Clear Glass blocks so they can glaze both giant front display windows where the castle and dragon will live!',
    symmetryTip: 'Mirror both 5-wide front showcase windows equally around the Red entrance pillars at X = ±3.',
    blueprintId: 'showroom',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Pick-a-Brick',
    title: 'Rainbow Pick-a-Brick Wall & Boxed Set Shelving',
    subtitle: 'Stock the iconic back-wall Rainbow Pick-a-Brick color bins with Glowstone header lights and fill both side walls with colorful boxed sets.',
    dimensions: '17 × 11 blocks · Y 2–6',
    yRange: [2, 6],
    cameraPos: [0, 5.5, -5],
    cameraTarget: [0, 4, 8],
    instructions: [
      {
        title: 'Build the Rainbow Pick-a-Brick wall along Z = 8',
        detail: 'Set a White Concrete cabinet base at Y = 2, stack vertical columns of Red, Orange, Yellow, Lime, Light Blue, Blue, Purple, and Pink blocks across Y = 3–5, and cap Y = 6 with Glowstone uplights.',
        coords: 'X -8..+8, Z 8, Y 2–6',
      },
      {
        title: 'Stock the left & right retail shelves',
        detail: 'Build two-tier White Concrete shelving along X = -8 and X = +8 (Z = -2..+6) loaded with colorful primary-colored boxed sets.',
        coords: 'X ±8, Z -2..+6, Y 2–5',
      },
    ],
    kidJob: 'Favorite job in the whole build: let your 6-year-old pick the rainbow color order for every Pick-a-Brick column!',
    symmetryTip: 'Use the Inside camera preset or press W/S/A/D to walk straight inside the showroom while stocking the shelves.',
    blueprintId: 'showroom',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Play Tables',
    title: 'Build-a-Minifigure Tables, Checkout & Window Models',
    subtitle: 'Furnish the showroom with Blue & Red play tables, kids stools, a checkout counter, a mini display Castle, and a green Brick Dragon.',
    dimensions: '15 × 10 blocks · Y 2–5',
    yRange: [2, 5],
    cameraPos: [-11, 8, -11],
    cameraTarget: [0, 3, -1],
    instructions: [
      {
        title: 'Place the Blue & Red play tables and Checkout Counter',
        detail: 'Build twin 3×3 brick play tables in Blue (X = -5..-3) and Red (X = +3..+5) at Z = 1..3 with center brick bins and colorful stools. Add the Yellow-and-White checkout counter at X = -7..-4, Z = -3.',
        coords: 'Tables Z 1..3 · Checkout Z -3, Y 2–3',
      },
      {
        title: 'Build the Window Castle & Brick Green Dragon',
        detail: 'Place White Concrete pedestals behind both front windows (Z = -5): stack a Quartz & Blue mini-castle on the left (X = -7..-5) and a Lime Green dragon with a Red crest on the right (X = +5..+7).',
        coords: 'Left X -7..-5 · Right X +5..+7, Z -5',
      },
    ],
    kidJob: 'Let them invent their own window display sculptures—a green Brick Dragon, a mini rocket, or a pastel castle!',
    symmetryTip: 'Keep the center Yellow aisle (X = -1..+1) completely clear from the front door straight back to the Pick-a-Brick wall.',
    blueprintId: 'showroom',
  },
  {
    id: 5,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Ceiling & Roof',
    title: 'Watertight Showroom Ceiling, Track Lights & Awning',
    subtitle: 'Seal the entire roof deck with White Concrete, recessed Glowstone track lights, a crisp Red & White parapet, and a striped front rain awning.',
    dimensions: '19 × 17 blocks · Y 6–9',
    yRange: [6, 9],
    cameraPos: [18, 15, -15],
    cameraTarget: [0, 8, 1],
    instructions: [
      {
        title: 'Mount the striped Red & White entrance awning',
        detail: 'Project a 7-block awning out over the front sliding doors at Z = -7, Y = 6 alternating Red and White Concrete.',
        coords: 'X -3..+3, Z -7, Y 6',
      },
      {
        title: 'Pour the watertight ceiling deck & parapet trim',
        detail: 'Fill the entire roof slab at Y = 8 in White Concrete with a 3×3 grid of recessed Glowstone track lights, ring the outer edge with Red Concrete (Y 8) and White coping (Y 9).',
        coords: 'X -9..+9, Z -6..+9, Y 8–9',
      },
    ],
    kidJob: 'Have them place all 9 glowing ceiling light tiles in a neat 3×3 grid so the whole showroom sparkles bright!',
    symmetryTip: 'Switch to Inside view and tilt the camera upward to admire the glowing track light grid ceiling.',
    blueprintId: 'roof',
  },
  {
    id: 6,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Logo Marquee',
    title: 'Iconic Red & Yellow Brick Storefront Marquee',
    subtitle: 'Mount a bold square Red flagship marquee above the front awning framed in White & Yellow with glowing pixel-brick emblem lettering.',
    dimensions: '11 × 3 blocks · Y 8–13',
    yRange: [8, 13],
    cameraPos: [0, 12, -20],
    cameraTarget: [0, 10, -7],
    instructions: [
      {
        title: 'Build the 11×6 Red marquee signboard',
        detail: 'Stack a solid Red Concrete signboard above the entrance (X = -5..+5, Y = 8–13) at Z = -7 backed at Z = -6, bordered with White top/bottom strips and Yellow side frames.',
        coords: 'X -5..+5, Z -7..-6, Y 8–13',
      },
      {
        title: 'Add the raised pixel-brick emblem on Z = -8',
        detail: 'Project crisp White Concrete and glowing Yellow/Glowstone emblem blocks 1 block forward on Z = -8 so the sign casts real 3D shadows.',
        coords: 'X -3..+3, Z -8, Y 9–12',
      },
    ],
    kidJob: 'Let your co-builder customize the pixel emblem letters or initials right onto the big red storefront sign!',
    symmetryTip: 'Center the 11-block sign from X = -5 to X = +5 so it frames the 5-wide doorway evenly.',
    blueprintId: 'roof',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Giant Bricks',
    title: 'Giant Stackable 2×4 LEGO Bricks Roof Sculpture',
    subtitle: 'Top the flagship roof with three giant 8×4 studded LEGO bricks stacked together in classic primary Blue, Lime Green, and bright Yellow!',
    dimensions: '17 × 8 blocks · Y 9–15',
    yRange: [9, 15],
    cameraPos: [-18, 19, -15],
    cameraTarget: [0, 12, 1],
    instructions: [
      {
        title: 'Build the Giant Blue & Giant Green 2×4 roof bricks',
        detail: 'Stack an 8×4×3 Blue Concrete brick at X = -8..-1, Z = -2..+1 (Y = 9–11) and an 8×4×3 Lime Concrete brick at X = +1..+8, Z = +2..+5 (Y = 9–11), each topped with 8 evenly spaced studs at Y = 12.',
        coords: 'Blue X -8..-1 · Green X +1..+8, Y 9–12',
      },
      {
        title: 'Click the Giant Yellow 2×4 brick right on top',
        detail: 'Bridge an 8×4×3 Yellow Concrete brick across the center (X = -4..+3, Z = 0..+3, Y = 12–14) and finish with 8 iconic Yellow roof studs at Y = 15!',
        coords: 'X -4..+3, Z 0..+3, Y 12–15',
      },
    ],
    kidJob: 'Let them place every single raised stud on top of the giant Blue, Green, and Yellow rooftop bricks—or swap colors to their favorites!',
    symmetryTip: 'Place studs on every other block (2 rows of 4) so the giant bricks immediately read as authentic 2×4 LEGO pieces.',
    blueprintId: 'roof',
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Minifigure',
    title: 'Giant Sidewalk Minifigure Statue, Lamps & Planters',
    subtitle: 'Welcome shoppers with a waving brick-built Minifigure greeter on the front plaza, glowing sidewalk street lamps, a brick bench, and flower planters.',
    dimensions: '23 × 5 blocks · Y 1–9',
    yRange: [1, 9],
    cameraPos: [14, 10, -21],
    cameraTarget: [3, 5, -7],
    instructions: [
      {
        title: 'Build the Giant Waving Minifigure Greeter',
        detail: 'Stand Blue Concrete legs at X = 6..8, Z = -9 (Y 1–3), Red Concrete torso & arms (Y 4–6) with a waving Yellow hand at (5, 7, -9), and a classic 3×2 Yellow head crowned with a top stud at (7, 9, -9).',
        coords: 'X 5..9, Z -9, Y 1–9',
      },
      {
        title: 'Add sidewalk lamps, brick bench & flower planters',
        detail: 'Flank the storefront plaza with tall Diorite-and-Glowstone street lamps at X = -10 and X = +11, set a Red & Yellow brick bench on the left, and plant corner flower boxes.',
        coords: 'Front Plaza Z -9..-6, Y 1–7',
      },
    ],
    kidJob: 'Grand finale: let your 6-year-old build the waving Minifigure greeter statue and pick its shirt and pants colors!',
    symmetryTip: 'Use the Front camera preset to admire the full flagship storefront, giant rooftop bricks, and waving Minifigure together.',
    blueprintId: 'showroom',
  },
];

export const LEGO_STORE_PROJECT: BuildProject = {
  id: 'lego-flagship-store',
  projectNumber: '05',
  title: 'Flagship LEGO Store & Giant Bricks',
  shortTitle: 'LEGO Store',
  tagline:
    'A bright yellow flagship LEGO store packed with a Rainbow Pick-a-Brick wall, Build-a-Minifigure play tables, window dragon & castle displays, stacked giant 2×4 rooftop bricks, and a waving sidewalk Minifigure statue.',
  difficulty: 'Intermediate',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '60–75 min · Family Favorite',
  dimensionsLabel: '25 × 25 × 16',
  footprintCenter: [0, 0],
  footprintRadius: 20,
  heroPalette: [
    'yellow_concrete',
    'red_concrete',
    'blue_concrete',
    'lime_concrete',
    'white_concrete',
  ],
  phases: [
    { id: 1, title: 'Phase 1 · Plaza, Storefront & Pick-a-Brick', stageRange: 'Steps 1–4' },
    { id: 2, title: 'Phase 2 · Marquee, Giant Bricks & Minifigure', stageRange: 'Steps 5–8' },
  ],
  steps: LEGO_STORE_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [-19, 14, -22], target: [0, 6, -1] },
    { key: 'inside', label: 'Inside', pos: [0, 4.5, -5], target: [0, 4.2, 7] },
    { key: 'roof', label: 'Giant Bricks', pos: [-16, 20, -14], target: [0, 12, 1] },
    { key: 'statue', label: 'Minifigure', pos: [14, 9, -19], target: [6, 5, -8] },
    { key: 'top', label: 'Top', pos: [0, 38, -2], target: [0, 6, 0] },
  ],
  blueprints: [
    {
      id: 'showroom',
      label: 'Showroom & Plaza Plan',
      title: 'LEGO Store Showroom, Pick-a-Brick & Plaza Plan',
      subtitle: 'Slide from Y = 0 (Street & Plaza) through Y = 2–5 (Play Tables, Window Displays & Rainbow Pick-a-Brick Wall).',
      mode: 'top-down',
      xRange: [-11, 11],
      zRange: [-11, 9],
      yRange: [0, 8],
      defaultY: 3,
      linkedStepId: 3,
      layerDescription: (y) =>
        y === 0
          ? 'City Road, Crosswalk & Sidewalk Plaza'
          : y === 1
          ? 'Showroom Tile Floor & Main Yellow Aisle'
          : y === 2
          ? 'Play Tables, Checkout & Window Pedestals'
          : y <= 5
          ? 'Rainbow Pick-a-Brick Wall, Shelving & Window Models'
          : y === 6
          ? 'Front Awning, Showcase Headers & Minifigure Torso'
          : 'Red & White Header Fascia & Ceiling Deck',
    },
    {
      id: 'roof',
      label: 'Giant Roof Bricks Plan',
      title: 'Giant 2×4 Rooftop Bricks & Marquee Blueprint',
      subtitle: 'Inspect the exact placement of the oversized Blue, Green, and Yellow 2×4 roof bricks and their raised studs (Y = 8..15).',
      mode: 'top-down',
      xRange: [-9, 9],
      zRange: [-8, 9],
      yRange: [8, 15],
      defaultY: 12,
      linkedStepId: 7,
      layerDescription: (y) =>
        y === 8
          ? 'Watertight Showroom Ceiling & Recessed Glowstone Lights'
          : y <= 11
          ? 'Giant Blue & Lime Green 2×4 Roof Bricks + Red Marquee'
          : y === 12
          ? 'Blue & Green Studs + Giant Yellow Brick Base'
          : y <= 14
          ? 'Giant Yellow 2×4 Brick Body'
          : 'Top Yellow 2×4 Brick Studs',
    },
  ],
  referenceSheets: [],
  vanillaCorrections: [
    {
      draftText: 'Round LEGO Studs on Giant Bricks',
      issue: 'Minecraft blocks are square, so smooth circular studs do not exist in Vanilla.',
      vanillaFix: '1×1 Concrete full blocks (or matching Carpet/Buttons/Player Heads) spaced on a 2×4 grid read instantly as iconic LEGO studs',
      whereUsed: 'Step 7 Giant Rooftop 2×4 Bricks & Step 8 Minifigure Head',
    },
  ],
  buildVoxels: () => buildLegoStoreVoxels(),
};
