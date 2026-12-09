# The Cubelight build file, version 1

A Cubelight file is plain JSON that describes a Minecraft build as a step-by-step manual. One file holds either one **build** or a **pack** (several builds placed together into one Megabuild).

- Extension: `.cubelight.json`. Any text editor or JSON tool can open it.
- Schema: [`cubelight-v1.schema.json`](cubelight-v1.schema.json) (JSON Schema 2020-12). Its `$id`, `https://cubelight.app/format/v1.schema.json`, names the schema; it isn't a link that loads yet.
- The public page: https://cubelight.app/pages/format (spec, prompt, schema and examples to copy or download).
- Examples: [`examples/`](examples/).
- A prompt to give ChatGPT, Claude or Gemini: [`prompt.md`](prompt.md).

The format is meant to be written by a chat assistant as well as by Cubelight. Nobody lists thousands of coordinates: a step places **fill boxes** (a corner, the opposite corner, one block) and **single blocks**. Cubelight fills the boxes in, counts the materials and draws the 3D steps.

The flow: ask an assistant for a build, save its answer as `something.cubelight.json` (or copy it), then in Cubelight choose **New manual → Import** and drop the file or paste the text.

## A small example

```json
{
  "format": "cubelight",
  "version": 1,
  "type": "build",
  "title": "Tiny hut",
  "palette": {
    "P": "minecraft:oak_planks",
    "G": "minecraft:glass",
    "L": "minecraft:lantern"
  },
  "steps": [
    { "name": "Floor", "place": [
      { "fill": "P", "from": [0, 0, 0], "to": [4, 0, 4] }
    ]},
    { "name": "Walls", "place": [
      { "fill": "P", "from": [0, 1, 0], "to": [4, 3, 4], "walls": true },
      { "block": "G", "at": [[2, 2, 0], [2, 2, 4]] },
      { "block": "air", "at": [2, 1, 0] }
    ]},
    { "name": "Light", "place": [
      { "block": "L", "at": [2, 1, 2] }
    ]}
  ]
}
```

That is a 5 × 5 oak floor, three layers of oak walls (four sides only), two glass windows set into the walls, a doorway cut out with `air`, and a lantern inside: 73 blocks in three steps.

## Coordinates

- Whole numbers only: `[x, y, z]`.
- **Y is up.** Y 0 is the ground layer (grass, sand, water); a building's floor usually goes on Y 1. Y may go from −64 to 512.
- X and Z run along the ground, each within ±1000. Centre a build on X 0, Z 0 so it turns neatly inside a pack.
- X+ is east, Z+ is south, as in Minecraft. The front of a build usually faces −Z (north).

## Build files

| Field | Required | What it is |
|---|---|---|
| `format` | yes | Always `"cubelight"`. |
| `version` | yes | Always `1` for this version. |
| `type` | yes | `"build"`. |
| `title` | yes | The build's name, up to 120 characters. |
| `tagline` | no | One plain sentence about it. |
| `author` | no | Who or what made the file, e.g. `"Claude"` or a name. |
| `style` | no | A word or two, e.g. `"Medieval"`, `"Japanese"`, `"Modern"`. |
| `difficulty` | no | `"Starter"`, `"Intermediate"` or `"Masterpiece"`. Worked out from the block count when left out. |
| `time` | no | How long it takes, e.g. `"30–45 min"`. Worked out when left out. |
| `size` | no | `{ "width", "length", "height" }` in blocks (X, Z, Y). Cubelight measures the blocks itself and notes any difference. |
| `survival` | no | `true` if every block is easy to get in survival. |
| `editions` | no | Which editions it builds in the same way: `["java", "bedrock"]`. |
| `palette` | yes | The blocks it uses, each with a short key. See below. |
| `phases` | no | Named groups of steps: `[{ "id": 1, "title": "Base and walls" }]`. |
| `steps` | yes | The steps in building order, 1 to 64 of them. |
| `$schema` | no | Allowed and ignored. Cubelight doesn't write it: the schema has no address an editor can load yet. |

Cubelight ignores fields it doesn't know and says so when it reads the file.

### Palette

The palette names each block once, under a short key that the steps use:

```json
"palette": {
  "S": "minecraft:stone_bricks",
  "log": "minecraft:spruce_log",
  "G": { "java": "minecraft:glass_pane", "bedrock": "minecraft:glass_pane" }
}
```

- A key is 1 to 32 letters, digits or `_`. Single letters are fine; so are names like `oak_log`.
- A value is a Java Edition block id, with or without `minecraft:`. Block states such as `[facing=north]` are allowed and ignored.
- Or an object: `java` (required), `bedrock` when the Bedrock id differs (182 blocks do; Cubelight writes it for you), and `look`: one of Cubelight's own block ids to draw it with. Cubelight writes `look` only when two blocks share a Java id; assistants can leave it out.
- `air` is built in and can't be redefined. Placing `air` removes blocks placed earlier.

