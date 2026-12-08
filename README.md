# Cubelight

**Any Minecraft build, one step at a time.**

Cubelight turns a Minecraft build into an instruction-manual style guide you can follow together: a few clear phases, plain written steps, a 3D view with the next blocks lit amber, and a block list to gather. It works for Java and Bedrock, with no mods, and it's free.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.

## What it does

- **Build**: a 3D stage that lights the current step amber and placed steps green. Ghost the rest, show one layer, or see the finished build. Phases and steps on the left, the step's blocks and checklist on the right.
- **Phone layout**: a step card with "Done · next step", made for a second screen next to the game.
- **Focus mode** (`F`): the stage full screen, for a laptop or tablet beside the console.
- **Materials**: exact block, stack and shulker counts for this step, the steps left or the whole build, ticked off as you gather.
- **Layer grid**: one Y layer at a time, square by square, tapped as you place.
- **Import a schematic**: `.litematic`, `.schem`, `.nbt` or `.schematic`, read in the browser, split into steps, then optionally written up by AI.
- **Editor**: paint your own build layer by layer under My manuals.

## Built-in builds

| Build | Difficulty | Size | Steps |
| --- | --- | --- | --- |
| Rainbow & Candy Cathedral | Masterpiece | 37 × 55 × 54 | 12 |
| Cherry Blossom Treehouse | Starter | 19 × 19 × 17 | 6 |
| Coral Bay Lighthouse & Cottage | Intermediate | 23 × 25 × 29 | 8 |
| Concrete Deck & Japanese Garden | Intermediate | 27 × 27 × 11 | 8 |
| Giant Brick Toy Shop | Intermediate | 25 × 25 × 16 | 8 |
| Celestial Sky Observatory & Orrery | Masterpiece | 35 × 35 × 46 | 12 |
| Modern Resort City | Masterpiece | 79 × 70 × 56 | 16 |

## Run it locally

```bash
bun install        # or npm install
cp .env.example .env   # then put your Gemini key in .env
bun run dev        # http://localhost:3000
```

The AI features need `GEMINI_API_KEY` in `.env`. Everything else works without it.

```bash
bun run lint    # type check
bun run build   # static bundle in dist/
```

## Licence

To be decided.
