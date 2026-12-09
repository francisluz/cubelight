/**
 * Writes src/data/minecraftBlocks.gen.ts: every Minecraft Java block (from
 * scripts/blocks/minecraft-blocks.json) with Cubelight's look for it: category,
 * shape, pattern and colours. Looks are drawn by Cubelight from these rules, not
 * taken from Minecraft's textures.
 *
 *   npm run gen:blocks
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

interface SourceBlock {
  id: string;
  name: string;
  bedrock?: string;
  empty?: boolean;
  see?: boolean;
  light?: number;
}

type Cat = 'S' | 'T' | 'G' | 'W' | 'L' | 'N' | 'R' | 'X';
type Shape =
  | 'cube' | 'slab' | 'stairs' | 'pillar' | 'fence' | 'gate' | 'pane' | 'panel' | 'door' | 'trapdoor'
  | 'carpet' | 'lantern' | 'rod' | 'torch' | 'small' | 'head' | 'pot' | 'plant' | 'flower';
type Pattern =
  | 'smooth' | 'bricks' | 'planks' | 'wool' | 'glass' | 'gem' | 'gold' | 'copper' | 'glow' | 'leaves'
  | 'grass' | 'log' | 'lantern' | 'chain' | 'candle' | 'flower' | 'wall' | 'bookshelf' | 'door'
  | 'rough' | 'ore' | 'plant';

interface Look {
  c: string;
  s?: string;
  a?: string;
  p?: Pattern;
  r?: number;
  m?: number;
  /** Opacity, for blocks you see through. */
  o?: number;
  /** Glow colour. */
  e?: string;
  ei?: number;
  cat?: Cat;
}

const src = JSON.parse(readFileSync(fileURLToPath(new URL('./minecraft-blocks.json', import.meta.url)), 'utf8')) as {
  java: string;
  bedrock: string;
  blocks: SourceBlock[];
};

// ---------------------------------------------------------------------------
// Colours
// ---------------------------------------------------------------------------

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0').toUpperCase()}`;
}

const DYES = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'] as const;
type Dye = (typeof DYES)[number];
const WOOL: Record<Dye, string> = {
  white: '#E9ECEC', orange: '#F07613', magenta: '#BD44B3', light_blue: '#3AAFD9', yellow: '#F8C527', lime: '#70B919',
  pink: '#ED8DAC', gray: '#3E4447', light_gray: '#8E8E86', cyan: '#158991', purple: '#792AAC', blue: '#35399D',
  brown: '#724728', green: '#546D1B', red: '#A12722', black: '#141519',
};
const CONCRETE: Record<Dye, string> = {
  white: '#CFD5D6', orange: '#E06101', magenta: '#A9309F', light_blue: '#2489C7', yellow: '#F1AF15', lime: '#5EA918',
  pink: '#D5658F', gray: '#373A3E', light_gray: '#7D7D73', cyan: '#157788', purple: '#64209C', blue: '#2D2F8F',
  brown: '#603C20', green: '#495B24', red: '#8E2121', black: '#080A0F',
};
const TERRACOTTA: Record<Dye, string> = {
  white: '#D1B2A1', orange: '#A15325', magenta: '#95576C', light_blue: '#706C8A', yellow: '#BA8523', lime: '#677535',
  pink: '#A14E4E', gray: '#392A23', light_gray: '#876A61', cyan: '#575B5B', purple: '#764656', blue: '#4A3B5B',
  brown: '#4D3323', green: '#4C532A', red: '#8F3D2E', black: '#251610',
};

interface Wood { planks: string; bark: string; barkAcc?: string; leaves?: string; leavesAcc?: string }
const WOODS: Record<string, Wood> = {
  dark_oak: { planks: '#4C3118', bark: '#3E301B', leaves: '#3C7A1E' },
  pale_oak: { planks: '#E5D8D2', bark: '#615A55', leaves: '#A3A795' },
  oak: { planks: '#B8945F', bark: '#6B5330', leaves: '#4E8B2E' },
  spruce: { planks: '#7A5A36', bark: '#3B2A17', leaves: '#3D5E3D' },
  birch: { planks: '#D4C08A', bark: '#E6E2D6', barkAcc: '#2F2F2B', leaves: '#6A8F45' },
  jungle: { planks: '#B4835F', bark: '#5A4B23', leaves: '#3E8C1E' },
  acacia: { planks: '#B9622F', bark: '#6B655B', leaves: '#5B8C22' },
  mangrove: { planks: '#763A33', bark: '#5A4637', leaves: '#568F2A' },
  cherry: { planks: '#E4B6AE', bark: '#3B2333', leaves: '#F0B8CF', leavesAcc: '#FAD4E3' },
  bamboo: { planks: '#C9B158', bark: '#7F9A33' },
  crimson: { planks: '#6A344B', bark: '#6B1F2A', barkAcc: '#A1252C' },
  warped: { planks: '#2B6862', bark: '#3A3D4C', barkAcc: '#2A9A91' },
};
const WOOD_RE = new RegExp(`^(stripped_)?(${Object.keys(WOODS).join('|')})_(.+)$`);

const COPPER_STAGES: Record<string, string> = { '': '#C06C50', exposed: '#A27E68', weathered: '#6C9E6E', oxidized: '#52A385' };

