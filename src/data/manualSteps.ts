export interface StepInstruction {
  title: string;
  detail: string;
  coords: string;
}

export interface ManualStep {
  id: number; // 1..12
  phase: 1 | 2;
  stageNumber: number; // 1..8
  shortLabel: string;
  title: string;
  subtitle: string;
  dimensions: string;
  yRange: [number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  instructions: StepInstruction[];
  kidJob: string;
  symmetryTip: string;
  vanillaFixNote?: string;
  referenceSheetIndex?: 0 | 1 | 2;
  blueprintId?: string;
}

export interface ReferenceSheet {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  coveredSteps: number[];
  caption: string;
}

export const REFERENCE_SHEETS: ReferenceSheet[] = [
  {
    id: 0,
    title: 'Stages 5–8 Architectural Overview',
    subtitle: 'Apse & High Altar · Front Facade · Twin Towers · Courtyard',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_9wseg19wseg19wse_cd754c87.jpeg',
    coveredSteps: [5, 6, 7, 8, 9, 10, 11, 12],
    caption:
      'Master isometric progression showing the 5-sided Apse, 13×13 Rose Window facade, turquoise-and-gold bell towers, central crossing spire, and sunny landscaped yard.',
  },
  {
    id: 1,
    title: 'Detail Sheet 1: Rose Window & Gem Altar',
    subtitle: 'Radial Rainbow Stained Glass Grid · 4-Layer Exploded Canopy',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_jiejxajiejxajiej_06ca8505.jpeg',
    coveredSteps: [6, 8],
    caption:
      'Close-up block pattern for the circular Rainbow Rose Window (Smooth Quartz rim, 8 Gold spokes, yellow star center) and the 4-layer Gem Altar & Pastel Domed Canopy.',
  },
  {
    id: 2,
    title: 'Detail Sheet 2: Crossing Spire & Chandeliers',
    subtitle: '3-Tier Octagonal Spire · Glowstone & Rainbow Cascade Chandeliers',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_opiaj0opiaj0opia_37cf062a.jpeg',
    coveredSteps: [10, 11],
    caption:
      'Exploded 3-tier assembly for the Central Crossing Spire (Quartz drum, Gold-trimmed lantern tower, Oxidized Copper/Prismarine needle + Golden Star) and hanging chandeliers.',
  },
];

export const MANUAL_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Plinth',
    title: 'Sunny Garden Lawn & Cross Plinth',
    subtitle: 'Clear a bright grassy meadow and lay the 2-block-tall cross-shaped cathedral foundation.',
    dimensions: '25 × 43 blocks · Y 0–2',
    yRange: [0, 2],
    cameraPos: [-32, 28, -22],
    cameraTarget: [0, 2, 18],
    instructions: [
      {
        title: 'Flatten a sunny 35 × 54 meadow',
        detail: 'Pick a bright Plains or Cherry Grove biome (avoid dark stone or pale gloom). Lay a 5-wide Stone Brick walkway leading up to the front steps.',
        coords: 'X -17..+17, Z -6..+47, Y 0',
      },
      {
        title: 'Trace the cross-shaped base',
        detail: 'Outline the Front Towers bay (25 wide × 7 deep), the Nave (17 wide × 15 deep), Transept wings (25 wide × 11 deep), and the 5-sided Apse at the back using Smooth Quartz.',
        coords: 'Z 0..42, Y 1',
      },
      {
        title: 'Add the pastel plinth border & front steps',
        detail: 'Fill the interior slab with White Concrete. Rim the outer edge at Y 2 alternating Smooth Quartz and Pink Terracotta, and add Smooth Quartz stairs with a Red Wool welcome strip at the front.',
        coords: 'X -2..+2, Z -1..0, Y 1–2',
      },
    ],
    kidJob: 'Let your 6-year-old lay the Stone Brick front path and place the Red Wool welcome carpet on the entrance steps while you measure the cross outline.',
    symmetryTip: 'Mark the exact center line at X = 0 with a temporary row of Yellow Wool so every measurement left and right stays mirrored.',
    blueprintId: 'floorplan',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Floor & Pews',
    title: 'Rainbow Aisle, Checkerboard Floor & Candy Pews',
    subtitle: 'Lay the bright pastel floor tiles, vibrant 3-wide rainbow carpet down the center, and colorful wooden benches.',
    dimensions: '23 × 41 blocks · Y 2–3',
    yRange: [2, 3],
    cameraPos: [-22, 24, -14],
    cameraTarget: [0, 3, 18],
    instructions: [
      {
        title: 'Lay the 3-block-wide rainbow center aisle',
        detail: 'Run Red, Orange, Yellow, Lime, Light Blue, Purple, and Pink Wool stripes straight from the front doorway back to the apse steps.',
        coords: 'X -1..+1, Z 1..33, Y 2',
      },
      {
        title: 'Tile the pastel checkerboard floor',
        detail: 'Alternate White Concrete with Pink Wool and Light Blue Wool across the side aisles and transepts for a cheerful storybook floor.',
        coords: 'Inside outer walls, Y 2',
      },
      {
        title: 'Build 5 rows of Candy Pews on each side',
        detail: 'Place 4-block benches at Z = 8, 11, 14, 17, and 20 using Cherry Stairs/Planks, Birch Stairs/Planks, and pastel Wool cushions with Birch armrests on the aisle end.',
        coords: 'X ±2..±6, Z 8..20, Y 3',
      },
    ],
    kidJob: 'Pure rainbow joy! Let your 6-year-old place the repeating rainbow wool stripes down the center aisle and pick the bench color for each row of pews.',
    symmetryTip: 'Build the 5 pew rows on the left side first, then challenge your co-builder to mirror the exact matching colors on the right side.',
    blueprintId: 'floorplan',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Walls & Glass',
    title: 'Pastel Nave Pillars, Transepts & Sky Windows',
    subtitle: 'Raise the Smooth Quartz and Pink Terracotta columns banded in Gold, framed around tall sunny stained glass.',
    dimensions: '25 × 26 blocks · Y 3–27',
    yRange: [3, 27],
    cameraPos: [-34, 24, 6],
    cameraTarget: [0, 12, 18],
    instructions: [
      {
        title: 'Raise the outer Nave walls & pillar bays',
        detail: 'Build pillars every 4 blocks (Z = 7, 11, 15, 19, 21) using Smooth Quartz, Pink Terracotta accents, and Gold Block bands at Y = 3, 11, and 20.',
        coords: 'X ±8, Z 7..21, Y 3–20',
      },
      {
        title: 'Fill the tall sunny stained-glass windows',
        detail: 'Between each pillar (Y = 6..16), glaze the openings with Light Blue and Pink Stained Glass topped with sunny Yellow Stained Glass arches (recessed 1 block as Panes for depth).',
        coords: 'X ±8, Y 6–16',
      },
      {
        title: 'Build the interior columns & 4 Crossing Piers',
        detail: 'Raise interior arcade columns at X = ±5 (Z = 11, 15, 19) up to Y = 20, plus the 4 tall Crossing Piers at X = ±5, Z = 22 & 32 up to Y = 27 to support the Central Spire.',
        coords: 'X ±5, Z 22 & 32, Y 3–27',
      },
      {
        title: 'Frame the left & right Transept wings',
        detail: 'Extend walls out to X = ±12 (Z = 22..32) with Pink Terracotta corner piers and tall 5-wide rainbow stained-glass lancets on both end walls.',
        coords: 'X ±12, Z 22..32, Y 3–21',
      },
    ],
    kidJob: 'Assign them the stained glass panes! Once you build the empty Smooth Quartz window frames, they can fill every window with bright sky-blue, yellow, and pink light.',
    symmetryTip: 'Finish the entire left wall (X = -8) and left transept first so it acts as a live 3D reference right across the aisle.',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Roofs & Arches',
    title: 'Vaulted Ceiling Ribs, Aqua Roof & Flying Buttresses',
    subtitle: 'Span the cathedral with Cherry & Gold ceiling ribs, pitched Oxidized Copper roofs, and pastel exterior buttresses.',
    dimensions: '25 × 26 blocks · Y 1–28',
    yRange: [1, 28],
    cameraPos: [-36, 30, 14],
    cameraTarget: [0, 19, 19],
    instructions: [
      {
        title: 'Build the 5 arched ceiling ribs',
        detail: 'Across Z = 7, 11, 15, 19, and 22, step inward from X = ±8 up to the center peak at X = 0, Y = 28 alternating Cherry Stairs/Planks and Gold Blocks.',
        coords: 'X -8..+8, Y 21–28',
      },
      {
        title: 'Pitch the turquoise Nave & Transept roofs',
        detail: 'Fill between the ribs with Waxed Oxidized Cut Copper Stairs and Prismarine Brick Stairs, capping the top ridge at Y = 28 with Gold Blocks and Cherry Slabs.',
        coords: 'Z 7..22 & Transepts, Y 21–28',
      },
      {
        title: 'Add 6 exterior Pastel Flying Buttresses',
        detail: 'Stand outer piers 2 blocks off the Nave walls at X = ±10 (Z = 11, 15, 19). Give the bases cheerful rainbow wool stripes, top with End Rod pinnacles, and bridge back to the upper wall with Cherry & Gold arches.',
        coords: 'X ±9..±10, Z 11, 15, 19, Y 1–19',
      },
    ],
    kidJob: 'Let your 6-year-old decorate the lower 5 blocks of each exterior buttress pier with rainbow stripes and place the glowing End Rod tips on top!',
    symmetryTip: 'Use scaffolding (or Creative flight) along the roof ridge at X = 0 to place left and right roof slopes in pairs.',
    vanillaFixNote: 'Replaced draft "Pink Terracotta Stairs" with Vanilla Cherry Stairs & Cherry Slabs, and waxed Oxidized Cut Copper Stairs for the aqua roof.',
  },
  {
    id: 5,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Apse Shell',
    title: '5-Sided Polygonal Apse & Pastel Half-Dome',
    subtitle: 'Enclose the sanctuary behind the crossing with 5 faceted stained-glass walls and a stepped Purpur/Cherry half-dome.',
    dimensions: '15 × 10 blocks · Y 3–31',
    yRange: [3, 31],
    cameraPos: [26, 24, 56],
    cameraTarget: [0, 14, 38],
    instructions: [
      {
        title: 'Build the 2 straight side facets',
        detail: 'Extend walls 5 blocks back from the crossing at X = ±7 (Z = 33..37) up to Y = 23, framed by Pink Terracotta & Gold corner columns.',
        coords: 'X ±7, Z 33..37, Y 3–23',
      },
      {
        title: 'Step inward 45° for the diagonal walls & rear wall',
        detail: 'Step 1 block inward and 1 block back for 4 steps (Z = 38..41, X = ±6 down to ±3), then close the back with a flat 5-block wall at Z = 42.',
        coords: 'Z 38..42, X -6..+6, Y 3–23',
      },
      {
        title: 'Glaze all 5 tall rainbow lancet windows',
        detail: 'In each facet (Y = 6..16), insert recessed vertical stripes of Pink, Yellow, Light Blue, Lime, and Orange Stained Glass Panes.',
        coords: '5 facets, Y 6–16',
      },
      {
        title: 'Cap with the pastel Half-Dome roof',
        detail: 'From Y = 24 to Y = 29, step inward 1 block per layer using alternating Purpur Stairs and Cherry Stairs, meeting at a Gold Block + End Rod finial at Y = 30–31.',
        coords: 'Centered X 0, Z 35, Y 24–31',
      },
    ],
    kidJob: 'Have them glaze the 5 tall apse windows like giant rainbow stripes so colorful sunlight pours over the treasure altar.',
    symmetryTip: 'Lay the 5-sided footprint outline at Y = 3 first before building upward—verify the rear flat wall is centered cleanly from X = -2 to +2.',
    vanillaFixNote: 'Replaced non-vanilla "Pink Prismarine" from the draft notes with Vanilla Purpur Stairs + Cherry Stairs for the pastel half-dome.',
    referenceSheetIndex: 0,
  },
  {
    id: 6,
    phase: 2,
    stageNumber: 5,
    shortLabel: 'Gem Altar',
    title: 'Gem Altar & 4-Pillar Pastel Domed Canopy',
    subtitle: 'Assemble the 4-layer centerpiece: 3-step rainbow stage, Diamond & Emerald treasure table, pastel pillars, and domed canopy.',
    dimensions: '9 × 9 blocks · Y 3–19',
    yRange: [3, 19],
    cameraPos: [0, 9, 25],
    cameraTarget: [0, 11, 37],
    instructions: [
      {
        title: 'Layer 1 — 3-Step Rainbow Stage (Y 3–5)',
        detail: 'Centered at X = 0, Z = 37: build a 9×9 Smooth Quartz border filled with Red Wool (Y 3), a 7×7 Quartz border with Orange/Yellow Wool (Y 4), and a 5×5 Quartz border with Lime/Light Blue Wool (Y 5).',
        coords: 'X -4..+4, Z 33..41, Y 3–5',
      },
      {
        title: 'Layer 2 — Diamond, Emerald & Gold Altar (Y 6–8)',
        detail: 'Place a 3×3 checkerboard of Emerald and Diamond Blocks at Y = 6. Top at Y = 7 with Gold – Diamond – Gold, then cluster colorful Pink, Yellow & Light Blue Candles on top (lit with Flint & Steel!).',
        coords: 'X -1..+1, Z 36..38, Y 6–8',
      },
      {
        title: 'Layer 3 — 4 Pastel Canopy Pillars (Y 6–13)',
        detail: 'At the 4 corners of the top step (X = ±2, Z = 35 & 39), stack Gold Base (Y 6) → 3 Pink Terracotta (Y 7–9) → Gold Band (Y 10) → 2 Pink Terracotta (Y 11–12) → Gold Capital (Y 13).',
        coords: 'X ±2, Z 35 & 39, Y 6–13',
      },
      {
        title: 'Layer 4 — Pastel & Gold Domed Canopy (Y 14–19)',
        detail: 'Rim at Y = 14 with Cherry Stairs and Gold corners (hang 4 Lanterns beneath the corners!). Add alternating Light Blue & Pink Concrete (Y 15), a 3×3 Cherry/Gold dome (Y 16), Prismarine Slabs (Y 17), and a Gold + End Rod tip.',
        coords: 'X -2..+2, Z 35..39, Y 14–19',
      },
    ],
    kidJob: 'The ultimate "Treasure & Candles" job! Let your 6-year-old place every Diamond, Emerald, and Gold block on the altar and light the colorful candles.',
    symmetryTip: 'Build all 4 corner pillars up one layer at a time together so every Gold band sits at the exact same Y height.',
    vanillaFixNote: 'Replaced non-vanilla "Pink Terracotta Walls" and "Light Blue Slabs" with Pink Terracotta 1×1 pillars, Cherry Stairs, and Prismarine Brick Slabs.',
    referenceSheetIndex: 1,
    blueprintId: 'altar',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Front Gate',
    title: 'Front Facade Wall & Recessed Entrance Portal',
    subtitle: 'Frame the welcoming stepped pastel archway, double Birch/Cherry doors, sunny transom glass, and lantern posts.',
    dimensions: '11 × 4 blocks · Y 3–25',
    yRange: [3, 25],
    cameraPos: [0, 13, -22],
    cameraTarget: [0, 10, 2],
    instructions: [
      {
        title: 'Raise the center front backing wall',
        detail: 'Build the Smooth Quartz center bay wall between the two front tower spots (X = -5..+5, Z = 2, Y = 3..25), leaving the bottom archway open (7 wide × 7 tall).',
        coords: 'X -5..+5, Z 2, Y 3–25',
      },
      {
        title: 'Sculpt the recessed stepped Pink & Gold arch',
        detail: 'Step forward to Z = 1 and Z = 0: raise Pink Terracotta & Smooth Quartz outer columns at X = ±4 (Y 3–7), then step inward 1 block per layer (Y 8–11) with Cherry Stairs meeting at a Gold Block keystone.',
        coords: 'X -4..+4, Z 0..1, Y 3–11',
      },
      {
        title: 'Install double doors, sunny transom & porch lights',
        detail: 'Recess the inner doorway at Z = 3 with Smooth Quartz jambs, double Cherry or Birch Doors (X = -1 & +1), and Yellow Stained Glass above (Y 6–7). Add 2-tall Diorite Walls topped with Lanterns at X = ±3, Z = 0.',
        coords: 'X -3..+3, Z 0..3, Y 3–8',
      },
    ],
    kidJob: 'Let them pick Cherry vs. Birch doors, glaze the sunny yellow transom above the doorway, and place the two welcoming porch lanterns.',
    symmetryTip: 'Standing right on the Stone Brick front walkway at X = 0 lets you eyeball both sides of the stepped arch at once.',
    vanillaFixNote: 'Replaced non-vanilla "Quartz Walls" on the porch light posts with Vanilla Diorite Walls (identical bright white stone profile).',
    referenceSheetIndex: 0,
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 6,
    shortLabel: 'Rose Window',
    title: '13×13 Rainbow Rose Window & Triangular Gable',
    subtitle: 'Build the signature radial stained-glass centerpiece and top the front facade with a stepped Cherry & Gold gable.',
    dimensions: '13 × 23 blocks · Y 12–34',
    yRange: [12, 34],
    cameraPos: [0, 21, -21],
    cameraTarget: [0, 20, 2],
    instructions: [
      {
        title: 'Carve the 13×13 opening & build the Smooth Quartz ring',
        detail: 'Open the circular space from X = -6..+6, Y = 12..24. Place the round Smooth Quartz outer border flush at Z = 1..2 so the stained glass sits recessed by 1 block.',
        coords: 'X -6..+6, Z 1..2, Y 12–24',
      },
      {
        title: 'Place the 8 Gold Block spokes & Yellow Star center',
        detail: 'Place a 3×3 Yellow Stained Glass sun in the center (X = -1..+1, Y = 17..19). Radiate 8 Gold Block spokes horizontally, vertically, and diagonally out to the Quartz rim.',
        coords: 'Center X 0, Y 18, Z 2',
      },
      {
        title: 'Fill the radial rainbow petals (use 2D Grid Blueprint!)',
        detail: 'Working outward from the Yellow center, fill concentric petals of Pink, Light Blue, Lime, and Orange Stained Glass—open the Blueprints tab to click off each block row by row.',
        coords: 'X -5..+5, Z 2, Y 13–23',
      },
      {
        title: 'Step up the front Triangular Gable',
        detail: 'From Y = 26 to Y = 33, step inward 1 block per layer with Cherry Stairs and Gold trim over Smooth Quartz, punching 3 vertical Yellow & Pink lancet slits and capping with an End Rod.',
        coords: 'X -6..+6, Z 1..2, Y 26–34',
      },
    ],
    kidJob: 'Use the interactive Rose Window Color Customizer in the Blueprints tab so your 6-year-old can design the rainbow ring order, then place each colored glass block together!',
    symmetryTip: 'Build the top-right quarter of the Rose Window first—all 4 quadrants are identical mirror reflections across X = 0 and Y = 18.',
    referenceSheetIndex: 1,
    blueprintId: 'rose',
  },
  {
    id: 9,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Bell Towers',
    title: 'Twin Front Bell Towers & Turquoise Spires',
    subtitle: 'Raise both 7×7 front bell towers with open belfry arches, hanging golden bells, and Oxidized Copper needle spires.',
    dimensions: 'Two 7 × 7 towers · Y 3–48',
    yRange: [3, 48],
    cameraPos: [-28, 32, -26],
    cameraTarget: [0, 26, 3],
    instructions: [
      {
        title: 'Build both 7×7 Lower Tower Shafts (Y 3–25)',
        detail: 'Centered at X = -9 and X = +9 (Z = 0..6): build Smooth Quartz walls with Pink Terracotta corners (rainbow stripes at Y 4–10!), Gold cornice bands at Y = 12 & 25, and 3×7 Yellow/Pink windows at Y = 14–20.',
        coords: 'X -12..-6 & +6..+12, Z 0..6, Y 3–25',
      },
      {
        title: 'Open the Belfry Level & hang the Bells (Y 26–34)',
        detail: 'Raise 2×2 corner piers leaving 3-wide open arches on all 4 sides, cap with Cherry Stairs at Y = 33, and top with a Gold cornice ring at Y = 34. Hang a Bell (or Gold Block + Lantern on a Chain) inside each tower!',
        coords: 'Centers (-9, 32, 3) & (+9, 32, 3)',
      },
      {
        title: 'Add 4 corner pinnacles & taper the Turquoise Spires (Y 35–48)',
        detail: 'Add Pink/Gold/End Rod corner pinnacles. Taper the center spire upward: 5×5 Oxidized Cut Copper & Prismarine (Y 35–38) → 3×3 Oxidized Copper with Gold ring at Y 41 (Y 39–43) → 1×1 Prismarine Walls (Y 44–46) → Gold + End Rod tip.',
        coords: 'Y 35–48 (both towers)',
      },
    ],
    kidJob: 'Let your 6-year-old ring the Vanilla Bells once hung inside both belfries, and place the glowing corner End Rod pinnacles around the top!',
    symmetryTip: 'Build the left tower completely first to confirm the silhouette against the Rose Window, then copy it block-for-block on the right.',
    vanillaFixNote: 'Wax all Oxidized Cut Copper blocks/stairs with Honeycomb in Survival (or keep copper fully oxidized) and use Prismarine Walls for the 1×1 needle.',
    referenceSheetIndex: 0,
  },
  {
    id: 10,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Central Spire',
    title: 'Central Crossing Spire & Golden Finial Star',
    subtitle: 'Crown the crossing intersection with the 3-tier spire: Square Drum, Octagonal Lantern Tower, Turquoise Needle, and 3D Star.',
    dimensions: '9 × 9 base · Y 28–57',
    yRange: [28, 57],
    cameraPos: [26, 46, 2],
    cameraTarget: [0, 40, 27],
    instructions: [
      {
        title: 'Tier 1 — Square Drum Base (9×9, Y 28–33)',
        detail: 'Centered directly over the 4 Crossing Piers (X = 0, Z = 27): raise Smooth Quartz walls with 2×2 Pink Terracotta corner piers and a solid Gold Block rim at Y = 33.',
        coords: 'X -4..+4, Z 23..31, Y 28–33',
      },
      {
        title: 'Tier 2 — Octagonal Lantern Tower (7×7, Y 34–42)',
        detail: 'Cut the corners diagonally to form an octagon framed in Gold Blocks. Place tall 1×5 Pink & Yellow Stained Glass slits on the 4 main faces, hang exterior Lanterns, and place a Glowstone core inside so it shines at night.',
        coords: 'X -3..+3, Z 24..30, Y 34–42',
      },
      {
        title: 'Tier 3 — Turquoise Needle & 3D Golden Star (Y 43–57)',
        detail: 'Taper upward with Waxed Oxidized Cut Copper & Prismarine Bricks (5×5 at Y 43–46 → 3×3 with Gold ring at Y 47–50 → 1×1 Prismarine needle at Y 51–53). Top with 2 Gold Blocks + 4 sideways End Rods + 1 top End Rod to form the glowing 3D Star!',
        coords: 'Center X 0, Z 27, Y 43–57',
      },
    ],
    kidJob: 'Wait until Minecraft sunset and let your 6-year-old place the Glowstone core and sideways End Rods to light up the Golden Star finial against the night sky!',
    symmetryTip: 'End Rods attach sideways to all 4 faces of a Gold Block in Vanilla Minecraft—crouch-click the sides of the Gold Block at Y = 55.',
    referenceSheetIndex: 2,
    blueprintId: 'spire',
  },
  {
    id: 11,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Chandeliers',
    title: 'Rainbow & Gold Chandeliers + Interior Banners',
    subtitle: 'Illuminate the nave with 3 dramatic hanging rainbow-cascade chandeliers and colorful pillar banners.',
    dimensions: '3 chandeliers · Y 12–26',
    yRange: [12, 26],
    cameraPos: [0, 6, 7],
    cameraTarget: [0, 19, 19],
    instructions: [
      {
        title: 'Attach rainbow ceiling anchors & drop Chains',
        detail: 'At Z = 11, Z = 17, and Z = 27 down the center aisle, attach a 3×3 rainbow wool square to the ceiling peak and drop Chains straight down to Y = 19.',
        coords: 'X 0, Z 11, 17, 27, Y 19–26',
      },
      {
        title: 'Build the Glowstone & Gold light core',
        detail: 'Place Gold (Y 18) → Glowstone (Y 17) → Gold (Y 16) → hanging Lantern (Y 15). Extend 4 Gold Block arms sideways at Y = 17 with a Lantern hanging underneath each arm.',
        coords: 'X -1..+1, Y 15–18',
      },
      {
        title: 'Ring with the Vibrant Rainbow Wool & Glass Cascade',
        detail: 'Surround the Gold core with an 8-point diamond ring of alternating Rainbow Wool and Stained Glass at Y = 17, plus 4 hanging Stained Glass fringe drops at Y = 16.',
        coords: '5×5 diamond around each core',
      },
      {
        title: 'Hang 6 Rainbow Banners on the Nave pillars',
        detail: 'Craft cheerful gradient or star-patterned banners at a Loom and mount them on the inner face of every nave column at Y = 12–13.',
        coords: 'X ±4, Z 11, 15, 19, Y 12–13',
      },
    ],
    kidJob: 'Let your 6-year-old choose a different rainbow color order for each of the 3 chandeliers and design custom star patterns on the Loom for the banners!',
    symmetryTip: 'Build the chandelier from the ceiling Chain downward so you never have to pillar up from the pews.',
    referenceSheetIndex: 2,
    blueprintId: 'chandelier',
  },
  {
    id: 12,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Flower Yard',
    title: 'Diorite Garden Fence, Cherry Trees & Flower Yard',
    subtitle: 'Wrap the cathedral in a friendly lantern-lit garden fence, Cherry Blossom & Oak trees, and vibrant flower beds.',
    dimensions: '33 × 52 yard · Y 1–9',
    yRange: [0, 10],
    cameraPos: [-36, 26, -28],
    cameraTarget: [0, 12, 16],
    instructions: [
      {
        title: 'Build the bright courtyard perimeter fence',
        detail: 'Run a Diorite Wall fence around the outer perimeter (X = ±16, Z = -5 & +46), leaving a 7-block-wide welcoming entrance opening at the front path. Top every 5th post with a Gold Block + Lantern.',
        coords: 'X -16..+16, Z -5..+46, Y 1–3',
      },
      {
        title: 'Plant 4 Cherry Blossom & 4 Oak Trees',
        detail: 'Grow Cherry Saplings in the front & rear corners (they naturally shower animated pink petals!) and Oak Saplings along the sides for bright green contrast.',
        coords: 'Courtyard corners & flanks, Y 1–8',
      },
      {
        title: 'Carpet the lawn with flowers & berry bushes',
        detail: 'Scatter Pink Petals, Dandelions, Poppies, Blue Orchids, and Sweet Berry Bushes across the sunny grass—keeping the entire yard cheerful and well-lit against mobs.',
        coords: 'All open grass patches, Y 1',
      },
    ],
    kidJob: 'Grand finale! Hand over Bone Meal, Pink Petals, Cherry Saplings, and every flower in Creative inventory so your 6-year-old can turn the yard into a magical candy garden.',
    symmetryTip: 'Place Lanterns every 5–6 fence posts so the entire yard stays above light level 8 and monsters never spawn at night.',
    vanillaFixNote: 'Replaced non-vanilla "White Quartz Wall" fence with Vanilla Diorite Walls topped with Gold Blocks and Lanterns.',
    referenceSheetIndex: 0,
  },
];
