/**
 * Writes the block reference from Cubelight's catalogue: docs/format/blocks.json
 * (for tools and assistants) and docs/format/blocks.md (for people). Every
 * Minecraft Java block, with the Bedrock id where it differs, its category and
 * the shape Cubelight draws.
 *
 *   npm run gen:blocks
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { VANILLA_BLOCKS, blockForMinecraftId, type BlockCategory, type BlockShape } from '../../src/data/blocks';
import { MINECRAFT_BLOCK_ROWS, MINECRAFT_VERSIONS } from '../../src/data/minecraftBlocks.gen';

const src = JSON.parse(readFileSync(fileURLToPath(new URL('./minecraft-blocks.json', import.meta.url)), 'utf8')) as {
  blocks: { id: string; name: string; bedrock?: string }[];
};

const CATEGORIES: [BlockCategory, string, string][] = [
  ['Structure', 'Structure', 'Stone, bricks, wood: blocks, stairs, slabs, walls, fences, doors.'],
  ['Pastel Trim', 'Trim & colour', 'Concrete, terracotta, copper, prismarine and purpur.'],
  ['Rainbow Wool', 'Wool', 'Wool, carpets, beds and banners in all 16 colours.'],
  ['Glass', 'Glass', 'Glass and panes, clear and stained.'],
  ['Treasure & Light', 'Light & detail', 'Lights, metal and gem blocks, signs, heads, pots.'],
  ['Garden', 'Garden', 'Ground, plants, leaves, ores, ice and coral.'],
  ['Redstone & Tools', 'Redstone & tools', 'Redstone parts, rails, workstations, storage.'],
  ['Technical', 'Technical', 'Creative-only blocks: portals, command blocks, barriers.'],
];
const LABEL = new Map(CATEGORIES.map(([c, l]) => [c, l]));
const CODES: Record<string, BlockCategory> = {
  S: 'Structure', T: 'Pastel Trim', G: 'Glass', W: 'Rainbow Wool', L: 'Treasure & Light', N: 'Garden', R: 'Redstone & Tools', X: 'Technical',
};
// Categories come from the generated rules for every block, so the reference sorts them the same way
// (Cubelight's hand-made blocks have their own, older groups in the app).
const CATEGORY_OF = new Map(MINECRAFT_BLOCK_ROWS.trim().split('\n').map((l) => { const [id, , c] = l.split('|'); return [id, CODES[c]]; }));
const n = (x: number) => x.toLocaleString('en-US');
const anchor = (label: string) => label.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-');

const SHAPE_WORDS: Record<BlockShape, string> = {
  cube: 'block', slab: 'slab', stairs: 'stairs', pillar: 'wall', fence: 'fence', gate: 'gate', pane: 'pane',
  panel: 'flat', door: 'door', trapdoor: 'trapdoor', carpet: 'thin', lantern: 'lantern', rod: 'rod',
  torch: 'torch', small: 'small', head: 'head', pot: 'pot', plant: 'plant', flower: 'flowers', fish: 'fish',
};

const OLDER_NAMES: Record<string, string> = { chain: 'iron_chain', grass: 'short_grass', grass_path: 'dirt_path' };

interface Row { id: string; name: string; bedrock?: string; category: string; shape: string; color: string }
const rows: Row[] = [];
for (const b of src.blocks) {
  if (/^(air|cave_air|void_air)$/.test(b.id)) continue;
  const key = blockForMinecraftId(b.id);
  const def = key ? VANILLA_BLOCKS[key] : undefined;
  if (!def || def.extra) throw new Error(`Cubelight doesn't draw ${b.id}`);
  rows.push({
    id: `minecraft:${b.id}`,
    name: b.name,
    ...(b.bedrock ? { bedrock: `minecraft:${b.bedrock}` } : {}),
    category: LABEL.get(CATEGORY_OF.get(b.id) ?? def.category)!,
    shape: SHAPE_WORDS[def.shape ?? 'cube'],
    color: def.color.toUpperCase(),
  });
}

const counts = new Map<string, number>();
for (const r of rows) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
const bedrockCount = rows.filter((r) => r.bedrock).length;

// --- blocks.json ---------------------------------------------------------------
const json = {
  about: 'Every Minecraft block a Cubelight file can use, with the look Cubelight draws. Spec: https://cubelight.app/pages/format',
  minecraft: { java: MINECRAFT_VERSIONS.java, bedrock: MINECRAFT_VERSIONS.bedrock },
  count: rows.length,
  categories: CATEGORIES.map(([, label, about]) => ({ name: label, about, count: counts.get(label) ?? 0 })),
  olderNames: Object.fromEntries(Object.entries(OLDER_NAMES).map(([a, b]) => [`minecraft:${a}`, `minecraft:${b}`])),
  blocks: rows,
};
const jsonText = `{\n${Object.entries(json)
  .map(([k, v]) =>
    k === 'blocks' || k === 'categories'
      ? `  ${JSON.stringify(k)}: [\n${(v as object[]).map((r) => `    ${JSON.stringify(r)}`).join(',\n')}\n  ]`
      : `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`
  )
  .join(',\n')}\n}\n`;
writeFileSync(fileURLToPath(new URL('../../docs/format/blocks.json', import.meta.url)), jsonText);

// --- blocks.md -------------------------------------------------------------------
const md: string[] = [
  '# Blocks',
  '',
  `A Cubelight file can use any of these ${n(rows.length)} Minecraft blocks (Java ${MINECRAFT_VERSIONS.java}, Bedrock ${MINECRAFT_VERSIONS.bedrock}). Cubelight draws each one: its colour, its pattern and its shape, so stairs look like stairs and a poppy like a flower. The looks are Cubelight's own, not Minecraft's textures.`,
  '',
  '- **Id:** what goes in a palette, like `"W": "minecraft:oak_planks"`. `minecraft:` is optional.',
  `- **Bedrock:** given only where Bedrock Edition uses another id (${bedrockCount} blocks). Cubelight writes it into its own exports; an assistant can leave it out. A Bedrock id written in place of the Java one is read too.`,
  `- **Older names** still read: ${Object.entries(OLDER_NAMES).map(([a, b]) => `\`${a}\` (now \`${b}\`)`).join(', ')}.`,
  '- **Shape:** how Cubelight draws it. Doors, panes, gates and signs take `"facing": "x"` when their wall runs along Z; stairs take it to climb along X.',
  '- A block that isn\'t on this list (a mod\'s, say) still reads: Cubelight keeps its id and name and draws it like the nearest block here, with a note.',
  '',
  'For tools, the same list is in [`blocks.json`](blocks.json).',
  '',
  '| Category | Blocks | What\'s in it |',
  '|---|---|---|',
  ...CATEGORIES.map(([, label, about]) => `| [${label}](#${anchor(label)}) | ${counts.get(label) ?? 0} | ${about} |`),
  '',
];
for (const [, label] of CATEGORIES) {
  const list = rows.filter((r) => r.category === label).sort((a, b) => a.id.localeCompare(b.id));
  if (!list.length) continue;
  md.push(`## ${label}`, '', '| Id | Name | Bedrock | Shape |', '|---|---|---|---|');
  for (const r of list) md.push(`| \`${r.id.replace('minecraft:', '')}\` | ${r.name} | ${r.bedrock ? `\`${r.bedrock.replace('minecraft:', '')}\`` : ''} | ${r.shape} |`);
  md.push('');
}
writeFileSync(fileURLToPath(new URL('../../docs/format/blocks.md', import.meta.url)), md.join('\n'));
console.log(`${rows.length} blocks, ${bedrockCount} with a Bedrock id → docs/format/blocks.json, docs/format/blocks.md`, Object.fromEntries(counts));
