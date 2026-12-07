import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

function buildJapaneseConcreteDeckVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label?: string) => {
    map.set(`${x},${y},${z}`, { x, y, z, blockId, stepId, label });
  };

  // =========================================================================
  // STEP 1: Garden Enclosure, Raked Zen Gravel Court & Koi Pond Basin (Y = 0..3)
  // =========================================================================
  for (let x = -13; x <= 13; x++) {
    for (let z = -13; z <= 13; z++) {
      const inKoiPond =
        x >= 1 &&
        x <= 10 &&
        z >= -9 &&
        z <= 4 &&
        !(x === 1 && z === -9) &&
        !(x === 10 && z === -9) &&
        !(x === 10 && z >= 2) &&
        !(x === 1 && z === 4);

      const inZenCourt = x >= -11 && x <= -2 && z >= -9 && z <= 2;

      if (inKoiPond) {
        set(x, 0, z, 'water_block', 1, 'Koi Pond');
      } else if (inZenCourt) {
        // Raked karesansui gravel pattern with subtle smooth concrete wave bands
        const isBorder = x === -11 || x === -2 || z === -9 || z === 2;
        if (isBorder) {
          set(x, 0, z, 'polished_deepslate', 1, 'Zen Court Curb');
        } else {
          const isRakeLine = (z + 20) % 2 === 0;
          set(x, 0, z, isRakeLine ? 'gravel' : 'light_gray_concrete', 1, 'Raked Zen Gravel');
        }
      } else if (
        (x >= 0 && x <= 11 && z >= -10 && z <= 5) ||
        (x <= -11 && z >= -10 && z <= 10)
      ) {
        set(x, 0, z, (x + z) % 3 === 0 ? 'grass_block' : 'moss_block', 1, 'Mossy Pond Bank');
      } else {
        set(x, 0, z, 'grass_block', 1, 'Garden Lawn');
      }
    }
  }

  // Crisp Japanese plaster-and-slate garden privacy wall along back (Z = 12) & sides (X = ±12)
  for (let x = -12; x <= 12; x++) {
    set(x, 1, 12, 'polished_deepslate', 1, 'Garden Wall Plinth');
    set(x, 2, 12, 'white_concrete', 1, 'Stucco Garden Wall');
    set(x, 3, 12, 'polished_deepslate', 1, 'Wall Coping Cap');
  }
  for (let z = -6; z <= 12; z++) {
    for (const wx of [-12, 12]) {
      set(wx, 1, z, 'polished_deepslate', 1, 'Garden Wall Plinth');
      set(wx, 2, z, 'white_concrete', 1, 'Stucco Garden Wall');
      set(wx, 3, z, 'polished_deepslate', 1, 'Wall Coping Cap');
    }
  }

  // =========================================================================
  // STEP 2: Cantilevered Architectural Concrete Deck & Floating Steps (Y = 1..2)
  // =========================================================================
  // Recessed dark gray concrete support plinth at Y = 1 (inset 1 block along water/front for floating shadow reveal)
  for (let x = -10; x <= 10; x++) {
    for (let z = 4; z <= 10; z++) {
      set(x, 1, z, 'gray_concrete', 2, 'Deck Concrete Plinth');
    }
  }
  // Support pilings tucked cleanly under the cantilevered pond viewing terrace (X = 1..6, Z = 0..3)
  for (const [px, pz] of [
    [2, 1],
    [5, 1],
    [2, 3],
    [5, 3],
  ]) {
    set(px, 1, pz, 'gray_concrete', 2, 'Cantilever Pier Piling');
  }
  // Hidden warm edge under-glow beneath the cantilevered concrete lip
  for (const [gx, gz] of [
    [-8, 3],
    [-4, 3],
    [0, 3],
    [3, 0],
    [5, 0],
  ]) {
    set(gx, 1, gz, 'glowstone', 2, 'Recessed Deck Uplight');
  }

  // Main architectural poured concrete deck slab at Y = 2 (X = -11..+10, Z = 3..11)
  for (let x = -11; x <= 10; x++) {
    for (let z = 3; z <= 11; z++) {
      const isPerimeter = x === -11 || x === 10 || z === 3 || z === 11;
      const inWoodInlay = x >= -9 && x <= -2 && z >= 5 && z <= 9;
      const inTeaTatami = x >= 3 && x <= 9 && z >= 5 && z <= 9;
      if (inWoodInlay) {
        set(x, 2, z, 'spruce_planks', 2, 'Cedar Slat Deck Inlay');
      } else if (inTeaTatami) {
        set(x, 2, z, 'light_gray_concrete', 2, 'Pavilion Concrete Base');
      } else {
        set(x, 2, z, isPerimeter ? 'gray_concrete' : 'light_gray_concrete', 2, 'Architectural Concrete Deck');
      }
    }
  }

  // Cantilevered Pond Viewing Terrace extending over the Koi Pond (X = 1..6, Z = -1..+2, Y = 2)
  for (let x = 1; x <= 6; x++) {
    for (let z = -1; z <= 2; z++) {
      const isEdge = x === 1 || x === 6 || z === -1;
      set(x, 2, z, isEdge ? 'gray_concrete' : 'light_gray_concrete', 2, 'Cantilevered Pond Terrace');
    }
  }

  // Floating wide concrete entry steps from Zen Court up to Deck (X = -7..-3, Z = 2, Y = 1)
  for (let x = -7; x <= -3; x++) {
    set(x, 1, 2, x === -7 || x === -3 ? 'polished_deepslate' : 'light_gray_concrete', 2, 'Floating Concrete Step');
  }

  // =========================================================================
  // STEP 3: Frameless Glass Railings, Lounge Bench & Slatted Pergola (Y = 3..7)
  // =========================================================================
  // Frameless Clear Glass balustrade along the cantilevered pond terrace
  for (let x = 1; x <= 6; x++) {
    set(x, 3, -1, x === 1 || x === 6 ? 'polished_deepslate' : 'clear_glass', 3, 'Glass Deck Balustrade');
  }
  for (let z = 0; z <= 2; z++) {
    set(1, 3, z, 'clear_glass', 3, 'Glass Deck Balustrade');
    set(6, 3, z, z === 2 ? 'polished_deepslate' : 'clear_glass', 3, 'Glass Deck Balustrade');
  }
  // Subtle concrete planter curb on the far-west deck edge (X = -11, Z = 3..10)
  for (let z = 4; z <= 10; z++) {
    set(-11, 3, z, z % 2 === 0 ? 'gray_concrete' : 'moss_block', 3, 'Concrete Edge Planter');
  }

  // Minimalist Sunken Concrete-and-Cedar Lounge Seating (X = -9..-2, Z = 5..9)
  // Back L-sofa along Z = 9 and X = -9
  for (let x = -9; x <= -3; x++) {
    set(x, 3, 9, x === -9 || x === -3 ? 'spruce_planks' : 'white_wool', 3, 'Deck Lounge Sofa');
  }
  for (let z = 6; z <= 8; z++) {
    set(-9, 3, z, z === 6 ? 'spruce_planks' : 'white_wool', 3, 'Deck Lounge Sofa');
  }
  // Low slate fire pit coffee table at (-6..-5, 3, 7)
  set(-6, 3, 7, 'polished_deepslate', 3, 'Slate Fire Table');
  set(-5, 3, 7, 'glowstone', 3, 'Minimalist Fire Core');
  set(-5, 4, 7, 'candle', 3, 'Table Flame Accent');

  // Open-Slat Architectural Pergola over the Lounge (X = -10..-1, Z = 4..10, Y = 3..7)
  for (const [cx, cz] of [
    [-10, 4],
    [-1, 4],
    [-10, 10],
    [-1, 10],
  ]) {
    for (let y = 3; y <= 6; y++) {
      set(cx, y, cz, y === 3 ? 'polished_deepslate' : 'gray_concrete', 3, 'Pergola Concrete Column');
    }
  }
  // Perimeter pergola frame beams at Y = 7
  for (let x = -10; x <= -1; x++) {
    set(x, 7, 4, 'gray_concrete', 3, 'Pergola Header Beam');
    set(x, 7, 10, 'gray_concrete', 3, 'Pergola Header Beam');
  }
  for (let z = 4; z <= 10; z++) {
    set(-10, 7, z, 'gray_concrete', 3, 'Pergola Side Beam');
    set(-1, 7, z, 'gray_concrete', 3, 'Pergola Side Beam');
  }
  // Parallel warm Cedar/Spruce shade louvers across Y = 7
  for (let x = -8; x <= -2; x += 2) {
    for (let z = 5; z <= 9; z++) {
      set(x, 7, z, 'spruce_planks', 3, 'Timber Pergola Slats');
    }
  }

  // =========================================================================
  // STEP 4: Arched Wood Garden Bridge, Swimming Koi Fishes & Zen Boulders (Y = 1..5)
  // =========================================================================
  // Karesansui Zen Boulder Group 1 (Western focal triad)
  set(-8, 1, -5, 'polished_deepslate', 4, 'Zen Focal Boulder');
  set(-8, 2, -5, 'cobblestone', 4, 'Zen Boulder Crest');
  set(-9, 1, -5, 'moss_block', 4, 'Zen Moss Collar');
  set(-7, 1, -5, 'cobblestone', 4, 'Zen Companion Stone');
  set(-8, 1, -4, 'moss_block', 4, 'Zen Moss Collar');

  // Zen Boulder Group 2 (Front-right gravel accent)
  set(-4, 1, -6, 'cobblestone', 4, 'Zen Accent Stone');
  set(-3, 1, -6, 'moss_block', 4, 'Zen Moss Cushion');

  // Prominent Arched Japanese Wood Bridge spanning across the Koi Pond (X = 0..9, Z = -6..-4)
  // Approaches at X=0 & X=9 (Y=1), rising arch X=1..2 & X=7..8 (Y=2), center arch crest X=3..6 (Y=3)
  for (let x = 0; x <= 9; x++) {
    const distFromCenter = Math.abs(x - 4.5);
    const deckY = distFromCenter <= 1.6 ? 3 : distFromCenter <= 3.6 ? 2 : 1;

    for (let z = -6; z <= -4; z++) {
      const isSide = z === -6 || z === -4;
      // Warm wooden plank walkway framed by darker Spruce side beams
      set(
        x,
        deckY,
        z,
        isSide ? 'spruce_planks' : x % 2 === 0 ? 'oak_planks' : 'birch_planks',
        4,
        isSide ? 'Wood Bridge Side Beam' : 'Wood Bridge Plank Deck'
      );

      // Curved structural wooden arch ribs underneath the rising steps
      if (isSide && deckY >= 2 && (x === 1 || x === 3 || x === 6 || x === 8)) {
        set(x, deckY - 1, z, 'spruce_planks', 4, 'Bridge Timber Arch Rib');
      }

      // Wooden railings, Oak Log newel posts, and warm crest lanterns along both sides
      if (isSide) {
        const isPost = x === 0 || x === 3 || x === 6 || x === 9;
        set(
          x,
          deckY + 1,
          z,
          isPost ? 'oak_log' : 'oak_planks',
          4,
          isPost ? 'Wood Bridge Post' : 'Wood Bridge Handrail'
        );
        if (x === 3 || x === 6) {
          set(x, deckY + 2, z, 'lantern', 4, 'Wood Bridge Lantern');
        }
      }
    }
  }
  // Natural timber pier footings anchoring the bridge ends cleanly into the pond
  for (const [px, pz] of [
    [1, -6],
    [1, -4],
    [8, -6],
    [8, -4],
  ]) {
    set(px, 0, pz, 'oak_log', 4, 'Bridge Timber Piling');
  }

  // Natural Slate Stepping Stones leading from the east bridge exit to the East Deck
  for (const [sx, sz] of [
    [9, -2],
    [8, -1],
    [9, 1],
    [8, 2],
  ]) {
    set(sx, 0, sz, 'polished_deepslate', 4, 'Pond Bank Stepping Stone');
  }

  // School of 10 Vibrant Swimming Koi Fishes (Orange/White & Gold/Crimson) gliding through the Koi Pond!
  const koiFishes: [number, number, 'koi_orange' | 'koi_gold', string][] = [
    [3, -2, 'koi_orange', 'Kohaku Koi Fish (Orange & White)'],
    [5, -3, 'koi_gold', 'Yamabuki Koi Fish (Gold & Crimson)'],
    [2, -8, 'koi_orange', 'Kohaku Koi Fish (Orange & White)'],
    [4, -7, 'koi_gold', 'Yamabuki Koi Fish (Gold & Crimson)'],
    [6, -8, 'koi_orange', 'Kohaku Koi Fish (Orange & White)'],
    [8, -7, 'koi_gold', 'Yamabuki Koi Fish (Gold & Crimson)'],
    [7, -2, 'koi_orange', 'Kohaku Koi Fish (Orange & White)'],
    [8, 0, 'koi_gold', 'Yamabuki Koi Fish (Gold & Crimson)'],
    [4, -5, 'koi_orange', 'Koi Fish Swimming Under Bridge'],
    [2, -3, 'koi_gold', 'Koi Fish Beside Concrete Deck'],
  ];
  for (const [fx, fz, fishBlock, fishLabel] of koiFishes) {
    set(fx, 1, fz, fishBlock, 4, fishLabel);
  }

  // Floating Pond Lily Pads (Moss accent pads)
  for (const [lx, lz] of [
    [2, -7],
    [7, -8],
    [9, -3],
    [7, 1],
  ]) {
    set(lx, 1, lz, 'moss_block', 4, 'Pond Lily Pad');
  }

  // =========================================================================
  // STEP 5: Shoji Tea Room Pavilion Walls & Tatami Interior (Y = 2..6)
  // =========================================================================
  // Tatami floor inside the Tea Pavilion (X = 3..9, Z = 5..9, Y = 2)
  for (let x = 3; x <= 9; x++) {
    for (let z = 5; z <= 9; z++) {
      const isBorder = x === 3 || x === 9 || z === 5 || z === 9;
      set(x, 2, z, isBorder ? 'lime_wool' : 'birch_planks', 5, 'Woven Tatami Floor');
    }
  }

  // Tea Pavilion Perimeter Walls (X = 2..10, Z = 4..10, Y = 3..6)
  for (let y = 3; y <= 6; y++) {
    for (let x = 2; x <= 10; x++) {
      for (let z = 4; z <= 10; z++) {
        const onEdge = x === 2 || x === 10 || z === 4 || z === 10;
        if (!onEdge) continue;
        const isCorner = (x === 2 || x === 10) && (z === 4 || z === 10);
        // Wide open sliding doorway facing the pond terrace (Z = 4, X = 5..7, Y = 3..5)
        const isFrontEntry = z === 4 && x >= 5 && x <= 7 && y <= 5;
        // Side deck pass-through window/opening facing the pergola lounge (X = 2, Z = 6..8, Y = 3..5)
        const isDeckEntry = x === 2 && z >= 6 && z <= 8 && y <= 5;

        if (isFrontEntry || isDeckEntry) continue;

        if (isCorner) {
          set(x, y, z, 'spruce_planks', 5, 'Pavilion Timber Post');
        } else if (y === 3) {
          set(x, y, z, 'gray_concrete', 5, 'Pavilion Kick Wall');
        } else if (y === 6) {
          set(x, y, z, 'spruce_planks', 5, 'Pavilion Top Beam');
        } else {
          // Shoji translucent paper screens & clear glass overlooking the Koi Pond
          const isGlass = (z === 4 && (x === 3 || x === 4 || x === 8 || x === 9)) || (x === 10 && z >= 6 && z <= 8);
          set(x, y, z, isGlass ? 'clear_glass' : 'white_concrete', 5, isGlass ? 'Pond View Sliding Glass' : 'Shoji Screen Wall');
        }
      }
    }
  }

  // Low Japanese Tea Table & Warm Lantern inside the Chashitsu
  set(6, 3, 7, 'spruce_planks', 5, 'Chabudai Tea Table');
  set(6, 4, 7, 'candle', 5, 'Tea Room Candle');
  set(4, 3, 7, 'red_concrete', 5, 'Zabuton Floor Cushion');
  set(8, 3, 7, 'red_concrete', 5, 'Zabuton Floor Cushion');

  // =========================================================================
  // STEP 6: Swept Japanese Pagoda Roof & Upturned Eaves (Y = 7..11)
  // =========================================================================
  // Tier 1 overhanging eaves (X = 1..11, Z = 3..11 at Y = 7)
  for (let x = 1; x <= 11; x++) {
    for (let z = 3; z <= 11; z++) {
      const onRim = x === 1 || x === 11 || z === 3 || z === 11;
      const onInner = x === 2 || x === 10 || z === 4 || z === 10;
      if (onRim) {
        set(x, 7, z, 'polished_deepslate', 6, 'Pagoda Overhanging Eave');
      } else if (onInner) {
        set(x, 7, z, 'spruce_planks', 6, 'Roof Eave Soffit');
      }
    }
  }
  // Dramatic upturned corner tips at Y = 8
  for (const [tx, tz] of [
    [1, 3],
    [11, 3],
    [1, 11],
    [11, 11],
  ]) {
    set(tx, 8, tz, 'polished_deepslate', 6, 'Upturned Pagoda Corner');
  }

  // Watertight stepped hip roof layers (Y = 8..10) with inner ceiling deck
  for (let x = 2; x <= 10; x++) {
    for (let z = 4; z <= 10; z++) {
      const onEdge = x === 2 || x === 10 || z === 4 || z === 10;
      set(x, 8, z, onEdge ? 'polished_deepslate' : 'spruce_planks', 6, onEdge ? 'Pagoda Roof Slope' : 'Watertight Pavilion Ceiling');
    }
  }
  for (let x = 3; x <= 9; x++) {
    for (let z = 5; z <= 9; z++) {
      const onEdge = x === 3 || x === 9 || z === 5 || z === 9;
      set(x, 9, z, onEdge ? 'polished_deepslate' : 'gray_concrete', 6, 'Pagoda Upper Slope');
    }
  }
  for (let x = 4; x <= 8; x++) {
    for (let z = 6; z <= 8; z++) {
      set(x, 10, z, 'polished_deepslate', 6, 'Pagoda Crown Roof');
    }
  }
  // Sculpted ridge beam + gold finials at Y = 11
  for (let x = 4; x <= 8; x++) {
    set(x, 11, 7, x === 4 || x === 8 ? 'gold_block' : 'polished_deepslate', 6, 'Pagoda Ridge Finial');
  }
  // Interior hanging tea room lantern from ceiling (Y = 7 down to Y = 6)
  set(6, 7, 7, 'chain', 6, 'Tea Lantern Chain');
  set(6, 6, 7, 'lantern', 6, 'Tea Room Lantern');

  // =========================================================================
  // STEP 7: Vermilion Torii Entrance Gate & Stepping-Stone Walkway (Y = 1..8)
  // =========================================================================
  // Torii Gate centered at X = -5, Z = -11
  for (const px of [-7, -3]) {
    set(px, 1, -11, 'polished_deepslate', 7, 'Torii Stone Pedestal');
    for (let y = 2; y <= 6; y++) {
      set(px, y, -11, 'red_concrete', 7, 'Vermilion Torii Pillar');
    }
  }
  // Lower Nuki tie beam (Y = 5)
  for (let x = -8; x <= -2; x++) {
    set(x, 5, -11, 'red_concrete', 7, 'Torii Nuki Beam');
  }
  // Center nameplate tablet (Gakuzuka) at (-5, 6, -11)
  set(-5, 6, -11, 'gold_block', 7, 'Torii Center Tablet');
  // Upper Kasagi lintel (Y = 7) & Dark Slate Cap (Y = 8) with upturned ends
  for (let x = -9; x <= -1; x++) {
    set(x, 7, -11, 'red_concrete', 7, 'Torii Kasagi Lintel');
    set(x, 8, -11, 'polished_deepslate', 7, 'Torii Slate Cap');
  }
  set(-9, 9, -11, 'polished_deepslate', 7, 'Torii Upturned Tip');
  set(-1, 9, -11, 'polished_deepslate', 7, 'Torii Upturned Tip');

  // Clean architectural Slate Stepping Stones from Torii Gate straight to the Concrete Deck Stairs
  for (let z = -13; z <= 1; z += 2) {
    set(-5, 0, z, 'polished_deepslate', 7, 'Garden Stepping Stone');
    if (z >= -9 && z <= -1) {
      set(-6, 0, z, 'polished_deepslate', 7, 'Garden Stepping Stone');
    }
  }

  // =========================================================================
  // STEP 8: Weeping Cherry Bonsai, Bamboo Privacy Screen & Stone Tōrō Lanterns
  // =========================================================================
  // Gnarled Weeping Cherry Blossom Tree leaning gracefully over the Koi Pond from (10, 1, -7)
  const cherryTrunk: [number, number, number][] = [
    [10, 1, -7],
    [10, 2, -7],
    [10, 3, -6],
    [9, 4, -6],
    [9, 5, -5],
    [8, 6, -5],
    [7, 6, -5],
    [10, 5, -7],
  ];
  for (const [bx, by, bz] of cherryTrunk) {
    set(bx, by, bz, 'oak_log', 8, 'Weeping Cherry Trunk');
  }
  const blossomClouds: [number, number, number, number][] = [
    [7, 7, -5, 2],
    [9, 8, -6, 2],
    [10, 7, -8, 2],
    [6, 6, -4, 1],
  ];
  for (const [cx, cy, cz, rad] of blossomClouds) {
    for (let dx = -rad; dx <= rad; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -rad; dz <= rad; dz++) {
          if (Math.hypot(dx, dy * 1.3, dz) <= rad + 0.25) {
            const key = `${cx + dx},${cy + dy},${cz + dz}`;
            if (!map.has(key)) {
              set(cx + dx, cy + dy, cz + dz, 'cherry_leaves', 8, 'Cherry Blossom Canopy');
            }
          }
        }
      }
    }
  }
  // Hanging weeping blossom tendrils over the pond
  set(6, 5, -4, 'cherry_leaves', 8, 'Weeping Blossom Tendril');
  set(7, 5, -6, 'cherry_leaves', 8, 'Weeping Blossom Tendril');

  // Compact Sculpted Bonsai Maple/Cherry in the West Zen Corner (-10, 1..5, -8)
  set(-10, 1, -8, 'oak_log', 8, 'Zen Bonsai Trunk');
  set(-10, 2, -8, 'oak_log', 8, 'Zen Bonsai Trunk');
  set(-9, 3, -8, 'oak_log', 8, 'Zen Bonsai Branch');
  for (const [lx, ly, lz] of [
    [-10, 3, -8],
    [-11, 3, -8],
    [-10, 3, -9],
    [-9, 4, -8],
    [-10, 4, -8],
    [-8, 4, -8],
    [-9, 4, -7],
    [-9, 5, -8],
  ]) {
    set(lx, ly, lz, 'cherry_leaves', 8, 'Bonsai Foliage');
  }

  // Tall Rustling Bamboo Privacy Screen along the back wall & west border
  const bambooSpots: [number, number, number][] = [
    [-11, 11, 8],
    [-9, 11, 7],
    [-7, 11, 9],
    [-5, 11, 6],
    [-3, 11, 8],
    [-1, 11, 7],
    [1, 11, 8],
    [-11, -1, 6],
    [-11, -3, 8],
    [-11, -5, 7],
    [11, -1, 6],
    [11, -4, 7],
  ];
  for (const [bx, bz, h] of bambooSpots) {
    for (let y = 1; y <= h; y++) {
      const key = `${bx},${y},${bz}`;
      if (!map.has(key)) {
        set(bx, y, bz, 'bamboo_block', 8, 'Bamboo Privacy Screen');
      }
    }
  }

  // Four Traditional Stone Tōrō Lanterns (base -> post -> warm lantern -> slate roof cap)
  for (const [tx, tz] of [
    [-9, -11],
    [-1, -11],
    [0, -2],
    [-2, 1],
  ]) {
    set(tx, 1, tz, 'polished_deepslate', 8, 'Stone Tōrō Base');
    set(tx, 2, tz, 'diorite_wall', 8, 'Stone Tōrō Pillar');
    set(tx, 3, tz, 'lantern', 8, 'Tōrō Firebox Lantern');
    set(tx, 4, tz, 'polished_deepslate', 8, 'Stone Tōrō Cap');
  }

  // Warm hanging pergola lanterns & mossy wildflowers
  set(-8, 6, 4, 'lantern', 8, 'Pergola Warm Lantern');
  set(-3, 6, 4, 'lantern', 8, 'Pergola Warm Lantern');
  for (const [fx, fz] of [
    [-11, -10],
    [1, -10],
    [9, -10],
    [11, -9],
    [-11, 1],
  ]) {
    set(fx, 1, fz, 'flower_patch', 8, 'Pink Petals & Azalea');
  }

  return Array.from(map.values());
}