/** Stones and other building blocks, by base id (shape suffixes taken off). */
const STONES: Record<string, Look> = {
  stone: { c: '#7E7E7E', p: 'rough' },
  smooth_stone: { c: '#A0A0A0', p: 'smooth' },
  granite: { c: '#9A6A58', p: 'rough' },
  polished_granite: { c: '#9B6A56', p: 'smooth' },
  diorite: { c: '#BEBEBF', p: 'rough' },
  polished_diorite: { c: '#C3C3C4', p: 'smooth' },
  andesite: { c: '#888889', p: 'rough' },
  polished_andesite: { c: '#848685', p: 'smooth' },
  cobblestone: { c: '#7A7A7A', s: '#5E5E5E', p: 'bricks' },
  mossy_cobblestone: { c: '#6E7A5F', s: '#4E7A2E', p: 'bricks' },
  stone_bricks: { c: '#8D9299', s: '#72777E', p: 'bricks' },
  mossy_stone_bricks: { c: '#737A63', s: '#4F7A30', p: 'bricks' },
  cracked_stone_bricks: { c: '#767676', s: '#555555', p: 'bricks' },
  chiseled_stone_bricks: { c: '#777777', s: '#5A5A5A', p: 'gold', a: '#8E8E8E' },
  sandstone: { c: '#D8CB9B', p: 'rough' },
  chiseled_sandstone: { c: '#D6C894', s: '#BBAE7C', p: 'gold', a: '#E4D9AD' },
  cut_sandstone: { c: '#D9CD9E', s: '#C4B886', p: 'bricks' },
  smooth_sandstone: { c: '#E0D5A6', p: 'smooth' },
  red_sandstone: { c: '#B5621F', p: 'rough' },
  chiseled_red_sandstone: { c: '#B25F1E', s: '#8F4C17', p: 'gold', a: '#C77632' },
  cut_red_sandstone: { c: '#B7641F', s: '#985219', p: 'bricks' },
  smooth_red_sandstone: { c: '#B96520', p: 'smooth' },
  bricks: { c: '#966152', s: '#C9C2B8', p: 'bricks' },
  mud_bricks: { c: '#89674E', s: '#6F533F', p: 'bricks' },
  packed_mud: { c: '#8E6B4F', p: 'rough' },
  nether_bricks: { c: '#2D1519', s: '#1C0D10', p: 'bricks' },
  nether_brick: { c: '#2D1519', s: '#1C0D10', p: 'bricks' },
  cracked_nether_bricks: { c: '#2A1418', s: '#170A0D', p: 'bricks' },
  chiseled_nether_bricks: { c: '#2F171B', s: '#1C0D10', p: 'gold', a: '#40232A' },
  red_nether_bricks: { c: '#460709', s: '#2E0405', p: 'bricks' },
  end_stone: { c: '#DCDFA0', p: 'rough' },
  end_stone_bricks: { c: '#DADE9F', s: '#C4C88A', p: 'bricks' },
  purpur: { c: '#B589B8', s: '#9C70A0', p: 'bricks', cat: 'T' },
  purpur_pillar: { c: '#AB82AB', s: '#946C94', p: 'log', cat: 'T' },
  quartz: { c: '#ECE6DE', p: 'smooth' },
  quartz_block: { c: '#ECE6DE', p: 'smooth' },
  chiseled_quartz_block: { c: '#E7E1D8', s: '#D3CCC2', p: 'gold', a: '#F5F1EC' },
  quartz_pillar: { c: '#EBE5DC', s: '#D6CFC5', p: 'log' },
  quartz_bricks: { c: '#EAE4DB', s: '#D2CBC1', p: 'bricks' },
  smooth_quartz: { c: '#EFEBE3', p: 'smooth' },
  prismarine: { c: '#63A39A', s: '#4E8A82', a: '#7CBDB0', p: 'rough', cat: 'T' },
  prismarine_bricks: { c: '#5EA89E', s: '#488B83', p: 'bricks', cat: 'T' },
  dark_prismarine: { c: '#345C4C', s: '#26463A', p: 'bricks', cat: 'T' },
  blackstone: { c: '#2B2328', p: 'rough' },
  polished_blackstone: { c: '#36313A', p: 'smooth' },
  polished_blackstone_bricks: { c: '#302A31', s: '#211C22', p: 'bricks' },
  cracked_polished_blackstone_bricks: { c: '#2C262D', s: '#1A161B', p: 'bricks' },
  chiseled_polished_blackstone: { c: '#36313A', s: '#262229', p: 'gold', a: '#47414B' },
  gilded_blackstone: { c: '#2E2629', a: '#D8A637', p: 'ore' },
  deepslate: { c: '#505055', p: 'rough' },
  cobbled_deepslate: { c: '#4D4D51', s: '#38383C', p: 'bricks' },
  polished_deepslate: { c: '#4A4A4F', p: 'smooth' },
  deepslate_tiles: { c: '#37373A', s: '#262628', p: 'bricks' },
  deepslate_tile: { c: '#37373A', s: '#262628', p: 'bricks' },
  deepslate_bricks: { c: '#47474A', s: '#333336', p: 'bricks' },
  chiseled_deepslate: { c: '#36363A', s: '#262629', p: 'gold', a: '#4A4A4F' },
  cracked_deepslate_bricks: { c: '#444447', s: '#2F2F31', p: 'bricks' },
  cracked_deepslate_tiles: { c: '#353538', s: '#232325', p: 'bricks' },
  reinforced_deepslate: { c: '#565C58', s: '#3F4440', a: '#C5D0C6', p: 'gold' },
  tuff: { c: '#6C6D66', p: 'rough' },
  polished_tuff: { c: '#626561', p: 'smooth' },
  chiseled_tuff: { c: '#5E605A', s: '#4A4C47', p: 'gold', a: '#7A7C74' },
  tuff_bricks: { c: '#626359', s: '#4D4E46', p: 'bricks' },
  chiseled_tuff_bricks: { c: '#61625A', s: '#4B4C45', p: 'gold', a: '#7A7B72' },
  calcite: { c: '#DEDFDB', p: 'rough' },
  dripstone_block: { c: '#876B5C', p: 'rough' },
  basalt: { c: '#4F4E55', s: '#3D3C42', p: 'log' },
  polished_basalt: { c: '#5A5A5F', s: '#48484C', p: 'log' },
  smooth_basalt: { c: '#48474D', p: 'smooth' },
  netherrack: { c: '#6E3434', p: 'rough', cat: 'N' },
  obsidian: { c: '#100C1C', s: '#1E1630', p: 'rough' },
  crying_obsidian: { c: '#20093C', s: '#100524', a: '#8A2BE2', p: 'ore', e: '#7A28D0', ei: 0.35 },
  resin_block: { c: '#D9631F', p: 'rough' },
  resin_bricks: { c: '#CE5A1E', s: '#A8461A', p: 'bricks' },
  resin_brick: { c: '#CE5A1E', s: '#A8461A', p: 'bricks' },
  chiseled_resin_bricks: { c: '#CD5B1F', s: '#A8461A', p: 'gold', a: '#E5783A' },
  petrified_oak: { c: '#B8945F', p: 'planks' },
  bedrock: { c: '#565656', s: '#2E2E2E', p: 'rough', cat: 'X' },
};

const ORES: Record<string, string> = {
  coal: '#2B2B2B', iron: '#D8AF93', copper: '#E37C59', gold: '#FCEE4B', redstone: '#C81A06',
  emerald: '#17DD62', lapis: '#1D4FB0', diamond: '#5DECF5',
};

const FLOWERS: Record<string, string> = {
  dandelion: '#F5D12B', golden_dandelion: '#F2B530', poppy: '#D42A1F', blue_orchid: '#2FA9DE', allium: '#B57BE5',
  azure_bluet: '#E6EAEE', red_tulip: '#D3392A', orange_tulip: '#EE7A26', white_tulip: '#ECEDEA', pink_tulip: '#EBA8C5',
  oxeye_daisy: '#F0EFE6', cornflower: '#4767DC', lily_of_the_valley: '#F4F4F0', wither_rose: '#2A2C1C',
  torchflower: '#EB7A2C', sunflower: '#F7D428', lilac: '#D19ED8', rose_bush: '#C92C2C', peony: '#E9A9CF',
  pitcher_plant: '#4D93B8', spore_blossom: '#E3708F', cactus_flower: '#EE9CB6', open_eyeblossom: '#F08B32',
  closed_eyeblossom: '#6F6A66', chorus_flower: '#9A7E9A', red_mushroom: '#C93A32', brown_mushroom: '#9A7656',
  crimson_fungus: '#A1252C', warped_fungus: '#1A9A8E', sweet_berry_bush: '#B31E33', firefly_bush: '#E8F07C',
  flowering_azalea: '#CE7FBE', azalea: '#7C9A3A', wildflowers: '#F3DA48', torchflower_crop: '#EB7A2C',
  pitcher_crop: '#4D93B8', cave_vines: '#F2A93A', cave_vines_plant: '#F2A93A', mangrove_propagule: '#6DA33A',
};
const FLOWER_STEM: Record<string, string> = {
  red_mushroom: '#E8DFD2', brown_mushroom: '#D7C8B5', crimson_fungus: '#8C1E25', warped_fungus: '#17766D',
  wither_rose: '#2E3B1F', chorus_flower: '#5E3F5E', closed_eyeblossom: '#4D5A3C',
};

