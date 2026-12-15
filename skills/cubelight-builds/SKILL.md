---
name: cubelight-builds
description: Write Minecraft builds as Cubelight files (.cubelight.json), the JSON that Cubelight turns into a step-by-step building manual with a 3D view and a materials list. Use it when someone asks for a Minecraft build, building guide, blueprint or a group of builds (a pack, village or Megabuild) as a Cubelight file, or to fix a Cubelight file that shows an error.
---

# Cubelight builds

A Cubelight file describes a Minecraft build as steps that a player, often a child with a parent, follows one at a time. Cubelight (https://cubelight.app) reads the file, fills in the blocks, counts the materials and draws each step in 3D. This file has everything needed to write one: how to plan it, the format, every block id, two examples and a final check.

Answer with the file only, as JSON in one ```json code block. Name it `something.cubelight.json` if you save it. The person opens Cubelight, goes to **New manual → Import**, and drops or pastes it.

## 1. Plan the build first

Before writing JSON, decide:

- **Size.** Width (X), length (Z) and height (Y) in blocks. Small: 7–11 wide. Medium: 12–20. Large: 21–40. Stay well under 32,000 blocks; a 20 × 20 × 12 solid box is already 4,800, so make rooms hollow.
- **Footprint.** Centre the build on X 0, Z 0. The front (with the door) faces −Z.
- **Layers.** Y 0 is the ground (grass, sand, path, water). The building's floor goes on Y 1, walls start on Y 1 or Y 2. Count the heights: a room needs 3 blocks of air above the floor to walk in.
- **Steps.** 4 to 8 steps, bottom to top, in the order someone builds: ground and base, walls, doors and windows, upper floors, roof, details. Each step is one job a child can finish in a few minutes: one material or one part. Give each a short name, one or two sentences of `about`, a `tip` for lining it up, and a `helper` job for a second builder.
- **Materials.** Pick a small palette (5–12 blocks) that suits the style. Use the right shape for the job: stairs and slabs for roofs and steps, panes and doors in walls, fences and walls for railings, lanterns and torches for light, flowers and leaves for gardens.

## 2. The format (version 1)

```json
{
  "format": "cubelight",
  "version": 1,
  "type": "build",
  "title": "2–5 word name",
  "tagline": "One plain sentence.",
  "author": "your assistant name",
  "style": "one or two words",
  "survival": true,
  "editions": ["java", "bedrock"],
  "palette": { "KEY": "minecraft:block_id" },
  "phases": [{ "id": 1, "title": "Base and walls" }, { "id": 2, "title": "Roof and details" }],
  "steps": [
    {
      "name": "2–4 words",
      "phase": 1,
      "about": "What this step builds and where.",
      "tip": "How to line it up.",
      "helper": "A small job for a second builder.",
      "place": []
    }
  ]
}
```

Required: `format`, `version`, `type`, `title`, `palette`, `steps`, and each step's `name` and `place`. Everything else is optional. `difficulty` (`"Starter"`, `"Intermediate"`, `"Masterpiece"`), `time` (e.g. `"30–45 min"`) and `size` (`{ "width", "length", "height" }`) are worked out from the blocks when left out. Set `survival` to true when every block can be got in a survival world (crafted, mined, traded or found), however much work it takes; leave it out if the build uses Technical blocks from section 4.

### Palette

- Each key is 1–32 letters, digits or `_`, like `"S"` or `"log"`. Each value is a block id from the list in section 4, with or without `minecraft:`.
- Every key a placement uses must be in the palette. `air` is built in: never define it.
- Up to 128 keys.

### Placements

A step's `place` list is applied in order:

| Placement | Places |
|---|---|
| `{ "fill": "K", "from": [x, y, z], "to": [x, y, z] }` | Every block in the box between two opposite corners. |
| `{ "fill": "K", "from": [x, y, z], "to": [x, y, z], "walls": true }` | Only the four sides of that box, full height, one block thick, no floor or ceiling. The usual way to make a room. |
| `{ "block": "K", "at": [x, y, z] }` | One block. |
| `{ "block": "K", "at": [[x, y, z], [x, y, z]] }` | A block at each spot in the list. |
| `"fill": "air"` or `"block": "air"` | Removes blocks placed earlier: doorways, openings. |

Any placement may also have:

- `"note": "Front door"`: a short label shown in the 3D view.
- `"facing": "x"`: for a door, pane, gate or sign set in a wall that runs along Z (an east or west wall), and for stairs that climb along X. Leave it out for a wall that runs along X (front or back) and for stairs that climb along Z. `facing` only picks the axis: Cubelight can't store which way along it a stair climbs or a door opens, so a roof's back row of stairs uses the same entry as the front, and the `tip` says which way to turn them in the game.

Rules:

- **Later wins.** Where two placements hit the same spot, the later one replaces the earlier one, even in a later step. So build walls first, then put windows and doors over them.
- Doors are two blocks tall: place the door at both heights, e.g. `"at": [[0, 2, -3], [0, 3, -3]]`.
- Coordinates are whole numbers. X and Z within ±1000, Y from −64 to 512. Y is up.
- Up to 64 steps, 4,000 placements in a step, and 32,000 blocks in the whole build once the boxes are filled.

### Roofs

Stack rows that step in by one block per layer. For a gable roof along X: a row of stairs on each side at the eaves (one block outside the walls), the next rows one block higher and one block further in, and slabs or full blocks on the ridge. Fill the triangle at each end (the gable) with the wall block. For a flat roof, a fill box one block thick that covers the walls.

### Packs

A pack puts several builds together into one **Megabuild**; each build keeps its own steps.

```json
{ "format": "cubelight", "version": 1, "type": "pack", "title": "…", "tagline": "…", "builds": [ … ] }
```

Each entry in `builds` has:

- `at`: `[x, y, z]`, where that build's own `[0, 0, 0]` goes.
- `turn` (optional): `0`, `90`, `180` or `270` degrees clockwise seen from above, around the build's own `[0, 0, 0]`, before it moves to `at`.
- Either `build`: a whole build (every field of a build file except `format`, `version` and `type`), or `library`: one of Cubelight's own builds, by id.

Cubelight's library builds, with the space each one takes around its own `[0, 0, 0]` (before any turn):

| Id | Name | Footprint | Height | Blocks |
|---|---|---|---|---|
| `rainbow-cathedral` | Rainbow & Candy Cathedral | X -17 to 17, Z -6 to 47 | 58 | 11,050 |
| `cherry-treehouse` | Cherry Blossom Treehouse & Bridge | X -11 to 11, Z -11 to 11 | 22 | 1,410 |
| `coral-lighthouse` | Coral Bay Lighthouse & Cottage | X -13 to 13, Z -13 to 13 | 34 | 2,114 |
| `japanese-concrete-deck` | Concrete Deck & Japanese Garden | X -13 to 13, Z -13 to 13 | 12 | 2,018 |
| `giant-brick-toy-shop` | Giant Brick Toy Shop | X -12 to 12, Z -12 to 12 | 16 | 2,374 |
| `celestial-sky-observatory` | Celestial Sky Observatory & Orrery | X -17 to 17, Z -17 to 17 | 46 | 6,567 |
| `modern-resort-city` | Modern Resort City | X -37 to 41, Z -34 to 35 | 56 | 21,884 |
| `bakery-house` | Bakery House | X -12 to 13, Z -7 to 16 | 24 | 2,678 |
| `fantasy-pavilion` | Fantasy Pavilion | X -34 to 26, Z -33 to 16 | 54 | 11,675 |

Space builds so their footprints don't overlap: work out each build's X and Z range after its `at` (and turn), and leave a gap of at least 4 blocks. Up to 24 builds and 64,000 blocks in the whole pack.

## 3. Examples

A build: a garden shed in five steps (286 blocks).

```json
{
  "format": "cubelight",
  "version": 1,
  "type": "build",
  "title": "Garden shed",
  "tagline": "A small spruce shed with a stair roof and a lantern inside.",
  "author": "Cubelight",
  "style": "Cottage",
  "survival": true,
  "editions": ["java", "bedrock"],
  "palette": {
    "G": "minecraft:grass_block",
    "C": "minecraft:cobblestone",
    "W": "minecraft:spruce_planks",
    "L": "minecraft:oak_log",
    "D": "minecraft:spruce_door",
    "P": "minecraft:glass_pane",
    "R": "minecraft:spruce_stairs",
    "S": "minecraft:spruce_slab",
    "T": "minecraft:lantern",
    "F": "minecraft:poppy"
  },
  "phases": [{ "id": 1, "title": "Base and walls" }, { "id": 2, "title": "Roof and details" }],
  "steps": [
    {
      "name": "Ground and base",
      "phase": 1,
      "about": "Lay an 11 × 9 lawn, then a 7 × 5 cobblestone base on top of it for the floor.",
      "tip": "The base runs X -3 to 3 and Z -2 to 2; the door side faces -Z.",
      "helper": "Count the 7 cobblestones along the front edge.",
      "place": [
        { "fill": "G", "from": [-5, 0, -4], "to": [5, 0, 4] },
        { "fill": "C", "from": [-3, 1, -2], "to": [3, 1, 2] }
      ]
    },
    {
      "name": "Plank walls",
      "phase": 1,
      "about": "Raise three layers of spruce walls on the base, with an oak log in each corner.",
      "tip": "Walls only: leave the inside empty.",
      "helper": "Stack the four corner logs.",
      "place": [
        { "fill": "W", "from": [-3, 2, -2], "to": [3, 4, 2], "walls": true },
        { "fill": "L", "from": [-3, 2, -2], "to": [-3, 4, -2] },
        { "fill": "L", "from": [3, 2, -2], "to": [3, 4, -2] },
        { "fill": "L", "from": [-3, 2, 2], "to": [-3, 4, 2] },
        { "fill": "L", "from": [3, 2, 2], "to": [3, 4, 2] }
      ]
    },
    {
      "name": "Door and windows",
      "phase": 1,
      "about": "Set the door in the middle of the front wall and four glass panes into the walls.",
      "tip": "The side windows sit in walls that run along Z, so they face x.",
      "helper": "Place the two front windows.",
      "place": [
        { "block": "D", "at": [[0, 2, -2], [0, 3, -2]], "note": "Front door" },
        { "block": "P", "at": [[-2, 3, -2], [2, 3, -2]], "note": "Front windows" },
        { "block": "P", "at": [[-3, 3, 0], [3, 3, 0]], "facing": "x", "note": "Side windows" }
      ]
    },
    {
      "name": "Stair roof",
      "phase": 2,
      "about": "Close the top of the walls, then lay rows of spruce stairs up both sides to a slab ridge.",
      "tip": "Each row of stairs is one block higher and one block further in; the roof hangs one block past the walls.",
      "helper": "Hand up the stairs, row by row.",
      "place": [
        { "fill": "W", "from": [-3, 5, -2], "to": [3, 5, 2], "walls": true },
        { "fill": "W", "from": [-3, 6, -1], "to": [-3, 6, 1] },
        { "fill": "W", "from": [3, 6, -1], "to": [3, 6, 1] },
        { "fill": "R", "from": [-4, 5, -3], "to": [4, 5, -3] },
        { "fill": "R", "from": [-4, 5, 3], "to": [4, 5, 3] },
        { "fill": "R", "from": [-4, 6, -2], "to": [4, 6, -2] },
        { "fill": "R", "from": [-4, 6, 2], "to": [4, 6, 2] },
        { "fill": "R", "from": [-4, 7, -1], "to": [4, 7, -1] },
        { "fill": "R", "from": [-4, 7, 1], "to": [4, 7, 1] },
        { "fill": "S", "from": [-4, 7, 0], "to": [4, 7, 0], "note": "Ridge" }
      ]
    },
    {
      "name": "Lantern and flowers",
      "phase": 2,
      "about": "Put a lantern on the floor inside and two poppies by the front corners.",
      "helper": "Plant the poppies.",
      "place": [
        { "block": "T", "at": [0, 2, 1], "note": "Lantern" },
        { "block": "F", "at": [[-4, 1, -3], [4, 1, -3]] }
      ]
    }
  ]
}
```

A pack: two small builds written out, one turned, and one from the library.

```json
{
  "format": "cubelight",
  "version": 1,
  "type": "pack",
  "title": "Village corner",
  "tagline": "A well and a market stall beside the Cherry treehouse.",
  "author": "Cubelight",
  "builds": [
    {
      "at": [0, 0, 0],
      "build": {
        "title": "Stone well",
        "palette": { "G": "minecraft:grass_block", "C": "minecraft:cobblestone", "A": "minecraft:water", "F": "minecraft:oak_fence", "S": "minecraft:oak_slab" },
        "steps": [
          {
            "name": "Well ring",
            "place": [
              { "fill": "G", "from": [-2, 0, -2], "to": [2, 0, 2] },
              { "fill": "C", "from": [-1, 1, -1], "to": [1, 1, 1], "walls": true },
              { "block": "A", "at": [0, 1, 0] }
            ]
          },
          {
            "name": "Posts and roof",
            "place": [
              { "block": "F", "at": [[-1, 2, -1], [1, 2, -1], [-1, 2, 1], [1, 2, 1], [-1, 3, -1], [1, 3, -1], [-1, 3, 1], [1, 3, 1]] },
              { "fill": "S", "from": [-1, 4, -1], "to": [1, 4, 1] }
            ]
          }
        ]
      }
    },
    {
      "at": [8, 0, 0],
      "turn": 90,
      "build": {
        "title": "Market stall",
        "palette": { "P": "minecraft:oak_planks", "F": "minecraft:oak_fence", "W": "minecraft:white_wool", "R": "minecraft:red_wool", "B": "minecraft:barrel" },
        "steps": [
          {
            "name": "Counter and posts",
            "place": [
              { "fill": "P", "from": [-2, 1, -1], "to": [2, 1, -1] },
              { "fill": "F", "from": [-2, 1, 1], "to": [-2, 3, 1] },
              { "fill": "F", "from": [2, 1, 1], "to": [2, 3, 1] },
              { "block": "B", "at": [[-1, 1, 1], [1, 1, 1]] }
            ]
          },
          {
            "name": "Striped awning",
            "place": [
              { "fill": "W", "from": [-2, 4, -1], "to": [2, 4, 1] },
              { "fill": "R", "from": [-1, 4, -1], "to": [-1, 4, 1] },
              { "fill": "R", "from": [1, 4, -1], "to": [1, 4, 1] }
            ]
          }
        ]
      }
    },
    { "at": [-24, 0, 0], "library": "cherry-treehouse" }
  ]
}
```

## 4. Blocks

Cubelight draws all 1,165 Minecraft Java Edition blocks below (Minecraft Java 26.1). Use **only these ids**. They are Java ids; Cubelight adds the Bedrock id itself where it differs. The id says the shape: `_stairs`, `_slab`, `_wall`, `_fence`, `_fence_gate`, `_pane`, `_door`, `_trapdoor`, `_carpet`, torches and plants each look like what they are.

**Dyed blocks.** These come in all 16 colours, written `<colour>_<kind>`, like `light_blue_stained_glass_pane` or `red_wool`:

- Colours: white, orange, magenta, light_blue, yellow, lime, pink, gray, light_gray, cyan, purple, blue, brown, green, red, black.
- Kinds: banner, bed, candle, candle_cake, carpet, concrete, concrete_powder, glazed_terracotta, shulker_box, stained_glass, stained_glass_pane, terracotta, wall_banner, wool.

Plain versions without a colour also exist where listed below (for example `glass`, `glass_pane`, `terracotta`, `candle`, `shulker_box`).

**Structure** (322):

```text
acacia_door, acacia_fence, acacia_fence_gate, acacia_log, acacia_planks, acacia_shelf, acacia_slab,
acacia_stairs, acacia_trapdoor, acacia_wood, andesite, andesite_slab, andesite_stairs, andesite_wall,
bamboo_block, bamboo_door, bamboo_fence, bamboo_fence_gate, bamboo_mosaic, bamboo_mosaic_slab,
bamboo_mosaic_stairs, bamboo_planks, bamboo_shelf, bamboo_slab, bamboo_stairs, bamboo_trapdoor,
basalt, birch_door, birch_fence, birch_fence_gate, birch_log, birch_planks, birch_shelf, birch_slab,
birch_stairs, birch_trapdoor, birch_wood, blackstone, blackstone_slab, blackstone_stairs,
blackstone_wall, brick_slab, brick_stairs, brick_wall, bricks, calcite, cherry_door, cherry_fence,
cherry_fence_gate, cherry_log, cherry_planks, cherry_shelf, cherry_slab, cherry_stairs,
cherry_trapdoor, cherry_wood, chiseled_deepslate, chiseled_nether_bricks,
chiseled_polished_blackstone, chiseled_quartz_block, chiseled_red_sandstone, chiseled_resin_bricks,
chiseled_sandstone, chiseled_stone_bricks, chiseled_tuff, chiseled_tuff_bricks, cobbled_deepslate,
cobbled_deepslate_slab, cobbled_deepslate_stairs, cobbled_deepslate_wall, cobblestone,
cobblestone_slab, cobblestone_stairs, cobblestone_wall, cracked_deepslate_bricks,
cracked_deepslate_tiles, cracked_nether_bricks, cracked_polished_blackstone_bricks,
cracked_stone_bricks, crimson_door, crimson_fence, crimson_fence_gate, crimson_hyphae,
crimson_planks, crimson_shelf, crimson_slab, crimson_stairs, crimson_stem, crimson_trapdoor,
crying_obsidian, cut_red_sandstone, cut_red_sandstone_slab, cut_sandstone, cut_sandstone_slab,
dark_oak_door, dark_oak_fence, dark_oak_fence_gate, dark_oak_log, dark_oak_planks, dark_oak_shelf,
dark_oak_slab, dark_oak_stairs, dark_oak_trapdoor, dark_oak_wood, deepslate, deepslate_brick_slab,
deepslate_brick_stairs, deepslate_brick_wall, deepslate_bricks, deepslate_tile_slab,
deepslate_tile_stairs, deepslate_tile_wall, deepslate_tiles, diorite, diorite_slab, diorite_stairs,
diorite_wall, dripstone_block, end_stone, end_stone_brick_slab, end_stone_brick_stairs,
end_stone_brick_wall, end_stone_bricks, gilded_blackstone, granite, granite_slab, granite_stairs,
granite_wall, infested_chiseled_stone_bricks, infested_cobblestone, infested_cracked_stone_bricks,
infested_deepslate, infested_mossy_stone_bricks, infested_stone, infested_stone_bricks, iron_door,
iron_trapdoor, jungle_door, jungle_fence, jungle_fence_gate, jungle_log, jungle_planks, jungle_shelf,
jungle_slab, jungle_stairs, jungle_trapdoor, jungle_wood, ladder, mangrove_door, mangrove_fence,
mangrove_fence_gate, mangrove_log, mangrove_planks, mangrove_shelf, mangrove_slab, mangrove_stairs,
mangrove_trapdoor, mangrove_wood, mossy_cobblestone, mossy_cobblestone_slab,
mossy_cobblestone_stairs, mossy_cobblestone_wall, mossy_stone_brick_slab, mossy_stone_brick_stairs,
mossy_stone_brick_wall, mossy_stone_bricks, mud_brick_slab, mud_brick_stairs, mud_brick_wall,
mud_bricks, nether_brick_fence, nether_brick_slab, nether_brick_stairs, nether_brick_wall,
nether_bricks, oak_door, oak_fence, oak_fence_gate, oak_log, oak_planks, oak_shelf, oak_slab,
oak_stairs, oak_trapdoor, oak_wood, obsidian, packed_mud, pale_oak_door, pale_oak_fence,
pale_oak_fence_gate, pale_oak_log, pale_oak_planks, pale_oak_shelf, pale_oak_slab, pale_oak_stairs,
pale_oak_trapdoor, pale_oak_wood, petrified_oak_slab, polished_andesite, polished_andesite_slab,
polished_andesite_stairs, polished_basalt, polished_blackstone, polished_blackstone_brick_slab,
polished_blackstone_brick_stairs, polished_blackstone_brick_wall, polished_blackstone_bricks,
polished_blackstone_button, polished_blackstone_pressure_plate, polished_blackstone_slab,
polished_blackstone_stairs, polished_blackstone_wall, polished_deepslate, polished_deepslate_slab,
polished_deepslate_stairs, polished_deepslate_wall, polished_diorite, polished_diorite_slab,
polished_diorite_stairs, polished_granite, polished_granite_slab, polished_granite_stairs,
polished_tuff, polished_tuff_slab, polished_tuff_stairs, polished_tuff_wall, quartz_block,
quartz_bricks, quartz_pillar, quartz_slab, quartz_stairs, red_nether_brick_slab,
red_nether_brick_stairs, red_nether_brick_wall, red_nether_bricks, red_sandstone, red_sandstone_slab,
red_sandstone_stairs, red_sandstone_wall, reinforced_deepslate, resin_block, resin_brick_slab,
resin_brick_stairs, resin_brick_wall, resin_bricks, sandstone, sandstone_slab, sandstone_stairs,
sandstone_wall, scaffolding, smooth_basalt, smooth_quartz, smooth_quartz_slab, smooth_quartz_stairs,
smooth_red_sandstone, smooth_red_sandstone_slab, smooth_red_sandstone_stairs, smooth_sandstone,
smooth_sandstone_slab, smooth_sandstone_stairs, smooth_stone, smooth_stone_slab, spruce_door,
spruce_fence, spruce_fence_gate, spruce_log, spruce_planks, spruce_shelf, spruce_slab, spruce_stairs,
spruce_trapdoor, spruce_wood, stone, stone_brick_slab, stone_brick_stairs, stone_brick_wall,
stone_bricks, stone_button, stone_pressure_plate, stone_slab, stone_stairs, stripped_acacia_log,
stripped_acacia_wood, stripped_bamboo_block, stripped_birch_log, stripped_birch_wood,
stripped_cherry_log, stripped_cherry_wood, stripped_crimson_hyphae, stripped_crimson_stem,
stripped_dark_oak_log, stripped_dark_oak_wood, stripped_jungle_log, stripped_jungle_wood,
stripped_mangrove_log, stripped_mangrove_wood, stripped_oak_log, stripped_oak_wood,
stripped_pale_oak_log, stripped_pale_oak_wood, stripped_spruce_log, stripped_spruce_wood,
stripped_warped_hyphae, stripped_warped_stem, tuff, tuff_brick_slab, tuff_brick_stairs,
tuff_brick_wall, tuff_bricks, tuff_slab, tuff_stairs, tuff_wall, warped_door, warped_fence,
warped_fence_gate, warped_hyphae, warped_planks, warped_shelf, warped_slab, warped_stairs,
warped_stem, warped_trapdoor
```

**Trim and colour** (79):

```text
chiseled_copper, copper_block, copper_door, copper_grate, copper_trapdoor, cut_copper,
cut_copper_slab, cut_copper_stairs, dark_prismarine, dark_prismarine_slab, dark_prismarine_stairs,
exposed_chiseled_copper, exposed_copper, exposed_copper_door, exposed_copper_grate,
exposed_copper_trapdoor, exposed_cut_copper, exposed_cut_copper_slab, exposed_cut_copper_stairs,
oxidized_chiseled_copper, oxidized_copper, oxidized_copper_door, oxidized_copper_grate,
oxidized_copper_trapdoor, oxidized_cut_copper, oxidized_cut_copper_slab, oxidized_cut_copper_stairs,
prismarine, prismarine_brick_slab, prismarine_brick_stairs, prismarine_bricks, prismarine_slab,
prismarine_stairs, prismarine_wall, purpur_block, purpur_pillar, purpur_slab, purpur_stairs,
terracotta, waxed_chiseled_copper, waxed_copper_block, waxed_copper_door, waxed_copper_grate,
waxed_copper_trapdoor, waxed_cut_copper, waxed_cut_copper_slab, waxed_cut_copper_stairs,
waxed_exposed_chiseled_copper, waxed_exposed_copper, waxed_exposed_copper_door,
waxed_exposed_copper_grate, waxed_exposed_copper_trapdoor, waxed_exposed_cut_copper,
waxed_exposed_cut_copper_slab, waxed_exposed_cut_copper_stairs, waxed_oxidized_chiseled_copper,
waxed_oxidized_copper, waxed_oxidized_copper_door, waxed_oxidized_copper_grate,
waxed_oxidized_copper_trapdoor, waxed_oxidized_cut_copper, waxed_oxidized_cut_copper_slab,
waxed_oxidized_cut_copper_stairs, waxed_weathered_chiseled_copper, waxed_weathered_copper,
waxed_weathered_copper_door, waxed_weathered_copper_grate, waxed_weathered_copper_trapdoor,
waxed_weathered_cut_copper, waxed_weathered_cut_copper_slab, waxed_weathered_cut_copper_stairs,
weathered_chiseled_copper, weathered_copper, weathered_copper_door, weathered_copper_grate,
weathered_copper_trapdoor, weathered_cut_copper, weathered_cut_copper_slab,
weathered_cut_copper_stairs
```

**Glass** (3):

```text
glass, glass_pane, tinted_glass
```

**Light and detail** (186):

```text
acacia_hanging_sign, acacia_sign, acacia_wall_hanging_sign, acacia_wall_sign, amethyst_block,
bamboo_hanging_sign, bamboo_sign, bamboo_wall_hanging_sign, bamboo_wall_sign, beacon, bell,
birch_hanging_sign, birch_sign, birch_wall_hanging_sign, birch_wall_sign, bookshelf, cake, campfire,
candle, candle_cake, cherry_hanging_sign, cherry_sign, cherry_wall_hanging_sign, cherry_wall_sign,
chiseled_bookshelf, coal_block, conduit, copper_bars, copper_bulb, copper_chain, copper_golem_statue,
copper_lantern, copper_torch, copper_wall_torch, creeper_head, creeper_wall_head,
crimson_hanging_sign, crimson_sign, crimson_wall_hanging_sign, crimson_wall_sign,
dark_oak_hanging_sign, dark_oak_sign, dark_oak_wall_hanging_sign, dark_oak_wall_sign, decorated_pot,
diamond_block, dragon_egg, dragon_head, dragon_wall_head, dried_ghast, emerald_block, end_rod,
exposed_copper_bars, exposed_copper_bulb, exposed_copper_chain, exposed_copper_golem_statue,
exposed_copper_lantern, fire, flower_pot, glowstone, gold_block, heavy_core, iron_bars, iron_block,
iron_chain, jack_o_lantern, jungle_hanging_sign, jungle_sign, jungle_wall_hanging_sign,
jungle_wall_sign, lantern, lapis_block, mangrove_hanging_sign, mangrove_sign,
mangrove_wall_hanging_sign, mangrove_wall_sign, netherite_block, oak_hanging_sign, oak_sign,
oak_wall_hanging_sign, oak_wall_sign, ochre_froglight, oxidized_copper_bars, oxidized_copper_bulb,
oxidized_copper_chain, oxidized_copper_golem_statue, oxidized_copper_lantern, pale_oak_hanging_sign,
pale_oak_sign, pale_oak_wall_hanging_sign, pale_oak_wall_sign, pearlescent_froglight, piglin_head,
piglin_wall_head, player_head, player_wall_head, potted_acacia_sapling, potted_allium,
potted_azalea_bush, potted_azure_bluet, potted_bamboo, potted_birch_sapling, potted_blue_orchid,
potted_brown_mushroom, potted_cactus, potted_cherry_sapling, potted_closed_eyeblossom,
potted_cornflower, potted_crimson_fungus, potted_crimson_roots, potted_dandelion,
potted_dark_oak_sapling, potted_dead_bush, potted_fern, potted_flowering_azalea_bush,
potted_golden_dandelion, potted_jungle_sapling, potted_lily_of_the_valley, potted_mangrove_propagule,
potted_oak_sapling, potted_open_eyeblossom, potted_orange_tulip, potted_oxeye_daisy,
potted_pale_oak_sapling, potted_pink_tulip, potted_poppy, potted_red_mushroom, potted_red_tulip,
potted_spruce_sapling, potted_torchflower, potted_warped_fungus, potted_warped_roots,
potted_white_tulip, potted_wither_rose, raw_copper_block, raw_gold_block, raw_iron_block,
sea_lantern, shroomlight, skeleton_skull, skeleton_wall_skull, soul_campfire, soul_fire,
soul_lantern, soul_torch, soul_wall_torch, spruce_hanging_sign, spruce_sign,
spruce_wall_hanging_sign, spruce_wall_sign, torch, verdant_froglight, wall_torch,
warped_hanging_sign, warped_sign, warped_wall_hanging_sign, warped_wall_sign, waxed_copper_bars,
waxed_copper_bulb, waxed_copper_chain, waxed_copper_golem_statue, waxed_copper_lantern,
waxed_exposed_copper_bars, waxed_exposed_copper_bulb, waxed_exposed_copper_chain,
waxed_exposed_copper_golem_statue, waxed_exposed_copper_lantern, waxed_oxidized_copper_bars,
waxed_oxidized_copper_bulb, waxed_oxidized_copper_chain, waxed_oxidized_copper_golem_statue,
waxed_oxidized_copper_lantern, waxed_weathered_copper_bars, waxed_weathered_copper_bulb,
waxed_weathered_copper_chain, waxed_weathered_copper_golem_statue, waxed_weathered_copper_lantern,
weathered_copper_bars, weathered_copper_bulb, weathered_copper_chain, weathered_copper_golem_statue,
weathered_copper_lantern, wither_skeleton_skull, wither_skeleton_wall_skull, zombie_head,
zombie_wall_head
```

**Garden and nature** (229):

```text
acacia_leaves, acacia_sapling, allium, amethyst_cluster, ancient_debris, attached_melon_stem,
attached_pumpkin_stem, azalea, azalea_leaves, azure_bluet, bamboo, bamboo_sapling, bee_nest,
beetroots, big_dripleaf, big_dripleaf_stem, birch_leaves, birch_sapling, blue_ice, blue_orchid,
bone_block, brain_coral, brain_coral_block, brain_coral_fan, brain_coral_wall_fan, brown_mushroom,
brown_mushroom_block, bubble_coral, bubble_coral_block, bubble_coral_fan, bubble_coral_wall_fan,
budding_amethyst, bush, cactus, cactus_flower, carrots, carved_pumpkin, cave_vines, cave_vines_plant,
cherry_leaves, cherry_sapling, chorus_flower, chorus_plant, clay, closed_eyeblossom, coal_ore,
coarse_dirt, cobweb, cocoa, copper_ore, cornflower, creaking_heart, crimson_fungus, crimson_nylium,
crimson_roots, dandelion, dark_oak_leaves, dark_oak_sapling, dead_brain_coral,
dead_brain_coral_block, dead_brain_coral_fan, dead_brain_coral_wall_fan, dead_bubble_coral,
dead_bubble_coral_block, dead_bubble_coral_fan, dead_bubble_coral_wall_fan, dead_bush,
dead_fire_coral, dead_fire_coral_block, dead_fire_coral_fan, dead_fire_coral_wall_fan,
dead_horn_coral, dead_horn_coral_block, dead_horn_coral_fan, dead_horn_coral_wall_fan,
dead_tube_coral, dead_tube_coral_block, dead_tube_coral_fan, dead_tube_coral_wall_fan,
deepslate_coal_ore, deepslate_copper_ore, deepslate_diamond_ore, deepslate_emerald_ore,
deepslate_gold_ore, deepslate_iron_ore, deepslate_lapis_ore, deepslate_redstone_ore, diamond_ore,
dirt, dirt_path, dried_kelp_block, emerald_ore, farmland, fern, fire_coral, fire_coral_block,
fire_coral_fan, fire_coral_wall_fan, firefly_bush, flowering_azalea, flowering_azalea_leaves,
frogspawn, frosted_ice, glow_lichen, gold_ore, golden_dandelion, grass_block, gravel, hanging_roots,
hay_block, honeycomb_block, horn_coral, horn_coral_block, horn_coral_fan, horn_coral_wall_fan, ice,
iron_ore, jungle_leaves, jungle_sapling, kelp, kelp_plant, lapis_ore, large_amethyst_bud, large_fern,
lava, leaf_litter, lilac, lily_of_the_valley, lily_pad, magma_block, mangrove_leaves,
mangrove_propagule, mangrove_roots, medium_amethyst_bud, melon, melon_stem, moss_block, moss_carpet,
mud, muddy_mangrove_roots, mushroom_stem, mycelium, nether_gold_ore, nether_quartz_ore,
nether_sprouts, nether_wart, nether_wart_block, netherrack, oak_leaves, oak_sapling, open_eyeblossom,
orange_tulip, oxeye_daisy, packed_ice, pale_hanging_moss, pale_moss_block, pale_moss_carpet,
pale_oak_leaves, pale_oak_sapling, peony, pink_petals, pink_tulip, pitcher_crop, pitcher_plant,
podzol, pointed_dripstone, poppy, potatoes, powder_snow, pumpkin, pumpkin_stem, red_mushroom,
red_mushroom_block, red_sand, red_tulip, redstone_ore, resin_clump, rooted_dirt, rose_bush, sand,
sculk, sculk_catalyst, sculk_shrieker, sculk_vein, sea_pickle, seagrass, short_dry_grass,
short_grass, small_amethyst_bud, small_dripleaf, sniffer_egg, snow, snow_block, soul_sand, soul_soil,
sponge, spore_blossom, spruce_leaves, spruce_sapling, sugar_cane, sunflower, suspicious_gravel,
suspicious_sand, sweet_berry_bush, tall_dry_grass, tall_grass, tall_seagrass, torchflower,
torchflower_crop, tube_coral, tube_coral_block, tube_coral_fan, tube_coral_wall_fan, turtle_egg,
twisting_vines, twisting_vines_plant, vine, warped_fungus, warped_nylium, warped_roots,
warped_wart_block, water, weeping_vines, weeping_vines_plant, wet_sponge, wheat, white_tulip,
wildflowers, wither_rose
```

**Redstone and tools** (102):

```text
acacia_button, acacia_pressure_plate, activator_rail, anvil, bamboo_button, bamboo_pressure_plate,
barrel, beehive, birch_button, birch_pressure_plate, blast_furnace, brewing_stand,
calibrated_sculk_sensor, cartography_table, cauldron, cherry_button, cherry_pressure_plate, chest,
chipped_anvil, comparator, composter, copper_chest, crafter, crafting_table, crimson_button,
crimson_pressure_plate, damaged_anvil, dark_oak_button, dark_oak_pressure_plate, daylight_detector,
detector_rail, dispenser, dropper, enchanting_table, ender_chest, exposed_copper_chest,
exposed_lightning_rod, fletching_table, furnace, grindstone, heavy_weighted_pressure_plate,
honey_block, hopper, jukebox, jungle_button, jungle_pressure_plate, lava_cauldron, lectern, lever,
light_weighted_pressure_plate, lightning_rod, lodestone, loom, mangrove_button,
mangrove_pressure_plate, note_block, oak_button, oak_pressure_plate, observer, oxidized_copper_chest,
oxidized_lightning_rod, pale_oak_button, pale_oak_pressure_plate, piston, piston_head,
powder_snow_cauldron, powered_rail, rail, redstone_block, redstone_lamp, redstone_torch,
redstone_wall_torch, redstone_wire, repeater, respawn_anchor, sculk_sensor, shulker_box, slime_block,
smithing_table, smoker, spruce_button, spruce_pressure_plate, sticky_piston, stonecutter, target,
tnt, trapped_chest, tripwire, tripwire_hook, warped_button, warped_pressure_plate, water_cauldron,
waxed_copper_chest, waxed_exposed_copper_chest, waxed_exposed_lightning_rod, waxed_lightning_rod,
waxed_oxidized_copper_chest, waxed_oxidized_lightning_rod, waxed_weathered_copper_chest,
waxed_weathered_lightning_rod, weathered_copper_chest, weathered_lightning_rod
```

**Technical (creative only)** (20):

```text
barrier, bedrock, bubble_column, chain_command_block, command_block, end_gateway, end_portal,
end_portal_frame, jigsaw, light, moving_piston, nether_portal, repeating_command_block, spawner,
structure_block, structure_void, test_block, test_instance_block, trial_spawner, vault
```

## 5. Check before you answer

1. Every `fill` and `block` key is in the palette, or is `air`.
2. Every palette value is an id from section 4. No made-up ids, no mod ids, no block states in brackets.
3. Every coordinate is three whole numbers; Y 0 is the ground and the floor sits on Y 1.
4. Box sizes add up: work out width × length × height for each solid fill, use `"walls": true` for rooms, and keep the build under 32,000 blocks (a pack under 64,000).
5. Steps go bottom to top, 4–8 of them, each with a `name` and a non-empty `place`. Windows and doors come after the walls they sit in.
6. Doors are placed at two heights; doors, panes, gates and signs in walls along Z have `"facing": "x"`.
7. In a pack, builds don't overlap and each has either `build` or `library`.
8. The JSON is valid: double quotes, no comments, no trailing commas. Reply with the one ```json block only.

If Cubelight shows an error, it names the step and placement, like *Step 3 “Roof”, place 2: “R” isn’t in the palette*. Fix that spot and send the whole file again.

## Reference files

Next to this file, for tools and for checking; nothing in them is needed to write a file:

- `references/cubelight-v1.schema.json`: the JSON Schema for builds and packs.
- `references/blocks.json`: every block with its name, Bedrock id, category, shape and colour.
- `references/examples/`: longer example files, including one an assistant wrote from the format alone.
