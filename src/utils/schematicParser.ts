import { VANILLA_BLOCKS, blockForMinecraftId } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { PhaseDef, ProjectDifficulty, SerializedCustomProject } from '../types/project';

// ============================================================================
// MINIMAL ZERO-DEPENDENCY MINECRAFT NBT BINARY PARSER (GZIP + BIG-ENDIAN NBT)
// Supports .litematic (Litematica), .schem (Sponge v2/v3), .nbt (Vanilla Structure),
// and .schematic (Classic MCEdit)
// ============================================================================

type NbtValue =
  | number
  | bigint
  | string
  | Int8Array
  | Int32Array
  | BigInt64Array
  | NbtValue[]
  | { [key: string]: NbtValue };

type NbtCompound = { [key: string]: NbtValue };

class BinaryReader {
  private view: DataView;
  private bytes: Uint8Array;
  private offset = 0;
  private decoder = new TextDecoder('utf-8');

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }

  readByte(): number {
    const v = this.view.getInt8(this.offset);
    this.offset += 1;
    return v;
  }

  readUByte(): number {
    const v = this.view.getUint8(this.offset);
    this.offset += 1;
    return v;
  }

  readShort(): number {
    const v = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return v;
  }

  readUShort(): number {
    const v = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return v;
  }

  readInt(): number {
    const v = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return v;
  }

  readLong(): bigint {
    const v = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return v;
  }

  readFloat(): number {
    const v = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return v;
  }

  readDouble(): number {
    const v = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return v;
  }

  readString(): string {
    const len = this.readUShort();
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    return this.decoder.decode(slice);
  }

  readByteArray(): Int8Array {
    const len = this.readInt();
    const out = new Int8Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = this.view.getInt8(this.offset + i);
    }
    this.offset += len;
    return out;
  }

  readIntArray(): Int32Array {
    const len = this.readInt();
    const out = new Int32Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = this.view.getInt32(this.offset + i * 4, false);
    }
    this.offset += len * 4;
    return out;
  }

  readLongArray(): BigInt64Array {
    const len = this.readInt();
    const out = new BigInt64Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = this.view.getBigInt64(this.offset + i * 8, false);
    }
    this.offset += len * 8;
    return out;
  }

  readTagPayload(tagType: number): NbtValue {
    switch (tagType) {
      case 1:
        return this.readByte();
      case 2:
        return this.readShort();
      case 3:
        return this.readInt();
      case 4:
        return this.readLong();
      case 5:
        return this.readFloat();
      case 6:
        return this.readDouble();
      case 7:
        return this.readByteArray();
      case 8:
        return this.readString();
      case 9: {
        const itemType = this.readUByte();
        const len = this.readInt();
        const arr: NbtValue[] = [];
        for (let i = 0; i < len; i++) {
          arr.push(this.readTagPayload(itemType));
        }
        return arr;
      }
      case 10: {
        const obj: NbtCompound = {};
        while (this.offset < this.bytes.length) {
          const childType = this.readUByte();
          if (childType === 0) break;
          const name = this.readString();
          obj[name] = this.readTagPayload(childType);
        }
        return obj;
      }
      case 11:
        return this.readIntArray();
      case 12:
        return this.readLongArray();
      default:
        throw new Error(`Unsupported NBT tag type: ${tagType}`);
    }
  }
}

async function gunzipIfNeeded(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(buffer);
  const isGzip = bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (!isGzip) return buffer;

  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This browser does not support native GZIP DecompressionStream.');
  }

  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  const decompressed = await new Response(stream).arrayBuffer();
  return decompressed;
}

function parseNbtRoot(buffer: ArrayBuffer): { name: string; value: NbtCompound } {
  const reader = new BinaryReader(buffer);
  const rootType = reader.readUByte();
  if (rootType !== 10) {
    throw new Error('Invalid NBT file: root tag is not a Compound (expected type 10).');
  }
  const name = reader.readString();
  const value = reader.readTagPayload(10) as NbtCompound;
  return { name, value };
}

// ============================================================================
// MINECRAFT BLOCK ID -> CUBELIGHT VANILLA TEXTURE MAPPER
// ============================================================================

const IGNORED_BLOCKS = new Set([
  'air',
  'cave_air',
  'void_air',
  'structure_void',
  'barrier',
  'light',
]);

function stripMinecraftId(raw: string): string {
  return raw.replace(/^minecraft:/, '').replace(/\[.*\]$/, '').trim().toLowerCase();
}