/** Plants without a flower: [leaf colour, stem or accent]. */
const PLANTS: Record<string, [string, string?]> = {
  short_grass: ['#6EA348'], tall_grass: ['#6EA348'], fern: ['#5E8D3A'], large_fern: ['#5E8D3A'],
  dead_bush: ['#8B6A33'], bush: ['#557F2F'], short_dry_grass: ['#C2A85F'], tall_dry_grass: ['#C2A85F'],
  seagrass: ['#3C7F2A'], tall_seagrass: ['#3C7F2A'], kelp: ['#4E8A2A'], kelp_plant: ['#4E8A2A'],
  wheat: ['#B9A64A', '#7E9A33'], carrots: ['#4E9A2E', '#E58A25'], potatoes: ['#5E9A33', '#C8A45A'],
  beetroots: ['#4E8A2E', '#9F2C36'], melon_stem: ['#879B3A'], pumpkin_stem: ['#879B3A'],
  attached_melon_stem: ['#879B3A'], attached_pumpkin_stem: ['#879B3A'], nether_wart: ['#8E1B23'],
  sugar_cane: ['#8FC060', '#6E9E45'], bamboo_sapling: ['#6B9A2C'], vine: ['#3F6F2A'], glow_lichen: ['#7C978A', '#B8E0CB'],
  hanging_roots: ['#A57C5E'], pale_hanging_moss: ['#A4A897'], weeping_vines: ['#8E1C1F'], weeping_vines_plant: ['#8E1C1F'],
  twisting_vines: ['#1A9A8E'], twisting_vines_plant: ['#1A9A8E'], crimson_roots: ['#8E1C2A'], warped_roots: ['#1E8C84'],
  nether_sprouts: ['#1B9C8C'], big_dripleaf: ['#6FA047'], big_dripleaf_stem: ['#5E8A3A'], small_dripleaf: ['#6FA047'],
  chorus_plant: ['#5E3F5E', '#7E5F7E'], cobweb: ['#E4E7E9'], fire: ['#F28A21', '#FFD24A'], soul_fire: ['#54C8CD', '#B6F3F2'],
  cocoa: ['#8E5A2C', '#B07A42'], sea_pickle: ['#6D7A33', '#C8E07A'],
};

const CORALS: Record<string, string> = { tube: '#3157CF', brain: '#CF5B9F', bubble: '#A11FA0', fire: '#A2232F', horn: '#D7C745' };

