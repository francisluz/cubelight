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
- Doors are two blocks tall: place the door block at both heights. Add "facing": "x" to a door, pane, gate or sign in a wall that runs along Z (east or west wall), and to stairs that climb along X. Slabs, beds and trapdoors: just use their block id, and say which way they face in "about" or "tip" if it matters.

COORDINATES
- Whole numbers. Y is up. Y 0 is the ground layer (grass, sand, water); the floor of a building goes on Y 1.
- Centre the build on X 0, Z 0. The front faces -Z.
- Later placements replace earlier ones at the same spot, even in later steps. So: walls first, then windows and doors over them.

PALETTE
- Keys are short: letters, digits or _, like "S" or "log". Every key a placement uses must be in the palette. Don't define "air".
- Values are real Java Edition block ids: "minecraft:stone_bricks", "minecraft:spruce_log", "minecraft:glass_pane", "minecraft:oak_stairs".
- Any Minecraft Java Edition block works: Cubelight draws all 1,165, each with its own shape (the list: https://cubelight.app/pages/format#blocks). Pick the block that fits the job: stairs for roofs and steps, slabs, walls, fences, panes, doors, trapdoors, lanterns, flowers. Use current ids, like "minecraft:iron_chain" and "minecraft:short_grass".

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
