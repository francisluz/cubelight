# Third-party notices

Cubelight's own code is under the [MIT licence](./LICENSE). This file lists third-party material that is checked in to the repo or derived from it.

## PrismarineJS minecraft-data

The block list comes from [PrismarineJS/minecraft-data](https://github.com/PrismarineJS/minecraft-data): Java block ids and English names, Bedrock ids, and the Java → Bedrock state map. Its README states the MIT licence; the repo has no separate LICENSE file, so the standard MIT text is reproduced below.

These files are copied or generated from that data:

- `scripts/blocks/minecraft-blocks.json`: the extract, written by `scripts/blocks/update-source.ts`
- `src/data/minecraftBlocks.gen.ts`: block rows, written by `scripts/blocks/gen-blocks.ts`
- `docs/format/blocks.json` and `docs/format/blocks.md`: the block reference, written by `scripts/blocks/gen-reference.ts`
- `skills/cubelight-builds/SKILL.md` (its block list) and `skills/cubelight-builds/references/blocks.json`: the Agent Skill, written by `scripts/skill/gen-skill.ts`

```text
MIT License

Copyright (c) PrismarineJS contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fonts

The built bundle includes three fonts, installed from npm through Fontsource and licensed under the [SIL Open Font License 1.1](https://openfontlicense.org): Bricolage Grotesque, Plus Jakarta Sans and JetBrains Mono. Each package in `node_modules/@fontsource-variable/` carries its own licence file.

## Minecraft

Minecraft is a trademark of Mojang and Microsoft. Block ids and names are used to describe builds. Cubelight is not affiliated with Mojang or Microsoft and contains no Minecraft textures or game files.