/** Blocks that need their own look. */
const ONE_OFFS: Record<string, Look> = {
  grass_block: { c: '#6AA84F', s: '#866043', p: 'grass', cat: 'N' },
  dirt: { c: '#866043', p: 'rough', cat: 'N' },
  coarse_dirt: { c: '#77553B', p: 'rough', cat: 'N' },
  rooted_dirt: { c: '#8F6A4E', a: '#B48B62', p: 'rough', cat: 'N' },
  podzol: { c: '#5E4119', s: '#7A5626', p: 'rough', cat: 'N' },
  mycelium: { c: '#6F6268', s: '#8B7E8A', p: 'rough', cat: 'N' },
  dirt_path: { c: '#957A41', p: 'rough', cat: 'N' },
  farmland: { c: '#5E3E25', s: '#4A311D', p: 'planks', cat: 'N' },
  mud: { c: '#3B393D', p: 'rough', cat: 'N' },
  clay: { c: '#A3A9B6', p: 'rough', cat: 'N' },
  sand: { c: '#DBCFA3', p: 'rough', cat: 'N' },
  red_sand: { c: '#BE6622', p: 'rough', cat: 'N' },
  suspicious_sand: { c: '#D8C98F', a: '#A88F5C', p: 'ore', cat: 'N' },
  gravel: { c: '#837F7E', p: 'rough', cat: 'N' },
  suspicious_gravel: { c: '#847E7B', a: '#5E5652', p: 'ore', cat: 'N' },
  soul_sand: { c: '#51402F', s: '#3B2E22', p: 'rough', cat: 'N' },
  soul_soil: { c: '#4C3A2D', p: 'rough', cat: 'N' },
  crimson_nylium: { c: '#8B1F1F', s: '#6E3434', p: 'grass', cat: 'N' },
  warped_nylium: { c: '#2B7268', s: '#6E3434', p: 'grass', cat: 'N' },
  moss_block: { c: '#5A7B2E', p: 'leaves', cat: 'N' },
  moss_carpet: { c: '#5A7B2E', p: 'leaves', cat: 'N' },
  pale_moss_block: { c: '#B0B4A5', p: 'leaves', cat: 'N' },
  pale_moss_carpet: { c: '#B0B4A5', p: 'leaves', cat: 'N' },
  leaf_litter: { c: '#A27A48', s: '#8A6238', p: 'leaves', cat: 'N' },
  pink_petals: { c: '#F2A7C3', s: '#6BA34A', p: 'flower', cat: 'N' },
  lily_pad: { c: '#2E7D1E', s: '#226316', p: 'leaves', cat: 'N' },
  snow: { c: '#F4FBFB', p: 'smooth', cat: 'N' },
  snow_block: { c: '#F0F8F8', p: 'rough', cat: 'N' },
  powder_snow: { c: '#F6FCFC', p: 'rough', cat: 'N' },
  ice: { c: '#9CC0F8', p: 'glass', o: 0.78, r: 0.1, cat: 'N' },
  packed_ice: { c: '#8EB3F2', p: 'smooth', r: 0.2, cat: 'N' },
  blue_ice: { c: '#78A6F4', p: 'smooth', r: 0.15, cat: 'N' },
  frosted_ice: { c: '#A7C8F8', p: 'glass', o: 0.7, r: 0.1, cat: 'N' },
  water: { c: '#3F76E4', s: '#2F5FC4', p: 'glass', o: 0.55, r: 0.1, cat: 'N' },
  bubble_column: { c: '#3F76E4', s: '#BFD8FF', p: 'glass', o: 0.5, r: 0.1, cat: 'X' },
  lava: { c: '#D9561A', s: '#F49A22', a: '#FFD24A', p: 'glow', e: '#F06A12', ei: 0.8, cat: 'N' },
  magma_block: { c: '#8F3E18', s: '#5A220D', a: '#F07A1E', p: 'glow', e: '#E2601A', ei: 0.45, cat: 'N' },
  sculk: { c: '#0E2129', s: '#0A171D', a: '#2BB0C0', p: 'ore', cat: 'N' },
  sculk_vein: { c: '#0E2A33', a: '#2BB0C0', p: 'ore', cat: 'N' },
  sculk_catalyst: { c: '#2C3A3F', s: '#0E2129', a: '#5FD3DA', p: 'gold', cat: 'N', e: '#2BB0C0', ei: 0.15 },
  sculk_shrieker: { c: '#4C5A4F', s: '#0E2129', a: '#E3E0C4', p: 'gold', cat: 'N' },
  sculk_sensor: { c: '#1E5A6A', s: '#0E2129', a: '#36C9D6', p: 'gold', cat: 'R' },
  calibrated_sculk_sensor: { c: '#1E5A6A', s: '#0E2129', a: '#B47AE0', p: 'gold', cat: 'R' },
  sponge: { c: '#C7C24B', s: '#A9A53D', p: 'rough', cat: 'N' },
  wet_sponge: { c: '#A9A53D', s: '#8C8830', p: 'rough', cat: 'N' },
  hay_block: { c: '#B5960E', s: '#8C6E0A', p: 'log', cat: 'N' },
  dried_kelp_block: { c: '#3A4229', s: '#2A3020', p: 'log', cat: 'N' },
  bone_block: { c: '#E3DFCB', s: '#CFCAB2', p: 'log', cat: 'N' },
  melon: { c: '#77942A', s: '#5E7A1F', a: '#A5BE4A', p: 'log', cat: 'N' },
  pumpkin: { c: '#C9761A', s: '#A35A12', p: 'log', cat: 'N' },
  carved_pumpkin: { c: '#C9761A', s: '#A35A12', a: '#2B1A08', p: 'lantern', cat: 'N' },
  jack_o_lantern: { c: '#D4851F', s: '#A35A12', a: '#FFD96A', p: 'lantern', e: '#F8C35A', ei: 0.55, cat: 'L' },
  brown_mushroom_block: { c: '#96705A', s: '#7E5C49', p: 'rough', cat: 'N' },
  red_mushroom_block: { c: '#C42F2E', s: '#A02523', a: '#E8E1D6', p: 'ore', cat: 'N' },
  mushroom_stem: { c: '#D4CCC0', s: '#BFB6A8', p: 'rough', cat: 'N' },
  nether_wart_block: { c: '#74060A', s: '#5A0407', p: 'rough', cat: 'N' },
  warped_wart_block: { c: '#187A7B', s: '#115E5F', p: 'rough', cat: 'N' },
  shroomlight: { c: '#F09A4D', s: '#D2733A', a: '#FFD08A', p: 'glow', e: '#F5A24E', ei: 0.6, cat: 'L' },
  ochre_froglight: { c: '#F6E9A6', s: '#E0CB7A', a: '#FFF7D4', p: 'glow', e: '#F5DE8A', ei: 0.6, cat: 'L' },
  verdant_froglight: { c: '#E5F4DE', s: '#B9D8AE', a: '#F7FFF3', p: 'glow', e: '#CDEBC1', ei: 0.6, cat: 'L' },
  pearlescent_froglight: { c: '#F5F0F0', s: '#E2C8DE', a: '#FFFFFF', p: 'glow', e: '#EBD7EA', ei: 0.6, cat: 'L' },
  redstone_lamp: { c: '#6F3B22', s: '#4C2716', a: '#C6863A', p: 'gold', cat: 'R' },
  iron_block: { c: '#DCDCDC', s: '#C2C2C2', a: '#F2F2F2', p: 'gold', r: 0.35, m: 0.6, cat: 'L' },
  lapis_block: { c: '#1F45A0', s: '#173580', a: '#3E66C4', p: 'gem', r: 0.4, cat: 'L' },
  redstone_block: { c: '#A91A07', s: '#7E1305', a: '#D13A22', p: 'gem', r: 0.4, cat: 'R' },
  coal_block: { c: '#141414', s: '#0A0A0A', p: 'rough', cat: 'L' },
  netherite_block: { c: '#423D3F', s: '#312D2F', a: '#5A5456', p: 'gold', r: 0.35, m: 0.6, cat: 'L' },
  ancient_debris: { c: '#5F4238', s: '#4A322A', p: 'log', cat: 'N' },
  raw_iron_block: { c: '#A68A6E', p: 'rough', cat: 'L' },
  raw_copper_block: { c: '#9A6A4F', p: 'rough', cat: 'L' },
  raw_gold_block: { c: '#DDA932', p: 'rough', cat: 'L' },
  budding_amethyst: { c: '#8E66C6', s: '#6E4FA8', a: '#C9A8F0', p: 'gem', cat: 'N' },
  amethyst_cluster: { c: '#A07CD6', s: '#7E5CB8', p: 'gem', cat: 'N' },
  large_amethyst_bud: { c: '#A07CD6', s: '#7E5CB8', p: 'gem', cat: 'N' },
  medium_amethyst_bud: { c: '#A07CD6', s: '#7E5CB8', p: 'gem', cat: 'N' },
  small_amethyst_bud: { c: '#A07CD6', s: '#7E5CB8', p: 'gem', cat: 'N' },
  pointed_dripstone: { c: '#876B5C', p: 'rough', cat: 'N' },
  cactus: { c: '#5F8B34', s: '#4A6E28', a: '#C9D9A0', p: 'log', cat: 'N' },
  bamboo: { c: '#6C9A32', s: '#4F7721', p: 'log', cat: 'N' },
  tinted_glass: { c: '#2D2A33', s: '#4A4552', p: 'glass', o: 0.78, r: 0.15, cat: 'G' },
  glass: { c: '#CBE9F8', s: '#FFFFFF', p: 'glass', o: 0.52, r: 0.12, cat: 'G' },
  glass_pane: { c: '#CBE9F8', s: '#FFFFFF', p: 'glass', o: 0.52, r: 0.12, cat: 'G' },
  slime_block: { c: '#77C05B', s: '#5FA046', p: 'glass', o: 0.75, r: 0.3, cat: 'R' },
  honey_block: { c: '#F5A623', s: '#E08A12', p: 'glass', o: 0.78, r: 0.3, cat: 'R' },
  honeycomb_block: { c: '#E5961F', s: '#C47A12', p: 'bricks', cat: 'N' },
  crafting_table: { c: '#8B6438', s: '#5E4224', a: '#B8945F', p: 'planks', cat: 'R' },
  furnace: { c: '#7A7A7A', s: '#5A5A5A', a: '#2E2E2E', p: 'lantern', cat: 'R' },
  smoker: { c: '#6E6355', s: '#4E4539', a: '#2E2A24', p: 'lantern', cat: 'R' },
  blast_furnace: { c: '#5B5B5E', s: '#414144', a: '#2A2A2C', p: 'lantern', cat: 'R' },
  dispenser: { c: '#7B7B7B', s: '#5C5C5C', a: '#2E2E2E', p: 'lantern', cat: 'R' },
  dropper: { c: '#7B7B7B', s: '#5C5C5C', a: '#3A3A3A', p: 'lantern', cat: 'R' },
  observer: { c: '#5E5E5E', s: '#444444', a: '#B42A1A', p: 'lantern', cat: 'R' },
  piston: { c: '#8F8F8F', s: '#9D8B6A', p: 'gold', a: '#B8945F', cat: 'R' },
  sticky_piston: { c: '#8F8F8F', s: '#77C05B', p: 'gold', a: '#B8945F', cat: 'R' },
  piston_head: { c: '#9D8B6A', s: '#7A6A50', p: 'planks', cat: 'R' },
  moving_piston: { c: '#9D8B6A', s: '#7A6A50', p: 'planks', cat: 'X' },
  note_block: { c: '#5C3B2B', s: '#432A1E', a: '#2B1B13', p: 'lantern', cat: 'R' },
  jukebox: { c: '#5A3C2C', s: '#40291E', a: '#2B1B13', p: 'lantern', cat: 'R' },
  tnt: { c: '#D2402A', s: '#A82E1D', a: '#E8E8E8', p: 'log', cat: 'R' },
  target: { c: '#E8DCCD', s: '#C73D3D', a: '#C73D3D', p: 'gem', cat: 'R' },
  hopper: { c: '#4A4A4C', s: '#363638', p: 'gold', a: '#5E5E60', r: 0.4, m: 0.5, cat: 'R' },
  cauldron: { c: '#3B3B3E', s: '#2A2A2C', p: 'gold', a: '#4E4E52', r: 0.4, m: 0.5, cat: 'R' },
  water_cauldron: { c: '#3B3B3E', s: '#2A2A2C', a: '#3F76E4', p: 'lantern', r: 0.4, m: 0.5, cat: 'R' },
  lava_cauldron: { c: '#3B3B3E', s: '#2A2A2C', a: '#F06A12', p: 'lantern', r: 0.4, m: 0.5, cat: 'R' },
  powder_snow_cauldron: { c: '#3B3B3E', s: '#2A2A2C', a: '#F6FCFC', p: 'lantern', r: 0.4, m: 0.5, cat: 'R' },
  brewing_stand: { c: '#7A6F57', s: '#3A3A3A', p: 'chain', cat: 'R' },
  enchanting_table: { c: '#2A1B28', s: '#B32B2B', a: '#5EE0D0', p: 'gold', cat: 'R' },
  anvil: { c: '#3F3F42', s: '#2C2C2E', p: 'gold', a: '#55555A', r: 0.4, m: 0.6, cat: 'R' },
  chipped_anvil: { c: '#3F3F42', s: '#2C2C2E', p: 'gold', a: '#55555A', r: 0.4, m: 0.6, cat: 'R' },
  damaged_anvil: { c: '#3F3F42', s: '#2C2C2E', p: 'gold', a: '#55555A', r: 0.4, m: 0.6, cat: 'R' },
  grindstone: { c: '#8C8C8C', s: '#6F6F6F', a: '#B8945F', p: 'gold', cat: 'R' },
  lectern: { c: '#A07A45', s: '#7A5A30', p: 'planks', cat: 'R' },
  loom: { c: '#C7A57E', s: '#A3845E', a: '#E9ECEC', p: 'planks', cat: 'R' },
  barrel: { c: '#8D6837', s: '#5E4424', p: 'planks', cat: 'R' },
  cartography_table: { c: '#6D5137', s: '#4E3A26', a: '#D9CFA8', p: 'planks', cat: 'R' },
  fletching_table: { c: '#CDBE89', s: '#A08E5E', a: '#B8945F', p: 'planks', cat: 'R' },
  smithing_table: { c: '#3C3E4C', s: '#2A2B35', a: '#6B5330', p: 'gold', cat: 'R' },
  stonecutter: { c: '#8E8E8E', s: '#6E6E6E', a: '#B8B8B8', p: 'gold', cat: 'R' },
  bell: { c: '#E2B33C', s: '#B88A22', p: 'gold', a: '#F5D57A', r: 0.3, m: 0.7, cat: 'L' },
  composter: { c: '#7A5A30', s: '#5E4424', a: '#5E7A2E', p: 'planks', cat: 'R' },
  beehive: { c: '#C2A05F', s: '#9E7E45', p: 'planks', cat: 'R' },
  bee_nest: { c: '#C99C46', s: '#3B2C1E', p: 'bricks', cat: 'N' },
  chest: { c: '#A57731', s: '#7A5622', a: '#C9C9C9', p: 'lantern', cat: 'R' },
  trapped_chest: { c: '#A57731', s: '#7A5622', a: '#C73D3D', p: 'lantern', cat: 'R' },
  ender_chest: { c: '#1A2A2A', s: '#0E1818', a: '#2DA391', p: 'lantern', cat: 'R' },
  decorated_pot: { c: '#8E4F3B', s: '#6E3B2C', a: '#C9864E', p: 'gold', cat: 'L' },
  flower_pot: { c: '#7A4232', s: '#5E3226', p: 'smooth', cat: 'L' },
  ladder: { c: '#A17A46', s: '#7A5A30', p: 'planks', cat: 'S' },
  scaffolding: { c: '#D7BA6E', s: '#B0954E', p: 'planks', o: 0.92, cat: 'S' },
  chiseled_bookshelf: { c: '#9E7A4A', s: '#6B5330', p: 'bookshelf', cat: 'L' },
  bookshelf: { c: '#B8945F', s: '#7A5A30', p: 'bookshelf', cat: 'L' },
  lodestone: { c: '#8A8B90', s: '#6C6D72', a: '#B0B1B6', p: 'gold', cat: 'R' },
  respawn_anchor: { c: '#2E1C4A', s: '#140C22', a: '#8A2BE2', p: 'gold', e: '#6A20C0', ei: 0.3, cat: 'R' },
  beacon: { c: '#79E0E0', s: '#FFFFFF', p: 'glass', o: 0.8, e: '#79E0E0', ei: 0.8, cat: 'L' },
  conduit: { c: '#9C8A64', s: '#6E5E40', a: '#5EC9D9', p: 'gold', e: '#5EC9D9', ei: 0.4, cat: 'L' },
  end_portal_frame: { c: '#5E7B6A', s: '#DCDFA0', a: '#D6E0A3', p: 'gold', cat: 'X' },
  end_portal: { c: '#0A0A1A', s: '#1B2E3A', a: '#7AE0D0', p: 'ore', e: '#2A6A70', ei: 0.4, cat: 'X' },
  end_gateway: { c: '#0A0A1A', s: '#1B2E3A', a: '#7AE0D0', p: 'ore', e: '#2A6A70', ei: 0.4, cat: 'X' },
  nether_portal: { c: '#6A1FCF', s: '#3E0E8A', a: '#B37AF5', p: 'glow', o: 0.7, e: '#7A28D0', ei: 0.6, cat: 'X' },
  spawner: { c: '#263342', s: '#18212B', a: '#3E556E', p: 'gold', o: 0.85, cat: 'X' },
  trial_spawner: { c: '#3F3A35', s: '#2A2622', a: '#E58A24', p: 'gold', cat: 'X' },
  vault: { c: '#3E4448', s: '#2A2E31', a: '#E8A33C', p: 'gold', cat: 'X' },
  crafter: { c: '#6E6E6E', s: '#4E4E4E', a: '#C25E35', p: 'gold', cat: 'R' },
  heavy_core: { c: '#4A4F58', s: '#363A41', p: 'gold', a: '#626874', r: 0.4, m: 0.6, cat: 'L' },
  command_block: { c: '#B48C6F', s: '#8E6E57', a: '#D9D2C8', p: 'gold', cat: 'X' },
  repeating_command_block: { c: '#6C4FA0', s: '#523C7A', a: '#D9D2C8', p: 'gold', cat: 'X' },
  chain_command_block: { c: '#5F9A82', s: '#477563', a: '#D9D2C8', p: 'gold', cat: 'X' },
  structure_block: { c: '#5D4E5F', s: '#433845', a: '#BBA9BD', p: 'gold', cat: 'X' },
  jigsaw: { c: '#4F3E58', s: '#382B3F', a: '#AA94B5', p: 'gold', cat: 'X' },
  test_block: { c: '#5B5B66', s: '#41414A', a: '#9A9AAA', p: 'gold', cat: 'X' },
  test_instance_block: { c: '#5B5B66', s: '#41414A', a: '#9A9AAA', p: 'gold', cat: 'X' },
  barrier: { c: '#E23B3B', s: '#FFFFFF', p: 'glass', o: 0.3, cat: 'X' },
  light: { c: '#F6E58D', s: '#FFFFFF', p: 'glass', o: 0.3, cat: 'X' },
  structure_void: { c: '#D7D7FF', s: '#FFFFFF', p: 'glass', o: 0.3, cat: 'X' },
  dragon_egg: { c: '#120C1A', s: '#2A1A3A', a: '#5A2A7A', p: 'ore', cat: 'L' },
  sniffer_egg: { c: '#8B3D37', s: '#6B2C27', a: '#3E6E4A', p: 'ore', cat: 'N' },
  turtle_egg: { c: '#E5E1C5', s: '#C9C3A0', a: '#6E9E5A', p: 'ore', cat: 'N' },
  frogspawn: { c: '#6B5B4F', s: '#3B2E25', a: '#B8C8C0', p: 'ore', o: 0.85, cat: 'N' },
  dried_ghast: { c: '#CBC7C0', s: '#A9A49B', p: 'rough', cat: 'L' },
  creaking_heart: { c: '#4B3F3C', s: '#615A55', a: '#F07D22', p: 'log', cat: 'N' },
  cake: { c: '#F0E9E4', s: '#B8794A', a: '#C9302C', p: 'gold', cat: 'L' },
  candle_cake: { c: '#F0E9E4', s: '#B8794A', a: '#E9DFC8', p: 'gold', cat: 'L' },
  redstone_wire: { c: '#AA0F01', s: '#6E0A01', p: 'chain', cat: 'R' },
  tripwire: { c: '#D8D8D8', s: '#A8A8A8', p: 'chain', o: 0.8, cat: 'R' },
  tripwire_hook: { c: '#A17A46', s: '#8A8A8A', p: 'planks', cat: 'R' },
  lever: { c: '#7A7A7A', s: '#A17A46', p: 'smooth', cat: 'R' },
  repeater: { c: '#A39E9B', s: '#AA0F01', a: '#AA0F01', p: 'gold', cat: 'R' },
  comparator: { c: '#A39E9B', s: '#AA0F01', a: '#AA0F01', p: 'gold', cat: 'R' },
  daylight_detector: { c: '#BCA787', s: '#5B6A78', a: '#E6D9B8', p: 'gold', cat: 'R' },
  rail: { c: '#7D6E5A', s: '#9A9A9A', p: 'chain', cat: 'R' },
  powered_rail: { c: '#7D6E5A', s: '#E2B33C', a: '#AA0F01', p: 'chain', cat: 'R' },
  detector_rail: { c: '#7D6E5A', s: '#8A8A8A', a: '#AA0F01', p: 'chain', cat: 'R' },
  activator_rail: { c: '#7D6E5A', s: '#8A8A8A', a: '#AA0F01', p: 'chain', cat: 'R' },
  light_weighted_pressure_plate: { c: '#E2B33C', s: '#B88A22', p: 'smooth', m: 0.6, r: 0.3, cat: 'R' },
  heavy_weighted_pressure_plate: { c: '#C9C9C9', s: '#A8A8A8', p: 'smooth', m: 0.6, r: 0.3, cat: 'R' },
  iron_bars: { c: '#7E8288', s: '#5A5E64', p: 'chain', r: 0.35, m: 0.7, cat: 'L' },
  iron_door: { c: '#C9CCD0', s: '#9EA2A8', a: '#5A5E64', p: 'door', r: 0.35, m: 0.6, cat: 'S' },
  iron_trapdoor: { c: '#C9CCD0', s: '#9EA2A8', p: 'gold', a: '#5A5E64', r: 0.35, m: 0.6, cat: 'S' },
  iron_chain: { c: '#5A6577', s: '#3B4250', p: 'chain', r: 0.35, m: 0.75, cat: 'L' },
  end_rod: { c: '#F5EFE8', s: '#D8CFC5', p: 'smooth', e: '#FFF5E6', ei: 0.7, cat: 'L' },
  torch: { c: '#8B6438', s: '#FFC94A', a: '#FFE9A0', p: 'chain', e: '#FFB347', ei: 0.8, cat: 'L' },
  soul_torch: { c: '#8B6438', s: '#6CE0E8', a: '#B6F3F2', p: 'chain', e: '#5ED6E0', ei: 0.8, cat: 'L' },
  copper_torch: { c: '#8B6438', s: '#8FE07A', a: '#C9F2B8', p: 'chain', e: '#8FE07A', ei: 0.8, cat: 'L' },
  redstone_torch: { c: '#8B6438', s: '#E23B2A', a: '#FF7A5A', p: 'chain', e: '#E23B2A', ei: 0.6, cat: 'R' },
  lantern: { c: '#3F3A3A', s: '#1F1C1C', a: '#FFC94A', p: 'lantern', e: '#FFB347', ei: 0.8, cat: 'L' },
  soul_lantern: { c: '#3F3A3A', s: '#1F1C1C', a: '#6CE0E8', p: 'lantern', e: '#5ED6E0', ei: 0.8, cat: 'L' },
  campfire: { c: '#6B5330', s: '#F28A21', a: '#FFD24A', p: 'log', e: '#F28A21', ei: 0.6, cat: 'L' },
  soul_campfire: { c: '#6B5330', s: '#54C8CD', a: '#B6F3F2', p: 'log', e: '#54C8CD', ei: 0.6, cat: 'L' },
  glowstone: { c: '#F7C95A', s: '#C98A2B', a: '#FFF5C4', p: 'glow', e: '#FFBE42', ei: 0.65, cat: 'L' },
  sea_lantern: { c: '#D8E8E2', s: '#A9C8C0', a: '#FFFFFF', p: 'glow', e: '#CDEBE2', ei: 0.6, cat: 'L' },
  amethyst_block: { c: '#8E66C6', s: '#6E4FA8', a: '#C9A8F0', p: 'gem', cat: 'L' },
  gold_block: { c: '#F5CC3A', s: '#D9A81E', a: '#FFF0A0', p: 'gold', r: 0.3, m: 0.75, cat: 'L' },
  diamond_block: { c: '#62DBD5', s: '#3EB8B2', a: '#C8FFFB', p: 'gem', r: 0.3, cat: 'L' },
  emerald_block: { c: '#3ECF6E', s: '#24A853', a: '#B8FFD0', p: 'gem', r: 0.3, cat: 'L' },
  player_head: { c: '#7A5A3D', s: '#5A3F2A', p: 'smooth', cat: 'L' },
  zombie_head: { c: '#4E7F3A', s: '#3A622B', p: 'smooth', cat: 'L' },
  creeper_head: { c: '#5DAA49', s: '#2E2E2E', p: 'ore', a: '#1A1A1A', cat: 'L' },
  skeleton_skull: { c: '#D0D0D0', s: '#A8A8A8', p: 'smooth', cat: 'L' },
  wither_skeleton_skull: { c: '#2C2C2C', s: '#1A1A1A', p: 'smooth', cat: 'L' },
  dragon_head: { c: '#1C1C1C', s: '#3A2A4A', p: 'smooth', cat: 'L' },
  piglin_head: { c: '#E0A5A0', s: '#C28580', p: 'smooth', cat: 'L' },
  resin_clump: { c: '#D9631F', s: '#B04E18', p: 'rough', cat: 'N' },
  terracotta: { c: '#985E43', p: 'smooth', r: 0.8, cat: 'T' },
  purpur_block: { c: '#B589B8', s: '#9C70A0', p: 'bricks', cat: 'T' },
  shulker_box: { c: '#8B5F8B', s: '#6E4A6E', a: '#A97CA9', p: 'gold', r: 0.6, cat: 'R' },
  candle: { c: '#E8D8B0', s: '#C9B98E', p: 'smooth', e: '#FFB347', ei: 0.5, cat: 'L' },
  potted_azalea_bush: { c: '#5F7D2E', s: '#7A4232', a: '#7C9A3A', p: 'plant', cat: 'L' },
  potted_flowering_azalea_bush: { c: '#5F7D2E', s: '#7A4232', a: '#CE7FBE', p: 'plant', cat: 'L' },
};

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

