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
bun install            # or npm install
cp .env.example .env   # then put your Vertex AI key and project in .env
bun run dev            # http://localhost:3000 (PORT=3141 bun run dev for another port)
```

`bun run dev:mock` answers AI calls with canned text (dev/geminiMock.ts), for working on the UI without a key or credit. Everything but the AI works without a key.

```bash
bun run lint    # type check
bun run build   # static bundle in dist/, then checks it against the Entry Apps contract
```

## Cubelight files and the AI skill

A build or a pack travels as one `.cubelight.json` file: export it from Cubelight, or have an AI assistant write one and paste it into Import. The format is documented in [docs/format](./docs/format/README.md), with a JSON Schema, every usable block ([blocks.md](./docs/format/blocks.md)) and examples.

[`skills/cubelight-builds`](./skills/cubelight-builds/SKILL.md) is the same format as an Agent Skill: `SKILL.md` alone teaches an assistant to plan a build and write a file Cubelight reads. Install it with [skills](https://skills.sh):

```bash
npx skills add francisluz/cubelight --skill cubelight-builds
```

Or copy the `skills/cubelight-builds` folder into your assistant's skills folder (for Claude Code, `~/.claude/skills/`). The skill is generated: edit `scripts/skill/SKILL.template.md`, then run `npm run gen:skill` (`npm run test:format` fails when they drift).

## How it runs on Entry

Cubelight is an [Entry App](https://entry.fyi), planned at **entry.fyi/cubelight/apps/cubelight** (profile `cubelight`, app slug `cubelight`), with its landing page at [entry.fyi/cubelight/pages/home](https://entry.fyi/cubelight/pages/home). It's a static bundle (`dist/`) with `entry-app.json` at its root. There's no server.

- **AI** runs on Vertex AI (`gemini-4-hydrogen`, project `entry-512123`; set `VERTEX_PROJECT` in `.env` to build against your own Google Cloud project), billed to the owner's Google Cloud billing account after use. Calls go through `entry.fetch` with the app secret `GEMINI_API_KEY`, a Vertex AI key bound to the `cubelight-vertex` service account (role Vertex AI User), which Entry sends to `aiplatform.googleapis.com` as the `x-goog-api-key` header. The key never reaches the browser. On localhost the same calls go to a dev-only proxy (`dev/geminiProxy.ts`) that reads `.env`. Every call stays under Entry's 15-second limit: low thinking, an outline call, then small parallel calls (two steps of text, or one step's shapes, per call), and one retry for a slow call.
- **AI cost**: everyone gets 3 free AI builds a day on the owner's key (`AI_DAILY_ALLOWANCE` in `src/lib/allowance.ts`); writing a manual's steps, Describe it and each Change something count once each. It's counted in the browser (and in the `ai_usage` collection when signed in), so it's a courtesy limit: the hard caps are Entry's (20 calls a minute per visitor, 5,000 a day per secret) and the quota set on the key in Google Cloud. A visitor can add their own Gemini API key (from Google AI Studio) under AI settings: it stays in their browser's localStorage, calls then go straight to the Gemini API (`connect` lists `generativelanguage.googleapis.com`) and the daily limit doesn't apply.
- **Data**: anonymous visitors keep everything in their browser. After Sign in with Entry, builds, progress and gathered blocks sync through `visitor` collections (`builds`, `build_parts`, `progress`), newest change wins (`src/state/entrySync.ts`).
- **Schematics** are read in the browser; nothing is uploaded.
- Fonts and samples are in the bundle; `connect` lists only Google's Gemini host, for visitors' own keys.

`bun run check:entry` runs the bundle checks again; when the Entry source is on this machine it also runs Entry's own `checkBundle` and `checkAppManifest`. `npx tsx scripts/entry-emulator.ts` serves `dist/` like an Entry app origin (Entry's SDK, its mock data API and its content policy) on port 4310 for testing sign-in and sync.

## Licence

[MIT](./LICENSE), © 2026 Francis Luz. The licence covers Cubelight's code; Minecraft is a trademark of Mojang and Microsoft, and Cubelight is not affiliated with them. Block ids and names come from [PrismarineJS minecraft-data](https://github.com/PrismarineJS/minecraft-data) (MIT): see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
