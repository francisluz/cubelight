---
name: cubelight-builds
description: Write Minecraft builds as Cubelight files (.cubelight.json), the JSON that Cubelight turns into a step-by-step building manual with a 3D view and a materials list. Use it when someone asks for a Minecraft build, building guide, blueprint or a group of builds (a pack, village or Megabuild) as a Cubelight file, or to fix a Cubelight file that shows an error.
---

# Cubelight builds

A Cubelight file describes a Minecraft build as steps that a player, often a child with a parent, follows one at a time. Cubelight (https://cubelight.app) reads the file, fills in the blocks, counts the materials and draws each step in 3D. This file has everything needed to write one: how to plan it, the format, every block id, two examples and a final check.

Answer with the file only, as JSON in one ```json code block. Name it `something.cubelight.json` if you save it. The person opens Cubelight, goes to **New manual → Import**, and drops or pastes it.

## 1. Plan the build first

Before writing JSON, decide:

- **Size.** Width (X), length (Z) and height (Y) in blocks. Small: 7–11 wide. Medium: 12–20. Large: 21–40. Stay well under {{BUILD_CAP}} blocks; a 20 × 20 × 12 solid box is already 4,800, so make rooms hollow.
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
- Up to {{MAX_PALETTE}} keys.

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
- Up to {{MAX_STEPS}} steps, {{MAX_PLACE}} placements in a step, and {{BUILD_CAP}} blocks in the whole build once the boxes are filled.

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

{{LIBRARY_TABLE}}

Space builds so their footprints don't overlap: work out each build's X and Z range after its `at` (and turn), and leave a gap of at least 4 blocks. Up to {{PACK_BUILD_CAP}} builds and {{PACK_CAP}} blocks in the whole pack.

## 3. Examples

A build: a garden shed in five steps ({{BUILD_EXAMPLE_BLOCKS}} blocks).

```json
{{BUILD_EXAMPLE}}
```

A pack: two small builds written out, one turned, and one from the library.

```json
{{PACK_EXAMPLE}}
```

## 4. Blocks

Cubelight draws all {{BLOCK_COUNT}} Minecraft Java Edition blocks below (Minecraft Java {{JAVA_VERSION}}). Use **only these ids**. They are Java ids; Cubelight adds the Bedrock id itself where it differs. The id says the shape: `_stairs`, `_slab`, `_wall`, `_fence`, `_fence_gate`, `_pane`, `_door`, `_trapdoor`, `_carpet`, torches and plants each look like what they are.

{{DYED}}

{{BLOCK_LIST}}

## 5. Check before you answer

1. Every `fill` and `block` key is in the palette, or is `air`.
2. Every palette value is an id from section 4. No made-up ids, no mod ids, no block states in brackets.
3. Every coordinate is three whole numbers; Y 0 is the ground and the floor sits on Y 1.
4. Box sizes add up: work out width × length × height for each solid fill, use `"walls": true` for rooms, and keep the build under {{BUILD_CAP}} blocks (a pack under {{PACK_CAP}}).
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