function shapeOf(id: string, b: SourceBlock): Shape {
  if (/(^|_)stairs$/.test(id)) return 'stairs';
  if (/_slab$/.test(id)) return 'slab';
  if (/_wall$/.test(id)) return 'pillar';
  if (/_fence_gate$/.test(id)) return 'gate';
  if (/_fence$/.test(id)) return 'fence';
  if (/_trapdoor$/.test(id)) return 'trapdoor';
  if (/_door$/.test(id)) return 'door';
  if (/(_pane|_bars)$/.test(id)) return 'pane';
  if (/_carpet$|pressure_plate$|^snow$|(^|_)rail$|^redstone_wire$|^tripwire$|^lily_pad$|_petals$|^wildflowers$|^leaf_litter$|^sculk_vein$|^glow_lichen$|^resin_clump$|^frogspawn$|^repeater$|^comparator$|^daylight_detector$|^end_portal$/.test(id)) return 'carpet';
  if (/torch$/.test(id)) return 'torch';
  if (/lantern$/.test(id) && id !== 'sea_lantern' && id !== 'jack_o_lantern') return 'lantern';
  if (/(_chain|^end_rod|lightning_rod|^pointed_dripstone|^bamboo)$/.test(id)) return 'rod';
  if (/^potted_|^flower_pot$/.test(id)) return 'pot';
  if (/_head$|_skull$|^dragon_egg$|^sniffer_egg$|^dried_ghast$|^heavy_core$|_golem_statue$|^conduit$|^decorated_pot$/.test(id)) return 'head';
  if (/_button$|^lever$|^tripwire_hook$|amethyst_bud$|^amethyst_cluster$|(^|_)candle$|^sea_pickle$|^turtle_egg$|^brewing_stand$/.test(id)) return 'small';
  if (/^bell$/.test(id)) return 'lantern';
  if (/_bed$|(^|_)cake$|^campfire$|^soul_campfire$|^stonecutter$|^enchanting_table$|^sculk_sensor$|^calibrated_sculk_sensor$|^sculk_shrieker$/.test(id)) return 'slab';
  if (/_sign$|_banner$|_shelf$|^ladder$|^vine$|^nether_portal$|_wall_fan$/.test(id)) return 'panel';
  if (/^cactus$|^chorus_plant$|^big_dripleaf_stem$/.test(id)) return 'pillar';
  if (id === 'pink_petals') return 'flower';
  if (b.empty && !/^(water|lava|bubble_column|light|structure_void|end_gateway|powder_snow|moving_piston)$/.test(id)) return 'plant';
  return 'cube';
}

