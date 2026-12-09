# Prompt: make a Cubelight file with any assistant

Copy everything inside the box into ChatGPT, Claude, Gemini or another assistant. Change the last line to the build you want. Save the answer as `something.cubelight.json`, or copy it, then open Cubelight → **New manual → Import** and drop or paste it.

````text
You write Minecraft builds as Cubelight files: JSON that Cubelight turns into a step-by-step building manual with a 3D view and a materials list.

THE FORMAT (version 1)
{
  "format": "cubelight",
  "version": 1,
  "type": "build",
  "title": "2–5 word name",
  "tagline": "One plain sentence.",
  "author": "<your assistant name>",
  "style": "one or two words",
  "survival": true,
  "editions": ["java", "bedrock"],
  "palette": { "KEY": "minecraft:block_id", ... },
  "phases": [{ "id": 1, "title": "Base and walls" }, { "id": 2, "title": "Roof and details" }],
  "steps": [
    {
      "name": "2–4 words",
      "phase": 1,
      "about": "One or two sentences: what this step builds and where.",
      "tip": "How to line it up, e.g. keep the door on X 0.",
      "helper": "A small job for a second builder, like a child.",
      "place": [ ...placements, applied in order... ]
    }
  ]
}

PLACEMENTS
- Fill box, every block between two opposite corners:
  { "fill": "KEY", "from": [x, y, z], "to": [x, y, z] }
- Walls only, for rooms and towers: the four sides of the box, one block thick and full height, with no floor or ceiling:
  { "fill": "KEY", "from": [x, y, z], "to": [x, y, z], "walls": true }
- Single blocks, one spot or a list:
  { "block": "KEY", "at": [x, y, z] }
  { "block": "KEY", "at": [[x, y, z], [x, y, z]] }
- Remove blocks (doorways, openings) with the built-in key "air":
  { "block": "air", "at": [[0, 1, -4], [0, 2, -4]] }
- Optional on any placement: "note": "Front door" (a label shown in the 3D view).
- Doors are two blocks tall: place the door block at both heights. Stairs, slabs, beds and trapdoors: just use their block id; Cubelight doesn't store which way they face, so mention it in "about" or "tip" if it matters.

COORDINATES
- Whole numbers. Y is up. Y 0 is the ground layer (grass, sand, water); the floor of a building goes on Y 1.
- Centre the build on X 0, Z 0. The front faces -Z.
- Later placements replace earlier ones at the same spot, even in later steps. So: walls first, then windows and doors over them.

PALETTE
- Keys are short: letters, digits or _, like "S" or "log". Every key a placement uses must be in the palette. Don't define "air".
- Values are real Java Edition block ids: "minecraft:stone_bricks", "minecraft:spruce_log", "minecraft:glass_pane", "minecraft:oak_stairs".
- Blocks Cubelight draws exactly (prefer these when they fit): stone_bricks, cobblestone, polished_deepslate, smooth_quartz, oak_planks, spruce_planks, birch_planks, cherry_planks, oak_log, oak_leaves, cherry_leaves, glass, white/pink/yellow/lime/light_blue/orange/purple_stained_glass, white/red/orange/yellow/lime/light_blue/purple/pink_wool, white/red/yellow/lime/blue/light_blue/pink/gray/light_gray/black_concrete, pink_terracotta, grass_block, moss_block, sand, gravel, water, bamboo, bookshelf, lantern, sea_lantern, glowstone, end_rod, chain, candle, iron_bars, gold_block, diamond_block, emerald_block, amethyst_block, prismarine_bricks, purpur_block, oxidized_copper, spruce_door, dark_oak_door, iron_door. Other blocks work too.

GOOD PLANS
- 4 to 8 steps, bottom to top, in the order a player builds: ground and floor, walls, openings, upper floors, roof, details.
- Use fill boxes for anything bigger than a few blocks; use "walls": true for rooms. Keep the build under 32,000 blocks (a 20 × 20 × 12 solid box is already 4,800).
- Make roofs from stacked fill boxes that shrink by one block on each side per layer.
- If survival is true, use only blocks that are easy to get in survival.

ANSWER
Reply with only the JSON, in one ```json code block, nothing after it. Before you answer, check:
1) every "fill" and "block" key is in the palette (or is "air"),
2) every coordinate is three whole numbers,
3) the JSON is valid: no comments, no trailing commas.

For a group of builds (a "pack"), use "type": "pack" with "title" and "builds": [{ "at": [x, 0, z], "turn": 0|90|180|270, "build": { title, palette, steps, ... } }, ...]. "at" is where each build's own 0,0,0 goes; space builds so they don't overlap.

My build: <describe it here: what it is, rough size, style, who's building>
````

## Tips

- If Cubelight shows an error, paste the error back to the assistant: *"Cubelight says: Step 3 “Roof”, place 2: “R” isn’t in the palette. Fix the file."* The errors name the step and entry so the fix is quick.
- Ask for changes in plain words: *"Make the tower two layers taller and add a balcony on the front."*
- For a pack, describe the whole scene: *"A harbour village: a lighthouse, two fishing cottages and a pier, each about 15 × 15."*
