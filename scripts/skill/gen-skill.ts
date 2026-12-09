/**
 * Builds the Cubelight Agent Skill: skills/cubelight-builds/SKILL.md (everything an
 * assistant needs, block list included) and its references/ folder. SKILL.md comes from
 * scripts/skill/SKILL.template.md, the format's limits, the block catalogue and the two examples
 * here, which must read with no errors and no notes.
 *
 *   npm run gen:skill          (also run by npm run gen:blocks)
 *
 * scripts/test-format.ts fails when the files on disk differ from what this makes.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILTIN_PROJECTS } from '../../src/data/projects';
import { MINECRAFT_BLOCK_ROWS, MINECRAFT_VERSIONS } from '../../src/data/minecraftBlocks.gen';
import {
  FILE_BLOCK_CAP,
  MAX_PALETTE,
  MAX_PLACE,
  MAX_STEPS,
  PACK_BLOCK_CAP,
  PACK_BUILD_CAP,
  readCubelightText,
} from '../../src/format/cubelight';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
/** At skills/<name>/ so skills.sh finds it: npx skills add <owner>/<repo> --skill cubelight-builds */
export const SKILL_DIR = join(root, 'skills/cubelight-builds');

const DYES = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
const CATEGORIES: [string, string][] = [
  ['S', 'Structure'],
  ['T', 'Trim and colour'],
  ['W', 'Wool'],
  ['G', 'Glass'],
  ['L', 'Light and detail'],
  ['N', 'Garden and nature'],
  ['R', 'Redstone and tools'],
  ['X', 'Technical (creative only)'],
];

const n = (x: number) => x.toLocaleString('en-US');

function wrap(words: string[], width = 100): string[] {
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line}, ${w}` : w;
    if (next.length > width && line) {
      lines.push(`${line},`);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The library build files read with; also checks the examples. */
const library = new Map(BUILTIN_PROJECTS.map((p) => [p.id, p]));

function example(file: string): { text: string; blocks: number } {
  const text = readFileSync(join(here, file), 'utf8').trim();
  const read = readCubelightText(text, { library });
  if (!read.ok) throw new Error(`${file} doesn't read: ${read.errors.join(' | ')}`);
  if (read.warnings.length) throw new Error(`${file} reads with notes: ${read.warnings.join(' | ')}`);
  return { text, blocks: read.kind === 'build' ? read.build.voxels.length : 0 };
}

function blockSections() {
  const rows = MINECRAFT_BLOCK_ROWS.trim()
    .split('\n')
    .map((l) => {
      const [id, , cat] = l.split('|');
      return { id, cat };
    });
  const ids = new Set(rows.map((r) => r.id));
  // Dyed families that exist in all 16 colours are written once.
  const kinds = new Set<string>();
  for (const r of rows) {
    const m = r.id.match(new RegExp(`^(${DYES.join('|')})_(.+)$`));
    if (m) kinds.add(m[2]);
  }
  const dyedKinds = [...kinds].filter((k) => DYES.every((d) => ids.has(`${d}_${k}`))).sort();
  const dyed = new Set(dyedKinds.flatMap((k) => DYES.map((d) => `${d}_${k}`)));
  const dyedText = [
    `**Dyed blocks.** These come in all 16 colours, written \`<colour>_<kind>\`, like \`light_blue_stained_glass_pane\` or \`red_wool\`:`,
    '',
    `- Colours: ${DYES.join(', ')}.`,
    `- Kinds: ${dyedKinds.join(', ')}.`,
    '',
    'Plain versions without a colour also exist where listed below (for example `glass`, `glass_pane`, `terracotta`, `candle`, `shulker_box`).',
  ].join('\n');

  const lists: string[] = [];
  for (const [code, label] of CATEGORIES) {
    const list = rows.filter((r) => r.cat === code && !dyed.has(r.id)).map((r) => r.id).sort();
    if (!list.length) continue;
    lists.push(`**${label}** (${list.length}):`, '', '```text', ...wrap(list), '```', '');
  }
  return { dyedText, listText: lists.join('\n').trim(), count: rows.length };
}

function libraryTable(): string {
  const rows = BUILTIN_PROJECTS.map((p) => {
    const v = p.buildVoxels();
    const range = (k: 'x' | 'y' | 'z') => [Math.min(...v.map((b) => b[k])), Math.max(...v.map((b) => b[k]))];
    const [x0, x1] = range('x');
    const [z0, z1] = range('z');
    const [, y1] = range('y');
    return `| \`${p.id}\` | ${p.title} | X ${x0} to ${x1}, Z ${z0} to ${z1} | ${y1 + 1} | ${n(v.length)} |`;
  });
  return ['| Id | Name | Footprint | Height | Blocks |', '|---|---|---|---|---|', ...rows].join('\n');
}

/** Every file of the skill folder: path inside it → contents. */
export function skillFiles(): Map<string, string> {
  const build = example('example-build.json');
  const pack = example('example-pack.json');
  const blocks = blockSections();
  const values: Record<string, string> = {
    BUILD_CAP: n(FILE_BLOCK_CAP),
    PACK_CAP: n(PACK_BLOCK_CAP),
    PACK_BUILD_CAP: String(PACK_BUILD_CAP),
    MAX_STEPS: String(MAX_STEPS),
    MAX_PLACE: n(MAX_PLACE),
    MAX_PALETTE: String(MAX_PALETTE),
    LIBRARY_TABLE: libraryTable(),
    BUILD_EXAMPLE: build.text,
    BUILD_EXAMPLE_BLOCKS: String(build.blocks),
    PACK_EXAMPLE: pack.text,
    BLOCK_COUNT: n(blocks.count),
    JAVA_VERSION: MINECRAFT_VERSIONS.java,
    DYED: blocks.dyedText,
    BLOCK_LIST: blocks.listText,
  };
  const template = readFileSync(join(here, 'SKILL.template.md'), 'utf8');
  const skill = template.replace(/\{\{([A-Z_]+)\}\}/g, (_, k: string) => {
    if (!(k in values)) throw new Error(`SKILL.template.md: unknown {{${k}}}`);
    return values[k];
  });

  const files = new Map<string, string>([['SKILL.md', skill]]);
  files.set('references/cubelight-v1.schema.json', readFileSync(join(root, 'docs/format/cubelight-v1.schema.json'), 'utf8'));
  files.set('references/blocks.json', readFileSync(join(root, 'docs/format/blocks.json'), 'utf8'));
  const exDir = join(root, 'docs/format/examples');
  for (const f of readdirSync(exDir).filter((f) => f.endsWith('.cubelight.json')).sort()) {
    files.set(`references/examples/${f}`, readFileSync(join(exDir, f), 'utf8'));
  }
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = skillFiles();
  for (const [path, text] of files) {
    const out = join(SKILL_DIR, path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, text);
  }
  const skill = files.get('SKILL.md')!;
  console.log(`${files.size} files → ${SKILL_DIR} (SKILL.md ${n(skill.length)} characters)`);
}