// ---------------------------------------------------------------------------
// Looks
// ---------------------------------------------------------------------------

const DYE_RE = new RegExp(`^(${DYES.join('|')})_(wool|carpet|bed|banner|wall_banner|concrete|concrete_powder|terracotta|glazed_terracotta|stained_glass|stained_glass_pane|shulker_box|candle|candle_cake)$`);

function dyeLook(dye: Dye, kind: string): Look {
  switch (kind) {
    case 'wool':
    case 'carpet':
    case 'bed':
    case 'banner':
    case 'wall_banner':
      return { c: WOOL[dye], p: 'wool', r: 0.95, cat: 'W' };
    case 'concrete':
      return { c: CONCRETE[dye], p: 'smooth', r: 0.72, cat: 'T' };
    case 'concrete_powder':
      return { c: shade(CONCRETE[dye], 0.12), p: 'rough', r: 0.9, cat: 'T' };
    case 'terracotta':
      return { c: TERRACOTTA[dye], p: 'smooth', r: 0.8, cat: 'T' };
    case 'glazed_terracotta':
      return { c: CONCRETE[dye], s: shade(CONCRETE[dye], -0.25), a: shade(CONCRETE[dye], 0.35), p: 'copper', r: 0.4, cat: 'T' };
    case 'stained_glass':
    case 'stained_glass_pane':
      return { c: WOOL[dye], s: shade(WOOL[dye], 0.35), p: 'glass', o: 0.55, r: 0.12, cat: 'G' };
    case 'shulker_box':
      return { c: shade(WOOL[dye], -0.08), s: shade(WOOL[dye], -0.3), a: shade(WOOL[dye], 0.25), p: 'gold', r: 0.6, cat: 'R' };
    case 'candle':
      return { c: WOOL[dye], s: shade(WOOL[dye], -0.2), p: 'smooth', e: '#FFB347', ei: 0.5, cat: 'L' };
    case 'candle_cake':
      return { c: '#F0E9E4', s: '#B8794A', a: WOOL[dye], p: 'gold', cat: 'L' };
  }
  throw new Error(kind);
}