const JAPANESE_DECK_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Zen & Pond',
    title: 'Garden Walls, Raked Zen Court & Koi Pond Basin',
    subtitle: 'Frame a 27×27 tranquil compound with white stucco walls, a raked gravel karesansui court, and an eastern Koi Pond.',
    dimensions: '27 × 27 blocks · Y 0–3',
    yRange: [0, 3],
    cameraPos: [-22, 18, -22],
    cameraTarget: [0, 1, 0],
    instructions: [
      {
        title: 'Lay the Zen Gravel Court & Koi Pond basin',
        detail: 'Outline the west Zen Court (X = -11..-2, Z = -9..+2) in Polished Deepslate and stripe Gravel with Light Gray Concrete for raked ripples. Fill the east basin (X = 1..10, Z = -9..+4) with Water bordered by Moss Blocks.',
        coords: 'West X -11..-2 · East X 1..10, Y 0',
      },
      {
        title: 'Build the plaster-and-slate garden privacy walls',
        detail: 'Stack Polished Deepslate plinth (Y 1), White Concrete stucco (Y 2), and Polished Deepslate coping (Y 3) around the back and side borders.',
        coords: 'Z 12 & X ±12, Y 1–3',
      },
    ],
    kidJob: 'Let your co-builder fill the Koi Pond with Water Buckets and spread lush green Moss Blocks all around the water banks!',
    symmetryTip: 'Keep the raked zen stripes running straight East–West so they align cleanly with the concrete deck steps.',
    blueprintId: 'garden',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Concrete Deck',
    title: 'Cantilevered Concrete Deck & Floating Steps',
    subtitle: 'Pour a sleek architectural Light Gray & Gray Concrete terrace with a Cedar slat inlay and a viewing deck cantilevered over the Koi Pond.',
    dimensions: '22 × 13 blocks · Y 1–2',
    yRange: [1, 2],
    cameraPos: [-19, 14, -15],
    cameraTarget: [-1, 2, 4],
    instructions: [
      {
        title: 'Build the recessed dark plinth & hidden edge uplights',
        detail: 'Set Gray Concrete foundation blocks inset 1 block from the front edge at Y = 1, tucking Glowstone blocks underneath the cantilever lip for a soft floating glow.',
        coords: 'X -10..+10, Z 4..10 & Pilings, Y 1',
      },
      {
        title: 'Pour the concrete deck slab, Cedar inlay & pond cantilever',
        detail: 'Trim the outer deck fascia in Gray Concrete, fill the terrace with Light Gray Concrete, inlay Spruce Planks at the lounge zone, and extend the cantilevered viewing pier out to Z = -1.',
        coords: 'X -11..+10, Z -1..+11, Y 2',
      },
    ],
    kidJob: 'Have them place the secret Glowstone uplights under the floating deck edge and fill the warm Spruce wood inlay!',
    symmetryTip: 'Leaving the Y = 1 plinth recessed by 1 block creates a crisp architectural shadow line that makes the concrete deck float.',
    blueprintId: 'garden',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Lounge & Pergola',
    title: 'Glass Balustrades, Fire Lounge & Slatted Pergola',
    subtitle: 'Add frameless Clear Glass railings along the water cantilever, an L-shaped outdoor sofa with slate fire table, and an open-slat timber pergola.',
    dimensions: '18 × 12 blocks · Y 3–7',
    yRange: [3, 7],
    cameraPos: [-16, 13, -10],
    cameraTarget: [-4, 4, 5],
    instructions: [
      {
        title: 'Mount frameless glass railings & sunken lounge seating',
        detail: 'Line the pond cantilever edge with Clear Glass anchored by Polished Deepslate corner posts. Build the L-sofa in Spruce + White Wool around a Slate & Glowstone fire pit.',
        coords: 'Pond edge Z -1 · Lounge X -9..-2, Y 3',
      },
      {
        title: 'Raise the architectural concrete-and-cedar pergola',
        detail: 'Stand 4 Gray Concrete corner posts up to Y = 6, connect perimeter beams at Y = 7, and span parallel Spruce Plank shade louvers every 2 blocks.',
        coords: 'X -10..-1, Z 4..10, Y 3–7',
      },
    ],
    kidJob: 'Let them arrange the soft White Wool sofa cushions, light the Candles on the fire table, and help space the slatted pergola beams!',
    symmetryTip: 'Space the Spruce roof slats on even X coordinates (-8, -6, -4, -2) for rhythmic modern shadows across the concrete deck.',
    blueprintId: 'garden',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Bridge & Koi',
    title: 'Arched Wood Bridge, Swimming Koi Fishes & Zen Rocks',
    subtitle: 'Span the Koi Pond with a graceful arched Oak & Spruce wood footbridge topped with warm lanterns, release 10 colorful Koi fishes into the water, and arrange mossy Zen boulders.',
    dimensions: '20 × 10 blocks · Y 0–5',
    yRange: [0, 5],
    cameraPos: [14, 10, -15],
    cameraTarget: [4, 2, -5],
    instructions: [
      {
        title: 'Build the arched Oak & Spruce Wood Bridge across the Koi Pond',
        detail: 'Span from X = 0 to X = 9 along Z = -6..-4: rise from Y = 1 at the banks to Y = 3 over the center water using Oak/Birch deck planks, Spruce side stringers, Oak Log corner posts, wooden handrails, and 4 glowing bridge lanterns.',
        coords: 'X 0..9, Z -6..-4, Y 1–5',
      },
      {
        title: 'Release swimming Koi Fishes, Lily Pads & Zen boulders',
        detail: 'Use Water Buckets of Tropical Fish to release 10 Orange-and-White and Gold-and-Crimson Koi across the pond (including right beneath the wood bridge!), float Moss Lily Pads, and stack the west Zen boulder triad.',
        coords: 'Koi Pond X 2..8, Z -8..0 · Zen X -9..-3',
      },
    ],
    kidJob: 'Super fun co-op job: let your 6-year-old release every Orange and Gold Koi fish from Water Buckets into the pond so they swim right under the wooden bridge!',
    symmetryTip: 'Keep the arched bridge symmetrical around X = 4–5 so both sides rise smoothly over the Koi swimming underneath.',
    blueprintId: 'garden',
  },
  {
    id: 5,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Tea Room',
    title: 'Shoji Tea Pavilion Walls & Tatami Interior',
    subtitle: 'Build a peaceful Chashitsu tea room on the east concrete deck with woven Tatami mats, dark timber framing, white Shoji screens, and a low tea table.',
    dimensions: '9 × 7 blocks · Y 2–6',
    yRange: [2, 6],
    cameraPos: [14, 10, -8],
    cameraTarget: [6, 4, 7],
    instructions: [
      {
        title: 'Inlay the woven Tatami mat floor',
        detail: 'Replace the concrete inside X = 3..9, Z = 5..9 with Birch Planks bordered by Lime Wool woven edging.',
        coords: 'X 3..9, Z 5..9, Y 2',
      },
      {
        title: 'Raise Timber posts, Shoji walls & low Tea Table',
        detail: 'Stand Spruce corner posts (Y 3–6) with Gray Concrete kick walls, White Concrete Shoji panels, and Clear Glass sliding views overlooking the Koi Pond. Place the low Spruce tea table + Red floor cushions inside.',
        coords: 'X 2..10, Z 4..10, Y 3–6',
      },
    ],
    kidJob: 'Let them decorate the inside of the Tea Room with the woven Tatami floor, red floor cushions, and flickering tea-table candles!',
    symmetryTip: 'Leave wide 3-block openings on both the Pond side (Z = 4) and Lounge side (X = 2) so the deck flows seamlessly into the tea room.',
    blueprintId: 'pavilion',
  },
  {
    id: 6,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Pagoda Roof',
    title: 'Swept Slate Pagoda Roof & Upturned Eaves',
    subtitle: 'Crown the Tea Pavilion with a watertight Polished Deepslate hip roof, dramatically upturned corners, Spruce interior ceiling, and gold ridge finials.',
    dimensions: '11 × 9 blocks · Y 7–11',
    yRange: [7, 11],
    cameraPos: [18, 15, -7],
    cameraTarget: [6, 8, 7],
    instructions: [
      {
        title: 'Frame the overhanging eaves & upturned corner tips',
        detail: 'Ring the pavilion 1 block outward in Polished Deepslate at Y = 7, back it with Spruce soffit planks, and kick all four outer corners upward by 1 block at Y = 8.',
        coords: 'X 1..11, Z 3..11, Y 7–8',
      },
      {
        title: 'Step up the watertight hip roof & hang the tea lantern',
        detail: 'Seal the ceiling at Y = 8 with Spruce Planks, taper Polished Deepslate tiers through Y = 10, cap the ridge with Gold Block end ornaments at Y = 11, and hang a warm Lantern inside.',
        coords: 'X 2..10, Z 4..10, Y 8–11',
      },
    ],
    kidJob: 'Have them place the 4 dramatic upturned pagoda roof corners, the Gold ridge tips, and the hanging ceiling lantern inside!',
    symmetryTip: 'Use Inside view (or press E/Q to look up) to double-check that the Spruce ceiling deck seals the tea room completely.',
    blueprintId: 'pavilion',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Torii Gate',
    title: 'Vermilion Torii Entrance Gate & Stepping Walkway',
    subtitle: 'Frame the front entrance with an iconic crimson-and-slate Japanese Torii gate and a clean slate stepping-stone path straight to the concrete deck.',
    dimensions: '9 × 14 blocks · Y 0–9',
    yRange: [0, 9],
    cameraPos: [-15, 11, -22],
    cameraTarget: [-5, 4, -9],
    instructions: [
      {
        title: 'Stand the Vermilion Torii pillars & beams',
        detail: 'Anchor two Polished Deepslate bases at X = -7 and X = -3 (Z = -11), raise Red Concrete columns to Y = 6, cross the lower Nuki beam at Y = 5, and place a Gold nameplate tablet at Y = 6.',
        coords: 'X -8..-2, Z -11, Y 1–6',
      },
      {
        title: 'Cap the flared Kasagi lintel & lay stepping stones',
        detail: 'Run the top Red Concrete lintel and dark Polished Deepslate cap across X = -9..-1 (Y 7–8) with upturned tips at Y = 9, then lay slate stepping stones straight back to the concrete steps.',
        coords: 'X -9..-1, Z -13..+1',
      },
    ],
    kidJob: 'Let them place the shiny Gold centerpiece plaque in the middle of the Torii Gate and hop along the slate stepping stones!',
    symmetryTip: 'Center the Torii Gate cleanly at X = -5 so visitors walk straight through the archway onto the floating concrete deck steps.',
    blueprintId: 'garden',
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Bonsai & Tōrō',
    title: 'Weeping Cherry Bonsai, Bamboo Grove & Stone Lanterns',
    subtitle: 'Finish the sanctuary with a leaning Cherry Blossom tree over the Koi Pond, a west Zen bonsai, tall Bamboo privacy screens, and four glowing stone Tōrō lanterns.',
    dimensions: '27 × 27 blocks · Y 1–11',
    yRange: [0, 11],
    cameraPos: [-23, 17, -21],
    cameraTarget: [0, 4, 0],
    instructions: [
      {
        title: 'Sculpt the Weeping Cherry Tree & Bamboo Privacy Screen',
        detail: 'Curve an Oak Log trunk from the northeast bank out over the Koi Pond with billowing Cherry Leaves (Y 5–9), add a compact Zen bonsai at (-10, -8), and plant staggered Bamboo stalks along the garden walls.',
        coords: 'NE Pond (10, -7) & Walls Z 11 / X ±11',
      },
      {
        title: 'Build 4 Stone Tōrō Lanterns & warm pergola lights',
        detail: 'Stack Polished Deepslate base + Diorite Wall post + glowing Lantern + Slate cap at the Torii gate, Zen court, and pond edge, then hang two warm Lanterns under the pergola.',
        coords: 'Torii (-9/-1, -11), Pond (0, -4), Deck (-2, 1)',
      },
    ],
    kidJob: 'Grand finale: let your co-builder plant the tall Bamboo forest, sculpt fluffy pink Cherry Blossoms, and light every Stone Tōrō lantern!',
    symmetryTip: 'Vary Bamboo stalk heights between 6 and 9 blocks (place String on top in Survival) so the privacy screen feels natural and organic.',
    blueprintId: 'garden',
  },
];

