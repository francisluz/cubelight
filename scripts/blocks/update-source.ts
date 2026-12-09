/**
 * Refreshes scripts/blocks/minecraft-blocks.json from PrismarineJS minecraft-data (MIT):
 * every Java block id with its English name, and its Bedrock id (from the Java → Bedrock
 * state map, for the block's default state). Run by hand when a new Minecraft version
 * lands: `npx tsx scripts/blocks/update-source.ts`, then `npm run gen:blocks`.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RAW = 'https://raw.githubusercontent.com/PrismarineJS/minecraft-data/master/data';

interface JavaState { name: string; type: 'int' | 'enum' | 'bool'; num_values: number; values?: string[] }
interface JavaBlock {
  name: string;
  displayName: string;
  defaultState: number;
  minStateId: number;
  states: JavaState[];
  boundingBox: 'block' | 'empty';
  transparent: boolean;
  emitLight: number;
}

async function json<T>(path: string): Promise<T> {
  const res = await fetch(`${RAW}/${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

/** The property string of a block's default state, as the state map writes it. */
function defaultProps(b: JavaBlock): string {
  let index = b.defaultState - b.minStateId;
  const parts: string[] = [];
  for (let i = b.states.length - 1; i >= 0; i--) {
    const s = b.states[i];
    const values = s.type === 'bool' ? ['true', 'false'] : s.values ?? [];
    parts.unshift(`${s.name}=${values[index % s.num_values]}`);
    index = Math.floor(index / s.num_values);
  }
  return parts.join(',');
}

const paths = await json<{ pc: Record<string, Record<string, string>>; bedrock: Record<string, Record<string, string>> }>('dataPaths.json');
const javaVersion = Object.keys(paths.pc).at(-1)!;
const bedrockVersion = Object.keys(paths.bedrock).at(-1)!;
const java = await json<JavaBlock[]>(`${paths.pc[javaVersion].blocks}/blocks.json`);
const bedrockNames = new Set((await json<{ name: string }[]>(`${paths.bedrock[bedrockVersion].blocks}/blocks.json`)).map((b) => b.name));
const j2b = await json<Record<string, string>>(`${paths.bedrock[bedrockVersion].blocksJ2B}/blocksJ2B.json`);

const blocks = java.map((b) => {
  const state = `minecraft:${b.name}[${defaultProps(b)}]`;
  const mapped = j2b[state]?.replace(/^minecraft:/, '').replace(/\[.*$/, '');
  const bedrock = mapped && mapped !== b.name && bedrockNames.has(mapped) ? mapped : undefined;
  if (!j2b[state]) console.warn(`No Bedrock mapping for ${state}`);
  return {
    id: b.name,
    name: b.displayName,
    ...(bedrock ? { bedrock } : {}),
    ...(b.boundingBox === 'empty' ? { empty: true } : {}),
    ...(b.transparent ? { see: true } : {}),
    ...(b.emitLight ? { light: b.emitLight } : {}),
  };
});

const out = fileURLToPath(new URL('./minecraft-blocks.json', import.meta.url));
writeFileSync(
  out,
  `{\n  "source": "PrismarineJS/minecraft-data (MIT)",\n  "java": "${javaVersion}",\n  "bedrock": "${bedrockVersion}",\n  "blocks": [\n${blocks.map((b) => `    ${JSON.stringify(b)}`).join(',\n')}\n  ]\n}\n`
);
console.log(`${blocks.length} blocks (Java ${javaVersion}, Bedrock ${bedrockVersion}) → ${out}`);