function woodLook(stripped: boolean, wood: string, part: string): Look | null {
  const w = WOODS[wood];
  const planks: Look = { c: w.planks, s: shade(w.planks, -0.16), p: 'planks', r: 0.7, cat: 'S' };
  switch (part) {
    case 'planks':
    case 'stairs':
    case 'slab':
    case 'fence':
    case 'fence_gate':
    case 'trapdoor':
    case 'shelf':
    case 'mosaic':
    case 'mosaic_stairs':
    case 'mosaic_slab':
      return part.startsWith('mosaic') ? { ...planks, p: 'bricks' } : planks;
    case 'door':
      return { ...planks, p: 'door', a: '#3B3B3B' };
    case 'sign':
    case 'wall_sign':
    case 'hanging_sign':
    case 'wall_hanging_sign':
      return { ...planks, cat: 'L' };
    case 'button':
    case 'pressure_plate':
      return { ...planks, cat: 'R' };
    case 'log':
    case 'wood':
    case 'stem':
    case 'hyphae':
    case 'block':
      return stripped
        ? { c: shade(w.planks, 0.05), s: shade(w.planks, -0.12), p: 'log', r: 0.75, cat: 'S' }
        : { c: w.bark, s: shade(w.bark, -0.22), a: w.barkAcc, p: 'log', r: 0.85, cat: 'S' };
    case 'leaves':
      if (!w.leaves) return null;
      return { c: w.leaves, s: shade(w.leaves, -0.2), a: w.leavesAcc ?? shade(w.leaves, 0.15), p: 'leaves', r: 0.85, cat: 'N' };
    case 'sapling':
      return { c: w.leaves ?? '#5E9A3A', s: w.bark, p: 'plant', cat: 'N' };
  }
  return null;
}

function copperLook(id: string): Look | null {
  const m = id.match(/^(?:waxed_)?(?:(exposed|weathered|oxidized)_)?(copper_block|copper|cut_copper(?:_stairs|_slab)?|chiseled_copper|copper_(?:door|trapdoor|grate|bulb|chest|golem_statue|bars|chain|lantern)|lightning_rod)$/);
  if (!m) return null;
  const c = COPPER_STAGES[m[1] ?? ''];
  const part = m[2];
  const base: Look = { c, s: shade(c, -0.2), a: shade(c, 0.2), p: 'copper', r: 0.45, m: 0.35, cat: 'T' };
  if (part === 'copper_grate') return { ...base, p: 'chain', o: 0.9 };
  if (part === 'copper_bulb') return { ...base, p: 'lantern', a: '#FFD98A', e: '#F7B955', ei: 0.4, cat: 'L' };
  if (part === 'copper_lantern') return { c: '#3F3A3A', s: c, a: '#8FE07A', p: 'lantern', e: '#8FE07A', ei: 0.8, cat: 'L' };
  if (part === 'copper_chest') return { ...base, p: 'lantern', cat: 'R' };
  if (part === 'copper_golem_statue') return { ...base, p: 'smooth', cat: 'L' };
  if (part === 'copper_bars' || part === 'copper_chain') return { ...base, p: 'chain', cat: 'L' };
  if (part === 'lightning_rod') return { ...base, p: 'smooth', cat: 'R' };
  if (part === 'copper_door') return { ...base, p: 'door' };
  if (part === 'chiseled_copper') return { ...base, p: 'gold' };
  return base;
}