export function formatMinecraftBlockLabel(raw: string): string {
  const clean = stripMinecraftId(raw);
  return clean
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function mapMinecraftIdToBlockId(rawMcId: string): string | null {
  const id = stripMinecraftId(rawMcId);
  if (!id || IGNORED_BLOCKS.has(id)) return null;

  // Any Minecraft block Cubelight knows
  const known = blockForMinecraftId(id);
  if (known) return known;
  if (VANILLA_BLOCKS[id]) return id;

  // Doors
  if (id.includes('door') && !id.includes('trapdoor')) {
    if (id.includes('iron') || id.includes('copper') || id.includes('birch') || id.includes('bamboo')) {
      return 'glass_door';
    }
    if (id.includes('spruce') || id.includes('oak') && !id.includes('dark_oak')) {
      return 'spruce_door';
    }
    return 'dark_oak_door';
  }

  // Lighting & glow blocks
  if (id.includes('lantern') && !id.includes('sea_lantern')) return 'lantern';
  if (id.includes('sea_lantern')) return 'sea_lantern';
  if (id.includes('glowstone') || id.includes('shroomlight') || id.includes('ochre_froglight') || id.includes('pearlescent_froglight') || id.includes('redstone_lamp') || id.includes('campfire') || id.includes('torch') || id.includes('lava') || id.includes('magma')) {
    return 'glowstone';
  }
  if (id.includes('end_rod') || id.includes('lightning_rod')) return 'end_rod';
  if (id.includes('candle')) return 'candle';
  if (id.includes('chain')) return 'chain';
  if (id.includes('iron_bars')) return 'iron_bars';

  // Glass & Panes
  if (id.includes('glass')) {
    if (id.includes('yellow')) return 'yellow_glass';
    if (id.includes('pink') || id.includes('magenta')) return 'pink_glass';
    if (id.includes('light_blue') || id.includes('cyan') || id.includes('blue')) return 'light_blue_glass';
    if (id.includes('lime') || id.includes('green')) return 'lime_glass';
    if (id.includes('orange') || id.includes('red')) return 'orange_glass';
    if (id.includes('purple')) return 'purple_glass';
    if (id.includes('white') || id.includes('light_gray')) return 'white_glass';
    return 'clear_glass';
  }

  // Water & nature
  if (id === 'water' || id.includes('bubble_column')) return 'water_block';
  if (id.includes('cherry_leaves') || id.includes('azalea_leaves_flowering')) return 'cherry_leaves';
  if (id.includes('leaves') || id.includes('vine') || id.includes('hedge')) return 'oak_leaves';
  if (id.includes('moss')) return 'moss_block';
  if (id.includes('grass') || id.includes('podzol') || id.includes('dirt') || id.includes('farmland')) return 'grass_block';
  if (id.includes('bamboo')) return 'bamboo_block';
  if (id.includes('flower') || id.includes('tulip') || id.includes('poppy') || id.includes('dandelion') || id.includes('orchid') || id.includes('rose') || id.includes('petals') || id.includes('peony') || id.includes('lilac') || id.includes('sapling') || id.includes('fern')) {
    return 'flower_patch';
  }

  // Wood & Timber (planks, stairs, slabs, fences, trapdoors, logs)
  if (id.includes('bookshelf') || id.includes('lectern') || id.includes('chiseled_bookshelf')) return 'bookshelf';
  if (id.includes('log') || id.includes('wood') || id.includes('stem') || id.includes('hyphae')) return 'oak_log';
  if (id.includes('cherry')) return 'cherry_planks';
  if (id.includes('spruce') || id.includes('dark_oak') || id.includes('mangrove') || id.includes('barrel') || id.includes('chest') || id.includes('crafting_table') || id.includes('composter') || id.includes('fence')) {
    return 'spruce_planks';
  }
  if (id.includes('birch') || id.includes('bamboo_plank') || id.includes('scaffolding')) return 'birch_planks';
  if (id.includes('oak') || id.includes('jungle') || id.includes('acacia') || id.includes('plank') || id.includes('sign') || id.includes('ladder') || id.includes('trapdoor')) {
    return 'oak_planks';
  }

  // Gems, Metals, Copper
  if (id.includes('amethyst')) return 'amethyst_block';
  if (id.includes('gold') || id.includes('bell') || id.includes('raw_gold')) return 'gold_block';
  if (id.includes('diamond')) return 'diamond_block';
  if (id.includes('emerald')) return 'emerald_block';
  if (id.includes('copper') || id.includes('warped')) return 'oxidized_copper';
  if (id.includes('prismarine')) return 'prismarine_bricks';
  if (id.includes('purpur')) return 'purpur_block';

  // Concrete, Wool, Terracotta
  if (id.includes('red_')) return id.includes('wool') || id.includes('carpet') || id.includes('bed') ? 'red_wool' : 'red_concrete';
  if (id.includes('orange_')) return 'orange_wool';
  if (id.includes('yellow_')) return id.includes('concrete') ? 'yellow_concrete' : 'yellow_wool';
  if (id.includes('lime_') || id.includes('green_')) return id.includes('concrete') ? 'lime_concrete' : 'lime_wool';
  if (id.includes('light_blue_') || id.includes('cyan_')) return id.includes('wool') ? 'light_blue_wool' : 'light_blue_concrete';
  if (id.includes('blue_')) return 'blue_concrete';
  if (id.includes('purple_') || id.includes('magenta_')) return 'purple_wool';
  if (id.includes('pink_')) return id.includes('terracotta') ? 'pink_terracotta' : id.includes('wool') ? 'pink_wool' : 'pink_concrete';
  if (id.includes('black_') || id.includes('obsidian') || id.includes('coal_block')) return 'black_concrete';
  if (id.includes('light_gray_')) return 'light_gray_concrete';
  if (id.includes('gray_')) return 'gray_concrete';
  if (id.includes('white_wool') || id.includes('white_carpet') || id.includes('white_bed')) return 'white_wool';
  if (id.includes('white_')) return 'white_concrete';
  if (id.includes('terracotta') || id.includes('brick') && !id.includes('stone_brick') && !id.includes('deepslate')) return 'pink_terracotta';

  // Stone, Deepslate, Forge/Utility blocks
  if (id.includes('deepslate') || id.includes('blackstone') || id.includes('basalt') || id.includes('anvil') || id.includes('cauldron') || id.includes('smithing') || id.includes('blast_furnace') || id.includes('nether_brick')) {
    return 'polished_deepslate';
  }
  if (id.includes('cobble') || id.includes('furnace') || id.includes('smoker') || id.includes('dispenser') || id.includes('dropper') || id.includes('grindstone')) {
    return 'cobblestone';
  }
  if (id.includes('gravel')) return 'gravel';
  if (id.includes('sand') || id.includes('hay_block') || id.includes('ochre')) return 'sand_block';
  if (id.includes('quartz') || id.includes('calcite') || id.includes('snow') || id.includes('bone_block') || id.includes('iron_block')) {
    return 'smooth_quartz';
  }
  if (id.includes('diorite')) return 'diorite_wall';
  if (id.includes('stone') || id.includes('andesite') || id.includes('granite') || id.includes('tuff')) {
    return 'stone_bricks';
  }

  return 'stone_bricks';
}

// Legacy MCEdit numeric block ID mapping (classic .schematic files)
const LEGACY_BLOCK_IDS: Record<number, string> = {
  1: 'minecraft:stone',
  2: 'minecraft:grass_block',
  3: 'minecraft:dirt',
  4: 'minecraft:cobblestone',
  5: 'minecraft:oak_planks',
  8: 'minecraft:water',
  9: 'minecraft:water',
  10: 'minecraft:lava',
  11: 'minecraft:lava',
  12: 'minecraft:sand',
  13: 'minecraft:gravel',
  17: 'minecraft:oak_log',
  18: 'minecraft:oak_leaves',
  20: 'minecraft:glass',
  24: 'minecraft:sandstone',
  35: 'minecraft:white_wool',
  41: 'minecraft:gold_block',
  42: 'minecraft:iron_block',
  43: 'minecraft:stone_bricks',
  44: 'minecraft:stone_bricks',
  45: 'minecraft:bricks',
  47: 'minecraft:bookshelf',
  48: 'minecraft:cobblestone',
  49: 'minecraft:obsidian',
  50: 'minecraft:torch',
  53: 'minecraft:oak_stairs',
  54: 'minecraft:chest',
  57: 'minecraft:diamond_block',
  58: 'minecraft:crafting_table',
  61: 'minecraft:furnace',
  62: 'minecraft:furnace',
  64: 'minecraft:oak_door',
  67: 'minecraft:cobblestone_stairs',
  71: 'minecraft:iron_door',
  85: 'minecraft:oak_fence',
  89: 'minecraft:glowstone',
  95: 'minecraft:white_stained_glass',
  98: 'minecraft:stone_bricks',
  101: 'minecraft:iron_bars',
  102: 'minecraft:glass_pane',
  109: 'minecraft:stone_brick_stairs',
  112: 'minecraft:nether_bricks',
  126: 'minecraft:oak_slab',
  133: 'minecraft:emerald_block',
  134: 'minecraft:spruce_stairs',
  135: 'minecraft:birch_stairs',
  145: 'minecraft:anvil',
  155: 'minecraft:smooth_quartz',
  159: 'minecraft:pink_terracotta',
  162: 'minecraft:spruce_log',
  168: 'minecraft:prismarine_bricks',
  169: 'minecraft:sea_lantern',
  170: 'minecraft:hay_block',
  172: 'minecraft:terracotta',
  201: 'minecraft:purpur_block',
  251: 'minecraft:white_concrete',
};

// ============================================================================
// SCHEMATIC FORMAT DECODERS (.litematic, .schem, .nbt, .schematic)
// ============================================================================

export type SchematicFormat = 'litematic' | 'sponge-v2' | 'sponge-v3' | 'vanilla-nbt' | 'mcedit';

export interface RawParsedBlock {
  x: number;
  y: number;
  z: number;
  mcId: string;
  blockId: string;
  label: string;
}

export interface ParsedSchematic {
  fileName: string;
  format: SchematicFormat;
  formatLabel: string;
  name: string;
  author?: string;
  description?: string;
  dimensions: { width: number; height: number; length: number };
  totalBlocksOriginal: number;
  wasCapped: boolean;
  blocks: RawParsedBlock[];
  paletteSummary: { name: string; mcId: string; blockId: string; count: number }[];
}

const MAX_IMPORT_VOXELS = 32000;

function readVarIntStream(bytes: Int8Array, expectedCount: number): number[] {
  const out: number[] = [];
  let i = 0;
  const len = bytes.length;
  while (i < len && out.length < expectedCount) {
    let value = 0;
    let shift = 0;
    while (i < len) {
      const b = bytes[i++] & 0xff;
      value |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
      if (shift > 35) throw new Error('Corrupt VarInt stream in Sponge schematic BlockData.');
    }
    out.push(value);
  }
  return out;
}

function decodeLitematic(root: NbtCompound): {
  format: SchematicFormat;
  formatLabel: string;
  name: string;
  author?: string;
  description?: string;
  rawBlocks: { x: number; y: number; z: number; mcId: string }[];
} {
  const meta = (root.Metadata ?? {}) as NbtCompound;
  const regions = (root.Regions ?? {}) as NbtCompound;
  const rawBlocks: { x: number; y: number; z: number; mcId: string }[] = [];

  for (const regionVal of Object.values(regions)) {
    const region = regionVal as NbtCompound;
    const pos = (region.Position ?? {}) as NbtCompound;
    const size = (region.Size ?? {}) as NbtCompound;
    const palette = (region.BlockStatePalette ?? []) as NbtCompound[];
    const states = region.BlockStates as BigInt64Array | undefined;

    if (!palette.length || !states) continue;

    const sx = Number(size.x ?? 0);
    const sy = Number(size.y ?? 0);
    const sz = Number(size.z ?? 0);
    const absX = Math.abs(sx);
    const absY = Math.abs(sy);
    const absZ = Math.abs(sz);
    if (absX === 0 || absY === 0 || absZ === 0) continue;

    const originX = Number(pos.x ?? 0) + (sx < 0 ? sx + 1 : 0);
    const originY = Number(pos.y ?? 0) + (sy < 0 ? sy + 1 : 0);
    const originZ = Number(pos.z ?? 0) + (sz < 0 ? sz + 1 : 0);

    const bits = Math.max(2, Math.ceil(Math.log2(palette.length)));
    const mask = (1n << BigInt(bits)) - 1n;
    const paletteNames = palette.map((entry) => String(entry.Name ?? 'minecraft:air'));

    const totalVolume = absX * absY * absZ;
    for (let idx = 0; idx < totalVolume; idx++) {
      const startBit = idx * bits;
      const startLong = Math.floor(startBit / 64);
      const bitOffset = startBit % 64;
      if (startLong >= states.length) break;

      const lowWord = BigInt.asUintN(64, states[startLong]);
      let paletteIdx: number;
      if (bitOffset + bits <= 64) {
        paletteIdx = Number((lowWord >> BigInt(bitOffset)) & mask);
      } else {
        const highWord = startLong + 1 < states.length ? BigInt.asUintN(64, states[startLong + 1]) : 0n;
        const lowBitsCount = 64 - bitOffset;
        const combined = (lowWord >> BigInt(bitOffset)) | (highWord << BigInt(lowBitsCount));
        paletteIdx = Number(combined & mask);
      }

      const mcId = paletteNames[paletteIdx];
      if (!mcId || IGNORED_BLOCKS.has(stripMinecraftId(mcId))) continue;

      const x = idx % absX;
      const z = Math.floor(idx / absX) % absZ;
      const y = Math.floor(idx / (absX * absZ));

      rawBlocks.push({
        x: originX + x,
        y: originY + y,
        z: originZ + z,
        mcId,
      });
    }
  }

  return {
    format: 'litematic',
    formatLabel: 'Litematica (.litematic)',
    name: typeof meta.Name === 'string' && meta.Name.trim() ? meta.Name.trim() : 'Litematica Build',
    author: typeof meta.Author === 'string' && meta.Author.trim() ? meta.Author.trim() : undefined,
    description:
      typeof meta.Description === 'string' && meta.Description.trim()
        ? meta.Description.trim()
        : undefined,
    rawBlocks,
  };
}

function decodeSponge(root: NbtCompound): {
  format: SchematicFormat;
  formatLabel: string;
  name: string;
  author?: string;
  rawBlocks: { x: number; y: number; z: number; mcId: string }[];
} {
  const isV3 = Boolean(root.Schematic && typeof root.Schematic === 'object');
  const container = (isV3 ? root.Schematic : root) as NbtCompound;
  const width = Number(container.Width ?? 0);
  const height = Number(container.Height ?? 0);
  const length = Number(container.Length ?? 0);

  const blocksObj = (isV3 ? container.Blocks : container) as NbtCompound;
  const paletteObj = (blocksObj.Palette ?? container.Palette ?? container.BlockPalette ?? {}) as NbtCompound;
  const dataBytes = (blocksObj.Data ?? container.BlockData) as Int8Array | undefined;

  if (!width || !height || !length || !dataBytes) {
    throw new Error('Sponge schematic is missing Width/Height/Length or BlockData.');
  }

  const indexToName = new Map<number, string>();
  for (const [mcName, idxVal] of Object.entries(paletteObj)) {
    indexToName.set(Number(idxVal), mcName);
  }

  const totalVolume = width * height * length;
  const indices = readVarIntStream(dataBytes, totalVolume);
  const rawBlocks: { x: number; y: number; z: number; mcId: string }[] = [];

  for (let idx = 0; idx < indices.length; idx++) {
    const mcId = indexToName.get(indices[idx]);
    if (!mcId || IGNORED_BLOCKS.has(stripMinecraftId(mcId))) continue;
    const x = idx % width;
    const z = Math.floor(idx / width) % length;
    const y = Math.floor(idx / (width * length));
    rawBlocks.push({ x, y, z, mcId });
  }

  const meta = (container.Metadata ?? {}) as NbtCompound;
  return {
    format: isV3 ? 'sponge-v3' : 'sponge-v2',
    formatLabel: isV3 ? 'Sponge Schematic v3 (.schem)' : 'Sponge Schematic v2 (.schem)',
    name: typeof meta.Name === 'string' && meta.Name.trim() ? meta.Name.trim() : 'Sponge Schematic',
    author: typeof meta.Author === 'string' && meta.Author.trim() ? meta.Author.trim() : undefined,
    rawBlocks,
  };
}

function decodeVanillaStructure(root: NbtCompound): {
  format: SchematicFormat;
  formatLabel: string;
  name: string;
  author?: string;
  rawBlocks: { x: number; y: number; z: number; mcId: string }[];
} {
  const palette = (root.palette ?? []) as NbtCompound[];
  const blocks = (root.blocks ?? []) as NbtCompound[];
  const paletteNames = palette.map((p) => String(p.Name ?? 'minecraft:air'));
  const rawBlocks: { x: number; y: number; z: number; mcId: string }[] = [];

  for (const b of blocks) {
    const pos = b.pos as number[] | undefined;
    const state = Number(b.state ?? -1);
    if (!pos || pos.length < 3) continue;
    const mcId = paletteNames[state];
    if (!mcId || IGNORED_BLOCKS.has(stripMinecraftId(mcId))) continue;
    rawBlocks.push({ x: Number(pos[0]), y: Number(pos[1]), z: Number(pos[2]), mcId });
  }

  return {
    format: 'vanilla-nbt',
    formatLabel: 'Vanilla Structure (.nbt)',
    name: 'Structure Block Build',
    author: typeof root.author === 'string' ? root.author : undefined,
    rawBlocks,
  };
}

function decodeClassicMCEdit(root: NbtCompound): {
  format: SchematicFormat;
  formatLabel: string;
  name: string;
  rawBlocks: { x: number; y: number; z: number; mcId: string }[];
} {
  const width = Number(root.Width ?? 0);
  const height = Number(root.Height ?? 0);
  const length = Number(root.Length ?? 0);
  const blockBytes = root.Blocks as Int8Array | undefined;
  if (!width || !height || !length || !blockBytes) {
    throw new Error('Classic MCEdit .schematic is missing dimensions or Blocks array.');
  }
  const rawBlocks: { x: number; y: number; z: number; mcId: string }[] = [];
  for (let idx = 0; idx < blockBytes.length; idx++) {
    const id = blockBytes[idx] & 0xff;
    if (id === 0) continue;
    const mcId = LEGACY_BLOCK_IDS[id] ?? 'minecraft:stone_bricks';
    const x = idx % width;
    const z = Math.floor(idx / width) % length;
    const y = Math.floor(idx / (width * length));
    rawBlocks.push({ x, y, z, mcId });
  }
  return {
    format: 'mcedit',
    formatLabel: 'MCEdit Schematic (.schematic)',
    name: 'Classic Schematic Build',
    rawBlocks,
  };
}

export async function parseSchematicBuffer(
  buffer: ArrayBuffer,
  fileName: string
): Promise<ParsedSchematic> {
  const inflated = await gunzipIfNeeded(buffer);
  const { value: root } = parseNbtRoot(inflated);

  let decoded: {
    format: SchematicFormat;
    formatLabel: string;
    name: string;
    author?: string;
    description?: string;
    rawBlocks: { x: number; y: number; z: number; mcId: string }[];
  };

  if (root.Regions && typeof root.Regions === 'object') {
    decoded = decodeLitematic(root);
  } else if (root.Schematic || root.BlockData || root.Palette || root.BlockPalette) {
    decoded = decodeSponge(root);
  } else if (Array.isArray(root.palette) && Array.isArray(root.blocks)) {
    decoded = decodeVanillaStructure(root);
  } else if (root.Blocks instanceof Int8Array && root.Width !== undefined) {
    decoded = decodeClassicMCEdit(root);
  } else {
    throw new Error(
      'Unrecognized NBT schematic structure. Supported formats: .litematic, .schem (Sponge v2/v3), .nbt (Structure Block), and .schematic.'
    );
  }

  if (decoded.rawBlocks.length === 0) {
    throw new Error('This schematic file contains no solid non-air blocks.');
  }

  // Normalize coordinates: center X/Z around 0 and place bottom at Y = 0
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const b of decoded.rawBlocks) {
    if (b.x < minX) minX = b.x;
    if (b.x > maxX) maxX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.y > maxY) maxY = b.y;
    if (b.z < minZ) minZ = b.z;
    if (b.z > maxZ) maxZ = b.z;
  }

  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const length = maxZ - minZ + 1;
  const offsetX = Math.floor((minX + maxX) / 2);
  const offsetZ = Math.floor((minZ + maxZ) / 2);

  // Deduplicate & map to Cubelight blocks
  const paletteCounts = new Map<string, { name: string; mcId: string; blockId: string; count: number }>();
  const normalized: RawParsedBlock[] = [];

  for (const b of decoded.rawBlocks) {
    const blockId = mapMinecraftIdToBlockId(b.mcId);
    if (!blockId) continue;
    const cleanMc = `minecraft:${stripMinecraftId(b.mcId)}`;
    const label = formatMinecraftBlockLabel(b.mcId);

    const existing = paletteCounts.get(cleanMc);
    if (existing) {
      existing.count += 1;
    } else {
      paletteCounts.set(cleanMc, { name: label, mcId: cleanMc, blockId, count: 1 });
    }

    normalized.push({
      x: b.x - offsetX,
      y: b.y - minY,
      z: b.z - offsetZ,
      mcId: cleanMc,
      blockId,
      label,
    });
  }

  if (normalized.length === 0) {
    throw new Error('No buildable blocks remained after filtering air/void blocks.');
  }

  // Sort bottom-up so capping (if massive) always preserves lower floors & outer shells cleanly
  normalized.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  const wasCapped = normalized.length > MAX_IMPORT_VOXELS;
  const finalBlocks = wasCapped ? normalized.slice(0, MAX_IMPORT_VOXELS) : normalized;

  const paletteSummary = Array.from(paletteCounts.values()).sort((a, b) => b.count - a.count);

  const cleanFileTitle = fileName
    .replace(/\.(litematic|schem|schematic|nbt)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const resolvedName =
    decoded.name && !['Litematica Build', 'Sponge Schematic', 'Structure Block Build', 'Classic Schematic Build'].includes(decoded.name)
      ? decoded.name
      : cleanFileTitle || decoded.name;

  return {
    fileName,
    format: decoded.format,
    formatLabel: decoded.formatLabel,
    name: resolvedName,
    author: decoded.author,
    description: decoded.description,
    dimensions: { width, height, length },
    totalBlocksOriginal: normalized.length,
    wasCapped,
    blocks: finalBlocks,
    paletteSummary,
  };
}