export const JAPANESE_CONCRETE_DECK_PROJECT: BuildProject = {
  id: 'japanese-concrete-deck',
  projectNumber: '04',
  title: 'Concrete Deck & Japanese Garden',
  shortTitle: 'Zen Concrete Deck',
  tagline:
    'A sleek modern architectural concrete deck cantilevered over a tranquil Koi pond with swimming Koi fishes and an arched wood bridge, paired with a slatted pergola, raked Zen gravel court, Shoji tea pavilion, Torii gate, and stone Tōrō lanterns.',
  difficulty: 'Intermediate',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '60–90 min · Architectural Zen Build',
  dimensionsLabel: '27 × 27 × 11',
  footprintCenter: [0, 0],
  footprintRadius: 21,
  heroPalette: [
    'light_gray_concrete',
    'spruce_planks',
    'koi_orange',
    'cherry_leaves',
    'bamboo_block',
  ],
  phases: [
    { id: 1, title: 'Phase 1 · Zen Court, Concrete Deck, Wood Bridge & Koi', stageRange: 'Steps 1–4' },
    { id: 2, title: 'Phase 2 · Tea Pavilion, Torii & Bonsai', stageRange: 'Steps 5–8' },
  ],
  steps: JAPANESE_DECK_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [-22, 16, -23], target: [0, 4, 0] },
    { key: 'deck', label: 'Deck', pos: [-14, 7, -4], target: [-4, 4, 6] },
    { key: 'pond', label: 'Bridge & Koi', pos: [14, 10, -16], target: [4, 2, -4] },
    { key: 'inside', label: 'Tea Room', pos: [5, 4.2, 2], target: [6, 4.5, 8] },
    { key: 'top', label: 'Top', pos: [0, 40, -2], target: [0, 2, 0] },
  ],
  blueprints: [
    {
      id: 'garden',
      label: 'Deck & Garden Plan',
      title: 'Concrete Deck, Zen Court & Koi Pond Plan',
      subtitle: 'Slide from Y = 0 (Zen Gravel & Koi Pond) to Y = 2 (Cantilevered Concrete Deck) and Y = 7 (Slatted Pergola).',
      mode: 'top-down',
      xRange: [-12, 12],
      zRange: [-12, 12],
      yRange: [0, 10],
      defaultY: 2,
      linkedStepId: 2,
      layerDescription: (y) =>
        y === 0
          ? 'Raked Zen Gravel, Koi Pond & Stepping Stones'
          : y === 1
          ? 'Recessed Plinth, Floating Steps & Zen Rocks'
          : y === 2
          ? 'Cantilevered Concrete Deck, Cedar Inlay & Tatami'
          : y === 3
          ? 'Glass Railings, Fire Lounge, Bridge & Shoji Base'
          : y <= 6
          ? 'Pergola Posts, Tea Room Shoji & Torii Pillars'
          : 'Slatted Pergola Roof, Pagoda Eaves & Bonsai',
    },
    {
      id: 'pavilion',
      label: 'Tea Pavilion Layers',
      title: 'Shoji Tea Pavilion & Swept Pagoda Roof',
      subtitle: 'Close-up 11×9 blueprint of the Chashitsu tea room, Tatami mat layout, and upturned slate eaves.',
      mode: 'top-down',
      xRange: [1, 11],
      zRange: [3, 11],
      yRange: [2, 11],
      defaultY: 5,
      linkedStepId: 5,
      layerDescription: (y) =>
        y === 2
          ? 'Woven Tatami Mat Floor'
          : y === 3
          ? 'Kick Wall, Low Tea Table & Floor Cushions'
          : y <= 6
          ? 'Shoji Paper Screens & Pond-View Sliding Glass'
          : y === 7
          ? 'Overhanging Slate Pagoda Eaves'
          : y <= 10
          ? 'Watertight Stepped Hip Roof & Upturned Corners'
          : 'Ridge Beam & Gold Finials',
    },
  ],
  referenceSheets: [],
  vanillaCorrections: [
    {
      draftText: 'Concrete Slabs & Stairs',
      issue: 'Concrete blocks have no Slab or Stair variants in Vanilla Minecraft.',
      vanillaFix: 'Light Gray Concrete full blocks paired with Smooth Stone Slabs / Polished Deepslate Slabs for thin deck steps',
      whereUsed: 'Step 2 Cantilevered Deck & Floating Entry Steps',
    },
    {
      draftText: 'Raked Zen Sand',
      issue: 'Regular Sand has no directional rake lines in Vanilla Minecraft.',
      vanillaFix: 'Alternating rows of Gravel and Light Gray Concrete (or Birch/Pale Oak Trapdoors) for crisp karesansui ripples',
      whereUsed: 'Step 1 West Zen Gravel Court',
    },
  ],
  buildVoxels: () => buildJapaneseConcreteDeckVoxels(),
};