function stoneBase(id: string): string | null {
  const base = id
    .replace(/^infested_/, '')
    .replace(/_(stairs|slab|wall|button|pressure_plate|fence)$/, '');
  if (STONES[base]) return base;
  if (STONES[`${base}s`]) return `${base}s`;
  if (base === 'smooth_stone_slab') return 'smooth_stone';
  return null;
}

function lookOf(b: SourceBlock, shape: Shape): Look {
  const id = b.id;
  if (ONE_OFFS[id]) return ONE_OFFS[id];

  const dye = id.match(DYE_RE);
  if (dye) return dyeLook(dye[1] as Dye, dye[2]);

  const ore = id.match(/^(deepslate_|nether_)?(coal|iron|copper|gold|redstone|emerald|lapis|diamond|quartz)_ore$/);
  if (ore) {
    const ground = ore[1] === 'deepslate_' ? '#505055' : ore[1] === 'nether_' ? '#6E3434' : '#7E7E7E';
    return { c: ground, a: ore[2] === 'quartz' ? '#ECE6DE' : ORES[ore[2]], p: 'ore', cat: 'N' };
  }

  const copper = copperLook(id);
  if (copper) return copper;

  const coral = id.match(/^(dead_)?(tube|brain|bubble|fire|horn)_coral(_block|_fan|_wall_fan)?$/);
  if (coral) {
    const c = coral[1] ? '#857D78' : CORALS[coral[2]];
    return coral[3] === '_block'
      ? { c, s: shade(c, -0.2), a: shade(c, 0.2), p: 'ore', cat: 'N' }
      : { c, s: shade(c, -0.25), a: shade(c, 0.25), p: 'plant', cat: 'N' };
  }

  const plain = id.replace(/^potted_/, '');
  const wood = plain.match(WOOD_RE);
  if (wood) {
    const look = woodLook(Boolean(wood[1]), wood[2], wood[3]);
    if (look) return id.startsWith('potted_') ? { ...look, s: '#7A4232', cat: 'L' } : look;
  }
  if (id === 'bamboo_block') return woodLook(false, 'bamboo', 'block')!;
  if (id === 'stripped_bamboo_block') return woodLook(true, 'bamboo', 'block')!;
  if (/^(azalea|flowering_azalea)_leaves$/.test(id))
    return { c: '#5A7A2D', s: '#46601F', a: id.startsWith('flowering') ? '#CE7FBE' : '#6E8E3A', p: 'leaves', cat: 'N' };
  if (/^mangrove_roots$|^muddy_mangrove_roots$/.test(id))
    return { c: id.startsWith('muddy') ? '#463C38' : '#4A3B2C', s: '#3B2E22', p: 'log', cat: 'N' };

  if (FLOWERS[plain]) {
    const stem = FLOWER_STEM[plain] ?? '#5E9A3A';
    return { c: stem, s: shade(stem, -0.2), a: FLOWERS[plain], p: 'plant', cat: id.startsWith('potted_') ? 'L' : 'N' };
  }
  if (PLANTS[plain]) {
    const [c, a] = PLANTS[plain];
    const fire = plain === 'fire' || plain === 'soul_fire';
    return { c, s: shade(c, -0.2), a: a ?? shade(c, 0.2), p: 'plant', cat: fire ? 'L' : id.startsWith('potted_') ? 'L' : 'N', ...(fire ? { e: c, ei: 0.8 } : {}), ...(plain === 'sea_pickle' ? { e: '#C8E07A', ei: 0.3 } : {}) };
  }
  if (id === 'potted_cactus') return { ...ONE_OFFS.cactus, cat: 'L' };
  if (id === 'potted_bamboo') return { ...ONE_OFFS.bamboo, cat: 'L' };
  if (/_(wall_)?(head|skull)$/.test(id)) {
    const head = ONE_OFFS[id.replace('_wall_', '_')];
    if (head) return head;
  }
  if (/torch$/.test(id)) {
    const t = ONE_OFFS[id.replace('_wall_torch', '_torch').replace(/^wall_torch$/, 'torch')];
    if (t) return t;
  }
  if (/_(stairs|slab)$/.test(id) && id.startsWith('smooth_quartz')) return STONES.smooth_quartz;

  const stone = stoneBase(id);
  if (stone) {
    const look = STONES[stone];
    return { ...look, cat: look.cat ?? 'S' };
  }

  if (/_button$/.test(id)) return { c: '#7E7E7E', p: 'smooth', cat: 'R' };
  if (/pressure_plate$/.test(id)) return { c: '#7E7E7E', p: 'smooth', cat: 'R' };

  // Anything left: a plain block in a neutral colour.
  console.warn(`No look rule for ${id}; using the default.`);
  if (shape === 'plant') return { c: '#5E9A3A', p: 'plant', cat: 'N' };
  return { c: '#8A8A8A', p: 'rough', cat: b.light ? 'L' : 'R' };
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

const SKIP = new Set(['air', 'cave_air', 'void_air']);
const rows: string[] = [];
const counts: Record<string, number> = {};
for (const b of src.blocks) {
  if (SKIP.has(b.id)) continue;
  const shape = shapeOf(b.id, b);
  const look = lookOf(b, shape);
  const cat = look.cat ?? 'S';
  counts[cat] = (counts[cat] ?? 0) + 1;
  const glow = look.e ?? (b.light && b.light >= 10 ? shade(look.c, 0.3) : undefined);
  const glowIntensity = look.ei ?? (glow && !look.e ? Math.min(0.8, b.light! / 20) : undefined);
  rows.push(
    [
      b.id,
      b.name,
      cat,
      shape,
      look.p ?? 'smooth',
      look.c,
      look.s ?? shade(look.c, -0.14),
      look.a ?? '',
      look.r ?? 0.75,
      look.m ?? 0,
      look.o ?? '',
      glow ?? '',
      glowIntensity !== undefined ? Number(glowIntensity.toFixed(2)) : '',
      b.bedrock ?? '',
    ]
      .join('|')
      .replace(/\|+$/, '')
  );
}

const out = fileURLToPath(new URL('../../src/data/minecraftBlocks.gen.ts', import.meta.url));
writeFileSync(
  out,
  `// Generated by scripts/blocks/gen-blocks.ts from Minecraft Java ${src.java} and Bedrock ${src.bedrock}
// (block ids and names: PrismarineJS minecraft-data, MIT). Don't edit by hand: change the rules there.
//
// One block per line: id|name|category|shape|pattern|colour|second colour|accent|roughness|metalness|opacity|glow|glow strength|bedrock id
// Categories: S structure, T trim and colour, G glass, W wool, L light and detail, N garden, R redstone and tools, X technical.

export const MINECRAFT_VERSIONS = { java: '${src.java}', bedrock: '${src.bedrock}' } as const;

export const MINECRAFT_BLOCK_ROWS = \`
${rows.join('\n')}
\`;
`
);
console.log(`${rows.length} blocks → ${out}`, counts);