// ============================================================================
// ARCHITECTURAL STEP SLICER + COMPACT SPATIAL DIGEST FOR GEMINI AI
// ============================================================================

const DETAIL_ACCENT_BLOCKS = new Set([
  'lantern',
  'candle',
  'flower_patch',
  'chain',
  'end_rod',
  'koi_orange',
  'koi_gold',
]);

export interface StepSpatialDigest {
  id: number;
  suggestedPhase: number;
  yMin: number;
  yMax: number;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  blockCount: number;
  topBlocks: { name: string; mcId: string; count: number }[];
  spatialHints: string[];
}

export interface SlicedSchematicPlan {
  voxels: Voxel[];
  stepDigests: StepSpatialDigest[];
}

export function sliceSchematicIntoSteps(
  parsed: ParsedSchematic,
  requestedSteps: number
): SlicedSchematicPlan {
  const blocks = parsed.blocks;
  const yValues = Array.from(new Set(blocks.map((b) => b.y))).sort((a, b) => a - b);
  const minY = yValues[0] ?? 0;
  const maxY = yValues[yValues.length - 1] ?? 0;

  // Check if there are meaningful finishing/lighting accents to give a dedicated final Finishing step
  const accentBlocks = blocks.filter((b) => DETAIL_ACCENT_BLOCKS.has(b.blockId));
  const hasFinishingStep = accentBlocks.length >= 4 && requestedSteps >= 5;

  const structuralCount = Math.max(
    2,
    Math.min(yValues.length, hasFinishingStep ? requestedSteps - 1 : requestedSteps)
  );

  // Partition structural Y-levels into balanced vertical construction stages (weighted by block volume)
  const structuralBlocks = hasFinishingStep
    ? blocks.filter((b) => !DETAIL_ACCENT_BLOCKS.has(b.blockId))
    : blocks;

  const countByY = new Map<number, number>();
  for (const b of structuralBlocks) {
    countByY.set(b.y, (countByY.get(b.y) ?? 0) + 1);
  }
  const structYs = Array.from(countByY.keys()).sort((a, b) => a - b);

  // Always dedicate Step 1 to the Foundation (minY, or minY..minY+1 if tall build)
  const yToStep = new Map<number, number>();
  if (structYs.length <= structuralCount) {
    structYs.forEach((y, idx) => yToStep.set(y, idx + 1));
  } else {
    const foundationLayers = parsed.dimensions.height >= 12 ? 2 : 1;
    for (let i = 0; i < foundationLayers && i < structYs.length; i++) {
      yToStep.set(structYs[i], 1);
    }
    const remainingYs = structYs.slice(foundationLayers);
    const remainingSteps = Math.max(1, structuralCount - 1);
    const totalRemainingBlocks = remainingYs.reduce((acc, y) => acc + (countByY.get(y) ?? 0), 0);
    const targetPerStep = Math.max(1, totalRemainingBlocks / remainingSteps);

    let currentStep = 2;
    let runningBlocks = 0;
    for (let i = 0; i < remainingYs.length; i++) {
      const y = remainingYs[i];
      const yCount = countByY.get(y) ?? 0;
      const stepsLeft = structuralCount - currentStep;
      const ysLeftAfterThis = remainingYs.length - 1 - i;

      yToStep.set(y, currentStep);
      runningBlocks += yCount;

      if (
        currentStep < structuralCount &&
        (runningBlocks >= targetPerStep || ysLeftAfterThis < stepsLeft)
      ) {
        currentStep += 1;
        runningBlocks = 0;
      }
    }
  }

  const maxStructStep = Math.max(1, ...Array.from(yToStep.values()));
  const finishingStepId = maxStructStep + 1;

  const voxels: Voxel[] = blocks.map((b) => {
    const stepId =
      hasFinishingStep && DETAIL_ACCENT_BLOCKS.has(b.blockId)
        ? finishingStepId
        : yToStep.get(b.y) ?? 1;
    return {
      x: b.x,
      y: b.y,
      z: b.z,
      blockId: b.blockId,
      stepId,
      label: b.label,
    };
  });

  // Build compact per-step spatial digests for Gemini
  const byStep = new Map<number, RawParsedBlock[]>();
  blocks.forEach((b, idx) => {
    const sid = voxels[idx].stepId;
    const arr = byStep.get(sid);
    if (arr) arr.push(b);
    else byStep.set(sid, [b]);
  });

  const sortedStepIds = Array.from(byStep.keys()).sort((a, b) => a - b);
  const totalSteps = sortedStepIds.length;

  const stepDigests: StepSpatialDigest[] = sortedStepIds.map((sid, orderIdx) => {
    const list = byStep.get(sid)!;
    let xMin = Infinity,
      xMax = -Infinity,
      yMin = Infinity,
      yMax = -Infinity,
      zMin = Infinity,
      zMax = -Infinity;

    const counts = new Map<string, { name: string; mcId: string; count: number }>();
    let hasGlass = false;
    let hasDoors = false;
    let hasLighting = false;
    let hasFoliage = false;

    for (const b of list) {
      if (b.x < xMin) xMin = b.x;
      if (b.x > xMax) xMax = b.x;
      if (b.y < yMin) yMin = b.y;
      if (b.y > yMax) yMax = b.y;
      if (b.z < zMin) zMin = b.z;
      if (b.z > zMax) zMax = b.z;

      if (b.blockId.includes('glass')) hasGlass = true;
      if (b.blockId.includes('door')) hasDoors = true;
      if (['lantern', 'glowstone', 'sea_lantern', 'candle', 'end_rod'].includes(b.blockId)) {
        hasLighting = true;
      }
      if (['oak_leaves', 'cherry_leaves', 'flower_patch', 'moss_block', 'grass_block'].includes(b.blockId)) {
        hasFoliage = true;
      }

      const prev = counts.get(b.mcId);
      if (prev) prev.count += 1;
      else counts.set(b.mcId, { name: b.label, mcId: b.mcId, count: 1 });
    }

    const spatialHints: string[] = [];
    if (orderIdx === 0) spatialHints.push('Base foundation / ground footprint');
    else if (hasFinishingStep && sid === finishingStepId) spatialHints.push('Lighting, lanterns, chains & finishing accents');
    else if (yMax >= maxY - 1) spatialHints.push('Upper roof crown / spire / gable peak');
    else if (yMin <= minY + 3) spatialHints.push('Ground floor walls & structural framing');
    else spatialHints.push('Upper walls, floor framing, or roof slope');

    if (hasDoors) spatialHints.push('Includes entry doors');
    if (hasGlass) spatialHints.push('Includes glazed windows / stained glass');
    if (hasLighting) spatialHints.push('Includes light sources');
    if (hasFoliage) spatialHints.push('Includes garden foliage or ground landscaping');

    const ratio = (orderIdx + 1) / totalSteps;
    const suggestedPhase =
      orderIdx === 0
        ? 1
        : hasFinishingStep && sid === finishingStepId
        ? 4
        : ratio <= 0.55
        ? 2
        : 3;

    return {
      id: sid,
      suggestedPhase,
      yMin,
      yMax,
      xMin,
      xMax,
      zMin,
      zMax,
      blockCount: list.length,
      topBlocks: Array.from(counts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      spatialHints,
    };
  });

  return { voxels, stepDigests };
}

export interface AiGeneratedManualPayload {
  title: string;
  tagline: string;
  difficulty: string;
  estimatedTime: string;
  phases: PhaseDef[];
  steps: {
    id: number;
    phase: number;
    shortLabel: string;
    title: string;
    subtitle: string;
    symmetryTip: string;
    kidJob: string;
    instructions: { title: string; detail: string; coords: string }[];
  }[];
}

export function buildProjectFromAiManual(
  parsed: ParsedSchematic,
  plan: SlicedSchematicPlan,
  aiManual: AiGeneratedManualPayload
): SerializedCustomProject {
  const difficulty: ProjectDifficulty =
    aiManual.difficulty === 'Starter' ||
    aiManual.difficulty === 'Intermediate' ||
    aiManual.difficulty === 'Masterpiece'
      ? aiManual.difficulty
      : parsed.blocks.length > 3500
      ? 'Masterpiece'
      : parsed.blocks.length > 900
      ? 'Intermediate'
      : 'Starter';

  const aiStepById = new Map(aiManual.steps.map((s) => [s.id, s]));

  const steps = plan.stepDigests.map((digest, idx) => {
    const ai = aiStepById.get(digest.id);
    return {
      id: digest.id,
      phase: typeof ai?.phase === 'number' && ai.phase >= 1 ? ai.phase : digest.suggestedPhase,
      stageNumber: idx + 1,
      shortLabel: ai?.shortLabel?.trim() || `Layer Y ${digest.yMin}–${digest.yMax}`,
      title: ai?.title?.trim() || `Build Layer Band Y ${digest.yMin}–${digest.yMax}`,
      subtitle:
        ai?.subtitle?.trim() ||
        `Place ${digest.blockCount} blocks across Y ${digest.yMin} to Y ${digest.yMax}.`,
      symmetryTip:
        ai?.symmetryTip?.trim() ||
        `Align within X ${digest.xMin}..${digest.xMax} and Z ${digest.zMin}..${digest.zMax}.`,
      kidJob:
        ai?.kidJob?.trim() ||
        'Help place decorative trim and check corner alignment.',
      instructions:
        ai?.instructions && ai.instructions.length > 0
          ? ai.instructions.map((ins) => ({
              title: String(ins.title || 'Place blocks'),
              detail: String(ins.detail || ''),
              coords: String(
                ins.coords ||
                  `X ${digest.xMin}..${digest.xMax}, Z ${digest.zMin}..${digest.zMax}, Y ${digest.yMin}–${digest.yMax}`
              ),
            }))
          : [
              {
                title: `Place ${digest.topBlocks[0]?.name ?? 'structure'} blocks`,
                detail: digest.topBlocks.map((b) => `${b.count}× ${b.name}`).join(', '),
                coords: `X ${digest.xMin}..${digest.xMax}, Z ${digest.zMin}..${digest.zMax}, Y ${digest.yMin}–${digest.yMax}`,
              },
            ],
    };
  });

  const validPhaseIds = Array.from(new Set(steps.map((s) => s.phase))).sort((a, b) => a - b);
  const aiPhasesById = new Map((aiManual.phases ?? []).map((p) => [p.id, p]));
  const phases: PhaseDef[] = validPhaseIds.map((pid) => {
    const match = aiPhasesById.get(pid);
    const phaseSteps = steps.filter((s) => s.phase === pid);
    const first = phaseSteps[0]?.id ?? pid;
    const last = phaseSteps[phaseSteps.length - 1]?.id ?? first;
    return {
      id: pid,
      title: match?.title?.trim() || `Phase ${pid} · Section ${pid}`,
      stageRange: match?.stageRange?.trim() || (first === last ? `Step ${first}` : `Steps ${first}–${last}`),
    };
  });

  return {
    id: `schematic-${Date.now()}`,
    title: aiManual.title?.trim() || parsed.name,
    tagline:
      aiManual.tagline?.trim() ||
      `Imported from ${parsed.fileName} (${parsed.formatLabel}).`,
    difficulty,
    estimatedTime: aiManual.estimatedTime?.trim() || '1–2 hrs · Survival',
    phases,
    steps,
    voxels: plan.voxels,
  };
}