Every Minecraft block works: Cubelight draws all 1,165 Java blocks, each with its own colour, pattern and shape (see [Blocks](#blocks)). Older ids such as `chain` and `grass` still read, and so does a Bedrock id written where the Java one goes. A block that isn't Minecraft's (a mod's, say) is drawn like the nearest one, with a note, and keeps its real id and name in Materials and in exports.

### Steps

| Field | Required | What it is |
|---|---|---|
| `name` | yes | 2–4 words, e.g. `"Stone footing"`. Shown in the step list. |
| `place` | yes | What this step places, in order. See below. |
| `title` | no | A longer heading. Defaults to `name`. |
| `phase` | no | The `id` of a phase in `phases`. |
| `about` | no | One or two sentences on what this step builds. Written from the block counts when left out. |
| `tip` | no | A tip for lining things up, e.g. `"Keep the door centred on X 0."` |
| `helper` | no | A job for a second builder (a child, a friend). |
| `instructions` | no | A checklist: `[{ "title": "…", "detail": "…", "coords": "X -3..3, Y 1" }]`. Made from the blocks when left out. |

Steps are numbered by their order in the list.

### Placing blocks

Each entry in `place` is one of these:

**A fill box**: every block from one corner to the opposite corner.

```json
{ "fill": "S", "from": [-3, 1, -3], "to": [3, 4, 3] }
```

**Walls only**: the four sides of the box, one block thick and full height, with no floor and no ceiling. This is the usual way to make a room.

```json
{ "fill": "S", "from": [-3, 1, -3], "to": [3, 4, 3], "walls": true }
```

**Single blocks**, at one spot or a list of spots:

```json
{ "block": "L", "at": [0, 5, 0] }
{ "block": "G", "at": [[-1, 2, -3], [1, 2, -3]] }
```

**Removing blocks**: `air` in a fill or a block entry:

```json
{ "block": "air", "at": [[0, 1, -3], [0, 2, -3]] }
```

Any entry may also have:

- `note`: a short label for those blocks, e.g. `"Front door"`. Shown when someone taps a block in the 3D view.
- `facing`: `"x"` for a door, pane, gate or sign set in a wall that runs along Z (an east or west wall), and for stairs that climb along X; leave it out (or `"z"`) for a wall along X or stairs that climb along Z.

Doors are two blocks tall: place the door block at both heights. Cubelight doesn't store block states, so stairs, slabs, beds and trapdoors are placed by their id alone; say which way they face in the step's `about` or `tip` when it matters.

Rules:

1. **Later wins.** Entries are applied in order, step by step. Where two place a block at the same spot, the later one replaces the earlier one, and that block belongs to the later step. Put walls first, then windows and doors over them.
2. `from` and `to` can be any two opposite corners; their order doesn't matter.
3. A step that ends up with no blocks of its own (all replaced or removed later) gets a note when the file is read.

## Packs

A pack puts several builds together. Each one goes at an offset and can be turned, and together they make the **Megabuild**, which Cubelight previews in 3D. Each build keeps its own steps.

```json
{
  "format": "cubelight",
  "version": 1,
  "type": "pack",
  "title": "Harbour village",
  "tagline": "A lighthouse, two cottages and a pier.",
  "builds": [
    { "at": [0, 0, 0], "build": { "title": "Cottage", "palette": { … }, "steps": [ … ] } },
    { "at": [18, 0, 0], "turn": 90, "build": { … } },
    { "at": [-40, 0, 10], "library": "coral-lighthouse" }
  ]
}
```

| Field | Required | What it is |
|---|---|---|
| `format`, `version` | yes | As for a build. |
| `type` | yes | `"pack"`. |
| `title` | yes | The pack's name. |
| `tagline`, `author` | no | As for a build. |
| `builds` | yes | 1 to 24 builds. |

Each entry in `builds`:

| Field | Required | What it is |
|---|---|---|
| `at` | yes | `[x, y, z]`: where the build's own `[0, 0, 0]` goes in the Megabuild. |
| `turn` | no | `0`, `90`, `180` or `270` degrees, clockwise seen from above, around the build's own `[0, 0, 0]`. Applied before moving it to `at`. 90 turns east (X+) into south (Z+). |
| `build` | one of these | A whole build: every field of a build file except `format`, `version` and `type`. |
| `library` | one of these | The id of a build from Cubelight's library, instead of writing it out. |

Library ids: `rainbow-cathedral`, `cherry-treehouse`, `coral-lighthouse`, `japanese-concrete-deck`, `giant-brick-toy-shop`, `celestial-sky-observatory`, `modern-resort-city`.

Builds whose boxes overlap get a note when the file is read; where they share a spot, the later build wins.

## Limits

| | Limit |
|---|---|
| Blocks in one build, after boxes are filled | 32,000 |
| Blocks in a pack's whole Megabuild | 64,000 |
| Builds in a pack | 24 |
| Steps in a build | 64 |
| Entries in one step's `place` | 4,000 |
| Palette keys | 128 |

Fill boxes count by the blocks they fill, so a 100 × 1 × 100 floor counts as 10,000. Hollow rooms with `"walls": true` keep the count down.

## How Cubelight reads a file

- **Worked out from the blocks:** the materials list (every block and how many), the size, the difficulty and time when they're missing, and the text of any step that has no `about` or `instructions`.
- **Forgiving:** a pasted answer can include a ```` ```json ```` fence and words before or after the JSON. One stray comma before `}` or `]` is removed, with a note.
- **Errors are specific.** They name the step and entry, like *Step 2 “Walls”, place 3: “Q” isn’t in the palette*. Inside a pack they start with the build: *Build 2 “Cottage”: Step 1 …*. Cubelight lists up to 12 at once.
- **Notes don't stop the import.** Examples: unknown fields, blocks drawn like a nearby block, a `size` that differs from the blocks, overlapping builds in a pack.

## Blocks

The full list is in [`blocks.md`](blocks.md) (for people) and [`blocks.json`](blocks.json) (for tools): 1,165 blocks from Minecraft Java 26.1, each with its name, its Bedrock id where that differs, its category and the shape Cubelight draws.

| Category | Blocks | What's in it |
|---|---|---|
| Structure | 322 | Stone, bricks, wood: blocks, stairs, slabs, walls, fences, doors. |
| Trim & colour | 143 | Concrete, terracotta, copper, prismarine and purpur. |
| Wool | 80 | Wool, carpets, beds and banners in all 16 colours. |
| Glass | 35 | Glass and panes, clear and stained. |
| Light & detail | 218 | Lights, metal and gem blocks, signs, heads, pots. |
| Garden | 229 | Ground, plants, leaves, ores, ice and coral. |
| Redstone & tools | 118 | Redstone parts, rails, workstations, storage. |
| Technical | 20 | Creative-only blocks: portals, command blocks, barriers. |

Shapes follow the id: `_stairs`, `_slab`, `_wall`, `_fence`, `_pane`, `_door`, `_trapdoor`, carpets, torches, flowers and other plants each get their own. Doors, panes, gates and signs take `"facing": "x"` when their wall runs along Z, and stairs take it to climb along X. The looks are drawn by Cubelight; they aren't Minecraft's textures.

## Versions

`version` goes up only when an old reader could misread a new file. A newer file opened in an older Cubelight is refused with a message to update; it is never read halfway. New optional fields can arrive within version 1, and older readers ignore them with a note.

Cubelight also still reads the manuals it exported before version 1 (a `steps` list plus a `voxels` list).

## Files here

| File | What it is |
|---|---|
| [`cubelight-v1.schema.json`](cubelight-v1.schema.json) | JSON Schema for builds and packs. |
| [`skills/cubelight-builds/`](../../skills/cubelight-builds/SKILL.md) (at the repo root) | The format as an Agent Skill: `SKILL.md` alone has everything an assistant needs (planning, rules, every block id, examples, a final check), with the schema, `blocks.json` and the examples beside it in `references/`. Install it with `npx skills add <owner>/<repo> --skill cubelight-builds`. Made by `npm run gen:skill`; `npm run test:format` fails if it drifts. |
| [`prompt.md`](prompt.md) | A copy-ready prompt that teaches an assistant the format. |
| [`blocks.md`](blocks.md), [`blocks.json`](blocks.json) | Every block a file can use, with Bedrock ids, categories and shapes. Made by `npm run gen:blocks`. |
| [`examples/stone-watchtower.cubelight.json`](examples/stone-watchtower.cubelight.json) | A build exported from Cubelight. |
| [`examples/harbour-village.cubelight.json`](examples/harbour-village.cubelight.json) | A pack: two written-out builds and one from the library, one of them turned. |
| [`examples/assistant-fishing-cottage.cubelight.json`](examples/assistant-fishing-cottage.cubelight.json) | A build Claude wrote from `prompt.md` alone, unedited. It read on the first try. |
| [`examples/skill-blacksmith.cubelight.json`](examples/skill-blacksmith.cubelight.json), [`examples/skill-farm-pack.cubelight.json`](examples/skill-farm-pack.cubelight.json) | A build and a pack Claude wrote from the skill's `SKILL.md` alone, unedited. Both read on the first try with no notes. |

The reader and writer are in [`src/format/cubelight.ts`](../../src/format/cubelight.ts). `npm run test:format` checks that every library build survives export and import, and that the examples read.
