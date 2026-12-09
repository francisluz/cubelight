import { MINECRAFT_BLOCK_ROWS } from './minecraftBlocks.gen';

export type BlockCategory =
  | 'Structure'
  | 'Pastel Trim'
  | 'Glass'
  | 'Rainbow Wool'
  | 'Treasure & Light'
  | 'Garden'
  | 'Redstone & Tools'
  | 'Technical';

export type BlockShape =
  | 'cube'
  | 'slab'
  | 'pillar'
  | 'pane'
  | 'lantern'
  | 'rod'
  | 'flower'
  | 'fish'
  | 'door'
  | 'stairs'
  | 'fence'
  | 'gate'
  | 'panel'
  | 'trapdoor'
  | 'carpet'
  | 'torch'
  | 'small'
  | 'head'
  | 'pot'
  | 'plant';

export interface VanillaBlockDef {
  id: string;
  name: string;
  mcId: string;
  category: BlockCategory;
  color: string;
  secondaryColor?: string;
  accentColor?: string;
  pattern:
    | 'smooth'
    | 'bricks'
    | 'planks'
    | 'wool'
    | 'glass'
    | 'gem'
    | 'gold'
    | 'copper'
    | 'glow'
    | 'leaves'
    | 'grass'
    | 'log'
    | 'lantern'
    | 'chain'
    | 'candle'
    | 'flower'
    | 'wall'
    | 'fish'
    | 'bookshelf'
    | 'door'
    | 'rough'
    | 'ore'
    | 'plant';
  roughness: number;
  metalness: number;
  transparent?: boolean;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
  shape?: BlockShape;
  obtainTip: string;
  /** Bedrock Edition's id, where it differs from Java's. */
  bedrock?: string;
  /** From Minecraft's full block list (src/data/minecraftBlocks.gen.ts), not hand-made. */
  generated?: boolean;
  /** Added at run time for a block a file named that has no picture of its own. */
  extra?: boolean;
  /** For an extra block: the block it's drawn like. */
  like?: string;
}

export const VANILLA_BLOCKS: Record<string, VanillaBlockDef> = {
  smooth_quartz: {
    id: 'smooth_quartz',
    name: 'Smooth Quartz Block',
    mcId: 'minecraft:smooth_quartz',
    category: 'Structure',
    color: '#EFEBE3',
    secondaryColor: '#E3DDD2',
    pattern: 'smooth',
    roughness: 0.45,
    metalness: 0.05,
    obtainTip: 'Smelt Block of Quartz in a Furnace (or trade with Master Mason villagers).',
  },
  white_concrete: {
    id: 'white_concrete',
    name: 'White Concrete',
    mcId: 'minecraft:white_concrete',
    category: 'Structure',
    color: '#D8DDE0',
    secondaryColor: '#CFD5D9',
    pattern: 'smooth',
    roughness: 0.72,
    metalness: 0.0,
    obtainTip: 'Pour water onto White Concrete Powder (4 Sand + 4 Gravel + 1 White Dye).',
  },
  stone_bricks: {
    id: 'stone_bricks',
    name: 'Stone Bricks',
    mcId: 'minecraft:stone_bricks',
    category: 'Structure',
    color: '#8D9299',
    secondaryColor: '#72777E',
    pattern: 'bricks',
    roughness: 0.8,
    metalness: 0.0,
    obtainTip: 'Craft 4 Stone blocks in a 2×2 grid (or use a Stonecutter).',
  },
  diorite_wall: {
    id: 'diorite_wall',
    name: 'Diorite Wall',
    mcId: 'minecraft:diorite_wall',
    category: 'Structure',
    color: '#E0E2E5',
    secondaryColor: '#C5C8CE',
    pattern: 'wall',
    roughness: 0.7,
    metalness: 0.0,
    shape: 'pillar',
    obtainTip: '6 Diorite in crafting table (Vanilla replacement for non-existent Quartz Walls).',
  },
  pink_terracotta: {
    id: 'pink_terracotta',
    name: 'Pink Terracotta',
    mcId: 'minecraft:pink_terracotta',
    category: 'Pastel Trim',
    color: '#B56B76',
    secondaryColor: '#A15965',
    pattern: 'smooth',
    roughness: 0.78,
    metalness: 0.0,
    obtainTip: 'Surround 1 Pink Dye with 8 Terracotta blocks in a crafting table.',
  },
  cherry_planks: {
    id: 'cherry_planks',
    name: 'Cherry Planks / Stairs',
    mcId: 'minecraft:cherry_planks',
    category: 'Pastel Trim',
    color: '#E9B5C2',
    secondaryColor: '#D699A8',
    pattern: 'planks',
    roughness: 0.68,
    metalness: 0.0,
    obtainTip: 'Craft from Cherry Logs found in Cherry Grove biomes (Vanilla pastel pink stairs!).',
  },
  purpur_block: {
    id: 'purpur_block',
    name: 'Purpur Block / Stairs',
    mcId: 'minecraft:purpur_block',
    category: 'Pastel Trim',
    color: '#B589B8',
    secondaryColor: '#9C70A0',
    pattern: 'bricks',
    roughness: 0.55,
    metalness: 0.05,
    obtainTip: 'Craft from Popped Chorus Fruit (or use Cherry Stairs if staying in the Overworld).',
  },
  pink_concrete: {
    id: 'pink_concrete',
    name: 'Pink Concrete',
    mcId: 'minecraft:pink_concrete',
    category: 'Pastel Trim',
    color: '#DF73A5',
    secondaryColor: '#CE6293',
    pattern: 'smooth',
    roughness: 0.7,
    metalness: 0.0,
    obtainTip: 'Harden Pink Concrete Powder in water for bright pastel accents.',
  },
  light_blue_concrete: {
    id: 'light_blue_concrete',
    name: 'Light Blue Concrete',
    mcId: 'minecraft:light_blue_concrete',
    category: 'Pastel Trim',
    color: '#3AB3DA',
    secondaryColor: '#2B9EC4',
    pattern: 'smooth',
    roughness: 0.7,
    metalness: 0.0,
    obtainTip: 'Harden Light Blue Concrete Powder in water (pair with Prismarine Slabs/Stairs).',
  },
  oxidized_copper: {
    id: 'oxidized_copper',
    name: 'Oxidized Cut Copper',
    mcId: 'minecraft:oxidized_cut_copper',
    category: 'Pastel Trim',
    color: '#52A892',
    secondaryColor: '#3E8F7B',
    accentColor: '#6CC4AC',
    pattern: 'copper',
    roughness: 0.45,
    metalness: 0.35,
    obtainTip: 'Oxidize Cut Copper blocks/stairs/slabs & Wax with Honeycomb so they stay turquoise!',
  },
  prismarine_bricks: {
    id: 'prismarine_bricks',
    name: 'Prismarine Bricks / Stairs',
    mcId: 'minecraft:prismarine_bricks',
    category: 'Pastel Trim',
    color: '#5EA89E',
    secondaryColor: '#488B83',
    pattern: 'bricks',
    roughness: 0.52,
    metalness: 0.1,
    obtainTip: 'Craft 9 Prismarine Shards (great Vanilla aqua stairs, slabs, and walls).',
  },
  birch_planks: {
    id: 'birch_planks',
    name: 'Birch Planks / Doors',
    mcId: 'minecraft:birch_planks',
    category: 'Pastel Trim',
    color: '#DEC98A',
    secondaryColor: '#CBB473',
    pattern: 'planks',
    roughness: 0.7,
    metalness: 0.0,
    obtainTip: 'Craft from Birch Logs for bright sunny pews and double entrance doors.',
  },
  gold_block: {
    id: 'gold_block',
    name: 'Block of Gold',
    mcId: 'minecraft:gold_block',
    category: 'Treasure & Light',
    color: '#F8D038',
    secondaryColor: '#E5A81B',
    accentColor: '#FFF2A6',
    pattern: 'gold',
    roughness: 0.22,
    metalness: 0.82,
    obtainTip: 'Craft 9 Gold Ingots in a crafting table.',
  },
  diamond_block: {
    id: 'diamond_block',
    name: 'Block of Diamond',
    mcId: 'minecraft:diamond_block',
    category: 'Treasure & Light',
    color: '#58E4E0',
    secondaryColor: '#35C4C6',
    accentColor: '#B5FFF9',
    pattern: 'gem',
    roughness: 0.18,
    metalness: 0.45,
    obtainTip: '9 Diamonds (for the Gem Altar treasure core!).',
  },
  emerald_block: {
    id: 'emerald_block',
    name: 'Block of Emerald',
    mcId: 'minecraft:emerald_block',
    category: 'Treasure & Light',
    color: '#2ED36A',
    secondaryColor: '#19A84F',
    accentColor: '#9AFFBD',
    pattern: 'gem',
    roughness: 0.22,
    metalness: 0.4,
    obtainTip: '9 Emeralds (trade with villagers or mine in mountains for the Gem Altar).',
  },
  glowstone: {
    id: 'glowstone',
    name: 'Glowstone',
    mcId: 'minecraft:glowstone',
    category: 'Treasure & Light',
    color: '#F7C95A',
    secondaryColor: '#C98A2B',
    accentColor: '#FFF5C4',
    pattern: 'glow',
    roughness: 0.35,
    metalness: 0.05,
    emissive: '#FFBE42',
    emissiveIntensity: 0.65,
    obtainTip: '4 Glowstone Dust from the Nether or Cleric villager trades.',
  },
  lantern: {
    id: 'lantern',
    name: 'Lantern',
    mcId: 'minecraft:lantern',
    category: 'Treasure & Light',
    color: '#FFA93A',
    secondaryColor: '#48505C',
    accentColor: '#FFE599',
    pattern: 'lantern',
    roughness: 0.4,
    metalness: 0.5,
    emissive: '#FF9D24',
    emissiveIntensity: 0.75,
    shape: 'lantern',
    obtainTip: '1 Torch surrounded by 8 Iron Nuggets (hangs cleanly under canopies & chandeliers).',
  },
  chain: {
    id: 'chain',
    name: 'Chain',
    mcId: 'minecraft:iron_chain',
    category: 'Treasure & Light',
    color: '#5A6577',
    secondaryColor: '#3B4250',
    pattern: 'chain',
    roughness: 0.35,
    metalness: 0.75,
    shape: 'rod',
    obtainTip: '1 Iron Ingot + 2 Iron Nuggets vertically in crafting table.',
  },
  end_rod: {
    id: 'end_rod',
    name: 'End Rod',
    mcId: 'minecraft:end_rod',
    category: 'Treasure & Light',
    color: '#FFF9EC',
    secondaryColor: '#D6C6B2',
    pattern: 'smooth',
    roughness: 0.25,
    metalness: 0.15,
    emissive: '#FFF4CC',
    emissiveIntensity: 0.7,
    shape: 'rod',
    obtainTip: '1 Blaze Rod + 1 Popped Chorus Fruit (or use Lightning Rods in Overworld-only Survival).',
  },
  candle: {
    id: 'candle',
    name: 'Colorful Candles',
    mcId: 'minecraft:pink_candle',
    category: 'Treasure & Light',
    color: '#FF7FB4',
    secondaryColor: '#FFE066',
    pattern: 'candle',
    roughness: 0.55,
    metalness: 0.0,
    emissive: '#FFB347',
    emissiveIntensity: 0.6,
    shape: 'lantern',
    obtainTip: '1 Honeycomb + 1 String + Dye (stack up to 4 per block on top of the Gem Altar!).',
  },
  red_wool: {
    id: 'red_wool',
    name: 'Red Wool',
    mcId: 'minecraft:red_wool',
    category: 'Rainbow Wool',
    color: '#D63D38',
    secondaryColor: '#B82D29',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Red Dye (Poppies or Rose Bushes).',
  },
  orange_wool: {
    id: 'orange_wool',
    name: 'Orange Wool',
    mcId: 'minecraft:orange_wool',
    category: 'Rainbow Wool',
    color: '#F28123',
    secondaryColor: '#D46B17',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Orange Dye (Red + Yellow Dye or Orange Tulips).',
  },
  yellow_wool: {
    id: 'yellow_wool',
    name: 'Yellow Wool',
    mcId: 'minecraft:yellow_wool',
    category: 'Rainbow Wool',
    color: '#F6CC32',
    secondaryColor: '#DCB01E',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Yellow Dye (Dandelions or Sunflowers).',
  },
  lime_wool: {
    id: 'lime_wool',
    name: 'Lime Wool',
    mcId: 'minecraft:lime_wool',
    category: 'Rainbow Wool',
    color: '#79C928',
    secondaryColor: '#63AD1C',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Lime Dye (Green + White Dye or smelted Sea Pickles).',
  },
  light_blue_wool: {
    id: 'light_blue_wool',
    name: 'Light Blue Wool',
    mcId: 'minecraft:light_blue_wool',
    category: 'Rainbow Wool',
    color: '#4BB8E8',
    secondaryColor: '#379BC9',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Light Blue Dye (Blue Orchids or Blue + White Dye).',
  },
  purple_wool: {
    id: 'purple_wool',
    name: 'Purple Wool',
    mcId: 'minecraft:purple_wool',
    category: 'Rainbow Wool',
    color: '#9348C9',
    secondaryColor: '#7A35AD',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Purple Dye (Red + Blue Dye).',
  },
  pink_wool: {
    id: 'pink_wool',
    name: 'Pink Wool',
    mcId: 'minecraft:pink_wool',
    category: 'Rainbow Wool',
    color: '#F18CB6',
    secondaryColor: '#DA729D',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Dye White Wool with Pink Dye (Pink Petals, Peonies, or Red + White Dye).',
  },
  yellow_glass: {
    id: 'yellow_glass',
    name: 'Yellow Stained Glass',
    mcId: 'minecraft:yellow_stained_glass',
    category: 'Glass',
    color: '#F9DC4A',
    secondaryColor: '#FFF3A3',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: '8 Glass surrounding 1 Yellow Dye (use Panes for recessed lancet windows).',
  },
  pink_glass: {
    id: 'pink_glass',
    name: 'Pink Stained Glass',
    mcId: 'minecraft:pink_stained_glass',
    category: 'Glass',
    color: '#F488B8',
    secondaryColor: '#FFC2DC',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: '8 Glass surrounding 1 Pink Dye.',
  },
  light_blue_glass: {
    id: 'light_blue_glass',
    name: 'Light Blue Stained Glass',
    mcId: 'minecraft:light_blue_stained_glass',
    category: 'Glass',
    color: '#58C4F6',
    secondaryColor: '#B5E8FF',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: '8 Glass surrounding 1 Light Blue Dye.',
  },
  lime_glass: {
    id: 'lime_glass',
    name: 'Lime Stained Glass',
    mcId: 'minecraft:lime_stained_glass',
    category: 'Glass',
    color: '#84DB3B',
    secondaryColor: '#C5F59A',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: '8 Glass surrounding 1 Lime Dye.',
  },
  orange_glass: {
    id: 'orange_glass',
    name: 'Orange Stained Glass',
    mcId: 'minecraft:orange_stained_glass',
    category: 'Glass',
    color: '#F79332',
    secondaryColor: '#FFD19E',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: '8 Glass surrounding 1 Orange Dye.',
  },
  purple_glass: {
    id: 'purple_glass',
    name: 'Purple Stained Glass',
    mcId: 'minecraft:purple_stained_glass',
    category: 'Glass',
    color: '#A75DE0',
    secondaryColor: '#DCB8FA',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: '8 Glass surrounding 1 Purple Dye.',
  },
  grass_block: {
    id: 'grass_block',
    name: 'Grass Block',
    mcId: 'minecraft:grass_block',
    category: 'Garden',
    color: '#6BB34B',
    secondaryColor: '#589B3B',
    accentColor: '#8B6244',
    pattern: 'grass',
    roughness: 0.9,
    metalness: 0.0,
    obtainTip: 'Mine it with a Silk Touch tool, or let grass spread onto dirt placed next to grass.',
  },
  oak_log: {
    id: 'oak_log',
    name: 'Oak & Cherry Logs',
    mcId: 'minecraft:oak_log',
    category: 'Garden',
    color: '#7A5B3E',
    secondaryColor: '#5E442C',
    pattern: 'log',
    roughness: 0.88,
    metalness: 0.0,
    obtainTip: 'Grow Oak & Cherry Saplings in the courtyard corners.',
  },
  oak_leaves: {
    id: 'oak_leaves',
    name: 'Oak Leaves',
    mcId: 'minecraft:oak_leaves',
    category: 'Garden',
    color: '#4F9E35',
    secondaryColor: '#3A7D25',
    pattern: 'leaves',
    roughness: 0.85,
    metalness: 0.0,
    obtainTip: 'Grows naturally from Oak Saplings (or shear for custom hedges).',
  },
  cherry_leaves: {
    id: 'cherry_leaves',
    name: 'Cherry Leaves',
    mcId: 'minecraft:cherry_leaves',
    category: 'Garden',
    color: '#F6B2CE',
    secondaryColor: '#E38EB2',
    accentColor: '#FFD9E8',
    pattern: 'leaves',
    roughness: 0.82,
    metalness: 0.0,
    obtainTip: 'Grows from Cherry Saplings — drops animated falling pink petals in Vanilla!',
  },
  flower_patch: {
    id: 'flower_patch',
    name: 'Flowers & Pink Petals',
    mcId: 'minecraft:pink_petals',
    category: 'Garden',
    color: '#FF7DB8',
    secondaryColor: '#FFE047',
    accentColor: '#4EC2FF',
    pattern: 'flower',
    roughness: 0.85,
    metalness: 0.0,
    shape: 'flower',
    obtainTip: 'Mix Pink Petals, Dandelions, Poppies, Blue Orchids, and Sweet Berry Bushes.',
  },
  oak_planks: {
    id: 'oak_planks',
    name: 'Oak Planks / Stairs',
    mcId: 'minecraft:oak_planks',
    category: 'Structure',
    color: '#B8945F',
    secondaryColor: '#9E7B48',
    pattern: 'planks',
    roughness: 0.72,
    metalness: 0.0,
    obtainTip: 'Craft 1 Oak Log into 4 Oak Planks (great for warm floors, bridges, and piers).',
  },
  spruce_planks: {
    id: 'spruce_planks',
    name: 'Spruce Planks / Stairs',
    mcId: 'minecraft:spruce_planks',
    category: 'Structure',
    color: '#7A5835',
    secondaryColor: '#614426',
    pattern: 'planks',
    roughness: 0.75,
    metalness: 0.0,
    obtainTip: 'Craft from Spruce Logs for dark timber trim, rafters, and dock pilings.',
  },
  cobblestone: {
    id: 'cobblestone',
    name: 'Cobblestone',
    mcId: 'minecraft:cobblestone',
    category: 'Structure',
    color: '#7F848A',
    secondaryColor: '#61666C',
    pattern: 'bricks',
    roughness: 0.88,
    metalness: 0.0,
    obtainTip: 'Mine Stone with any pickaxe for coastal cliffs, foundations, and walls.',
  },
  red_concrete: {
    id: 'red_concrete',
    name: 'Red Concrete',
    mcId: 'minecraft:red_concrete',
    category: 'Pastel Trim',
    color: '#B8332E',
    secondaryColor: '#9B2723',
    pattern: 'smooth',
    roughness: 0.7,
    metalness: 0.0,
    obtainTip: 'Harden Red Concrete Powder in water for crisp lighthouse stripes.',
  },
  white_wool: {
    id: 'white_wool',
    name: 'White Wool',
    mcId: 'minecraft:white_wool',
    category: 'Rainbow Wool',
    color: '#ECEFF2',
    secondaryColor: '#D9DFE6',
    pattern: 'wool',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Shear Sheep or craft 4 String in a 2×2 grid.',
  },
  clear_glass: {
    id: 'clear_glass',
    name: 'Glass / Glass Pane',
    mcId: 'minecraft:glass',
    category: 'Glass',
    color: '#CBE9F8',
    secondaryColor: '#FFFFFF',
    pattern: 'glass',
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.52,
    obtainTip: 'Smelt Sand in a Furnace for crystal-clear lighthouse and lookout windows.',
  },
  water_block: {
    id: 'water_block',
    name: 'Water Source',
    mcId: 'minecraft:water',
    category: 'Garden',
    color: '#3A8CE0',
    secondaryColor: '#5DA8F2',
    pattern: 'smooth',
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.72,
    obtainTip: 'Place with a Water Bucket (two adjacent sources make an infinite water pool).',
  },
  sand_block: {
    id: 'sand_block',
    name: 'Sand / Sandstone',
    mcId: 'minecraft:sand',
    category: 'Garden',
    color: '#E6D6A4',
    secondaryColor: '#D4C18B',
    pattern: 'wool',
    roughness: 0.88,
    metalness: 0.0,
    obtainTip: 'Collect along beaches or craft 4 Sand into Smooth Sandstone.',
  },
  light_gray_concrete: {
    id: 'light_gray_concrete',
    name: 'Light Gray Concrete',
    mcId: 'minecraft:light_gray_concrete',
    category: 'Structure',
    color: '#9DA3A6',
    secondaryColor: '#8B9195',
    pattern: 'smooth',
    roughness: 0.62,
    metalness: 0.02,
    obtainTip: 'Harden Light Gray Concrete Powder in water for crisp architectural poured-concrete decks.',
  },
  gray_concrete: {
    id: 'gray_concrete',
    name: 'Gray Concrete',
    mcId: 'minecraft:gray_concrete',
    category: 'Structure',
    color: '#4B5258',
    secondaryColor: '#3E4449',
    pattern: 'smooth',
    roughness: 0.65,
    metalness: 0.02,
    obtainTip: 'Harden Gray Concrete Powder in water for dark cantilevered deck fascia, coping, and pergola pillars.',
  },
  polished_deepslate: {
    id: 'polished_deepslate',
    name: 'Polished Deepslate',
    mcId: 'minecraft:polished_deepslate',
    category: 'Structure',
    color: '#3B4048',
    secondaryColor: '#2B2F36',
    pattern: 'bricks',
    roughness: 0.55,
    metalness: 0.05,
    obtainTip: 'Craft 4 Cobbled Deepslate into Polished Deepslate (and Slabs/Stairs/Walls) for stepping stones and pagoda roofs.',
  },
  moss_block: {
    id: 'moss_block',
    name: 'Moss Block',
    mcId: 'minecraft:moss_block',
    category: 'Garden',
    color: '#5C8A38',
    secondaryColor: '#48702A',
    pattern: 'grass',
    roughness: 0.92,
    metalness: 0.0,
    obtainTip: 'Use Bone Meal on a Moss Block to spread lush Japanese garden moss mounds infinitely.',
  },
  gravel: {
    id: 'gravel',
    name: 'Gravel (Zen Raked)',
    mcId: 'minecraft:gravel',
    category: 'Garden',
    color: '#9C9B98',
    secondaryColor: '#848380',
    pattern: 'wool',
    roughness: 0.9,
    metalness: 0.0,
    obtainTip: 'Dig along riverbeds or underground veins; pair with Light Gray Concrete strips for raked karesansui zen lines.',
  },
  bamboo_block: {
    id: 'bamboo_block',
    name: 'Bamboo Stalks',
    mcId: 'minecraft:bamboo',
    category: 'Garden',
    color: '#6C9A32',
    secondaryColor: '#4F7721',
    pattern: 'log',
    roughness: 0.68,
    metalness: 0.0,
    shape: 'pillar',
    obtainTip: 'Plant Bamboo on Moss or Grass in Jungle biomes; top with String at your desired height to stop growth.',
  },
  yellow_concrete: {
    id: 'yellow_concrete',
    name: 'Yellow Concrete',
    mcId: 'minecraft:yellow_concrete',
    category: 'Pastel Trim',
    color: '#F4C81D',
    secondaryColor: '#DEB012',
    pattern: 'smooth',
    roughness: 0.45,
    metalness: 0.04,
    obtainTip: 'Harden Yellow Concrete Powder in water for bright glossy bright storefront walls and giant roof bricks.',
  },
  blue_concrete: {
    id: 'blue_concrete',
    name: 'Blue Concrete',
    mcId: 'minecraft:blue_concrete',
    category: 'Pastel Trim',
    color: '#2E5BB8',
    secondaryColor: '#234999',
    pattern: 'smooth',
    roughness: 0.45,
    metalness: 0.04,
    obtainTip: 'Harden Blue Concrete Powder in water for classic primary-colour bricks, display tables, and statue legs.',
  },
  lime_concrete: {
    id: 'lime_concrete',
    name: 'Lime Concrete',
    mcId: 'minecraft:lime_concrete',
    category: 'Pastel Trim',
    color: '#69B828',
    secondaryColor: '#569C1E',
    pattern: 'smooth',
    roughness: 0.45,
    metalness: 0.04,
    obtainTip: 'Harden Lime Concrete Powder in water for vibrant green baseplates, window dragons, and giant rooftop bricks.',
  },
  koi_orange: {
    id: 'koi_orange',
    name: 'Koi Fish (Orange & White)',
    mcId: 'minecraft:tropical_fish_bucket',
    category: 'Garden',
    color: '#F97316',
    secondaryColor: '#FFFFFF',
    accentColor: '#1E293B',
    pattern: 'fish',
    roughness: 0.3,
    metalness: 0.05,
    shape: 'fish',
    obtainTip: 'Scoop orange-and-white Tropical Fish in Warm Ocean biomes with a Water Bucket and release them into your Koi Pond (they never despawn once placed from a bucket!).',
  },
  koi_gold: {
    id: 'koi_gold',
    name: 'Koi Fish (Gold & Crimson)',
    mcId: 'minecraft:tropical_fish_bucket',
    category: 'Garden',
    color: '#FACC15',
    secondaryColor: '#DC2626',
    accentColor: '#1E293B',
    pattern: 'fish',
    roughness: 0.3,
    metalness: 0.08,
    shape: 'fish',
    obtainTip: 'Catch bright yellow/red Tropical Fish or Salmon with a Water Bucket and release them beneath your arched wooden garden bridge.',
  },
  amethyst_block: {
    id: 'amethyst_block',
    name: 'Block of Amethyst',
    mcId: 'minecraft:amethyst_block',
    category: 'Treasure & Light',
    color: '#9B6CE0',
    secondaryColor: '#7648B8',
    accentColor: '#DEC7FF',
    pattern: 'gem',
    roughness: 0.18,
    metalness: 0.15,
    emissive: '#7C3AED',
    emissiveIntensity: 0.14,
    obtainTip: 'Mine Amethyst Geodes underground (they chime like crystal bells when you walk on them!) for telescope prisms and starlight obelisks.',
  },
  bookshelf: {
    id: 'bookshelf',
    name: 'Bookshelf',
    mcId: 'minecraft:bookshelf',
    category: 'Structure',
    color: '#B8945F',
    secondaryColor: '#8B6B3E',
    accentColor: '#C83E3E',
    pattern: 'bookshelf',
    roughness: 0.82,
    metalness: 0.0,
    obtainTip: 'Craft 6 Oak Planks + 3 Books for warm library alcoves packed with colorful star charts and astronomy tomes.',
  },
  black_concrete: {
    id: 'black_concrete',
    name: 'Black Concrete',
    mcId: 'minecraft:black_concrete',
    category: 'Structure',
    color: '#1F242D',
    secondaryColor: '#151921',
    pattern: 'smooth',
    roughness: 0.72,
    metalness: 0.04,
    obtainTip: 'Harden Black Concrete Powder in water (4 Sand + 4 Gravel + 1 Black Dye) for modern asphalt, structural columns, and bold architectural frames.',
  },
  sea_lantern: {
    id: 'sea_lantern',
    name: 'Sea Lantern',
    mcId: 'minecraft:sea_lantern',
    category: 'Treasure & Light',
    color: '#C2F0F4',
    secondaryColor: '#7EC8D4',
    accentColor: '#F0FDFF',
    pattern: 'glow',
    roughness: 0.25,
    metalness: 0.08,
    emissive: '#8CE5F2',
    emissiveIntensity: 0.55,
    obtainTip: 'Craft 4 Prismarine Shards + 5 Prismarine Crystals (glows underwater inside pools, fountains, streetlights, and skyscraper lobbies).',
  },
  white_glass: {
    id: 'white_glass',
    name: 'White Stained Glass',
    mcId: 'minecraft:white_stained_glass',
    category: 'Glass',
    color: '#EDF2F7',
    secondaryColor: '#FFFFFF',
    pattern: 'glass',
    roughness: 0.14,
    metalness: 0.04,
    transparent: true,
    opacity: 0.58,
    obtainTip: 'Surround 1 White Dye with 8 Glass blocks (craft into White Stained Glass Panes for crisp high-rise balcony safety railings).',
  },
  iron_bars: {
    id: 'iron_bars',
    name: 'Iron Bars',
    mcId: 'minecraft:iron_bars',
    category: 'Structure',
    color: '#8E98A6',
    secondaryColor: '#5B6472',
    pattern: 'chain',
    roughness: 0.35,
    metalness: 0.78,
    shape: 'rod',
    obtainTip: 'Craft 6 Iron Ingots in two horizontal rows for slender urban streetlight poles (or swap for Stone Brick Walls).',
  },
  dark_oak_door: {
    id: 'dark_oak_door',
    name: 'Dark Oak Door',
    mcId: 'minecraft:dark_oak_door',
    category: 'Structure',
    color: '#4E331F',
    secondaryColor: '#362113',
    accentColor: '#E8B84B',
    pattern: 'door',
    roughness: 0.65,
    metalness: 0.08,
    shape: 'door',
    obtainTip: 'Craft 6 Dark Oak Planks (2×3) for luxury double villa entrances, townhouse doors, and apartment suites (2 blocks tall in-game).',
  },
  spruce_door: {
    id: 'spruce_door',
    name: 'Spruce Door',
    mcId: 'minecraft:spruce_door',
    category: 'Structure',
    color: '#735030',
    secondaryColor: '#52371E',
    accentColor: '#333A44',
    pattern: 'door',
    roughness: 0.7,
    metalness: 0.1,
    shape: 'door',
    obtainTip: 'Craft 6 Spruce Planks (2×3) for cozy wooden cottages, timber chalets, and rustic porch entrances.',
  },
  glass_door: {
    id: 'glass_door',
    name: 'Modern Glass / Iron Door',
    mcId: 'minecraft:iron_door',
    category: 'Glass',
    color: '#323A46',
    secondaryColor: '#B8E2F4',
    accentColor: '#F8FAFC',
    pattern: 'door',
    roughness: 0.25,
    metalness: 0.45,
    shape: 'door',
    obtainTip: 'Use Iron Doors (with Pressure Plates / Buttons) or Birch/Mangrove Doors for sleek skyscraper lobby entries, elevator doors, and balcony exits.',
  },
};

// ---------------------------------------------------------------------------
// Every other Minecraft block, from src/data/minecraftBlocks.gen.ts
// ---------------------------------------------------------------------------

const CATEGORY_CODES: Record<string, BlockCategory> = {
  S: 'Structure',
  T: 'Pastel Trim',
  G: 'Glass',
  W: 'Rainbow Wool',
  L: 'Treasure & Light',
  N: 'Garden',
  R: 'Redstone & Tools',
  X: 'Technical',
};

const OBTAIN_BY_CATEGORY: Record<BlockCategory, string> = {
  Structure: 'Mine, craft or cut it in a Stonecutter.',
  'Pastel Trim': 'Craft it, or dye and smelt the base block.',
  Glass: 'Smelt Sand for Glass, then dye it.',
  'Rainbow Wool': 'Shear sheep or craft from String, then dye it.',
  'Treasure & Light': 'Craft it, mine it or find it in chests.',
  Garden: 'Found in the world: gather it, grow it or mine it.',
  'Redstone & Tools': 'Craft it at a Crafting Table.',
  Technical: 'Creative mode or commands only.',
};

/** Minecraft Java id (no "minecraft:") → the Cubelight block that draws it. */
const BLOCK_FOR_MC = new Map<string, string>();
/** Older Java ids an assistant may still write. */
const RENAMED: Record<string, string> = { chain: 'iron_chain', grass: 'short_grass', grass_path: 'dirt_path' };

function bareMcId(raw: string) {
  return raw.trim().toLowerCase().replace(/^minecraft:/, '').replace(/\[.*\]$/, '');
}

for (const [key, def] of Object.entries(VANILLA_BLOCKS)) {
  const mc = bareMcId(def.mcId);
  if (!BLOCK_FOR_MC.has(mc)) BLOCK_FOR_MC.set(mc, key);
}

const BEDROCK_ONLY = new Map<string, string | null>();
for (const line of MINECRAFT_BLOCK_ROWS.trim().split('\n')) {
  const [id, name, cat, shape, pattern, color, sec, acc, rough, metal, opacity, glow, glowStrength, bedrock] = line.split('|');
  if (bedrock) BEDROCK_ONLY.set(bedrock, BEDROCK_ONLY.has(bedrock) ? null : id);
  const covering = BLOCK_FOR_MC.get(id);
  if (covering) {
    // A hand-made block already draws this one: it only learns the Bedrock id.
    if (bedrock) VANILLA_BLOCKS[covering].bedrock = bedrock;
    continue;
  }
  const key = VANILLA_BLOCKS[id] ? `mc_${id}` : id;
  const category = CATEGORY_CODES[cat] ?? 'Structure';
  VANILLA_BLOCKS[key] = {
    id: key,
    name,
    mcId: `minecraft:${id}`,
    category,
    color,
    secondaryColor: sec,
    ...(acc ? { accentColor: acc } : {}),
    pattern: pattern as VanillaBlockDef['pattern'],
    roughness: Number(rough),
    metalness: Number(metal),
    ...(opacity ? { transparent: true, opacity: Number(opacity) } : {}),
    ...(glow ? { emissive: glow, emissiveIntensity: Number(glowStrength || 0.5) } : {}),
    ...(shape !== 'cube' ? { shape: shape as BlockShape } : {}),
    ...(bedrock ? { bedrock } : {}),
    generated: true,
    obtainTip: OBTAIN_BY_CATEGORY[category],
  };
  BLOCK_FOR_MC.set(id, key);
}
for (const [old, now] of Object.entries(RENAMED)) {
  const key = BLOCK_FOR_MC.get(now);
  if (key && !BLOCK_FOR_MC.has(old)) BLOCK_FOR_MC.set(old, key);
}
// A Bedrock id that isn't also a Java id, written where the Java id goes.
for (const [bedrock, java] of BEDROCK_ONLY) {
  const key = java && BLOCK_FOR_MC.get(java);
  if (key && !BLOCK_FOR_MC.has(bedrock)) BLOCK_FOR_MC.set(bedrock, key);
}

/** The Cubelight block for a Minecraft block id (Java, older Java or Bedrock), if it's a real one. */
export function blockForMinecraftId(raw: string): string | undefined {
  return BLOCK_FOR_MC.get(bareMcId(raw));
}

/** How many Minecraft blocks Cubelight draws. */
export const MINECRAFT_BLOCK_COUNT = MINECRAFT_BLOCK_ROWS.trim().split('\n').length;

export interface VanillaCorrection {
  draftText: string;
  issue: string;
  vanillaFix: string;
  whereUsed: string;
}

export const VANILLA_CORRECTIONS: VanillaCorrection[] = [
  {
    draftText: 'Pink Terracotta Stairs',
    issue: 'Terracotta blocks do not have Stair or Slab variants in Vanilla Minecraft.',
    vanillaFix: 'Cherry Stairs & Cherry Slabs (1.20+ Vanilla pastel pink) or Purpur Stairs',
    whereUsed: 'Front Entrance Arch, Apse Dome, Canopy Rim, Stepped Gable',
  },
  {
    draftText: 'Pink Terracotta Walls',
    issue: 'Terracotta does not have Wall blocks in Vanilla Minecraft.',
    vanillaFix: 'Pink Terracotta full blocks (1×1 pillars) or Diorite Walls / Cherry Fences',
    whereUsed: '4 Gem Altar Canopy Pillars & Corner Pilasters',
  },
  {
    draftText: 'Pink Prismarine',
    issue: 'Prismarine only exists in blue-green/teal and dark variants in Vanilla.',
    vanillaFix: 'Purpur Stairs / Blocks or Cherry Stairs for the pastel pink half-dome roof',
    whereUsed: 'Stage 5 Apse Half-Dome Roof',
  },
  {
    draftText: 'Light Blue Slabs / Light Blue Walls',
    issue: 'Concrete blocks have no Slabs, Stairs, or Walls in Vanilla Minecraft.',
    vanillaFix: 'Oxidized Cut Copper Slabs/Stairs (waxed) & Prismarine Brick Slabs / Prismarine Walls',
    whereUsed: 'Canopy Tier 4, Twin Tower Needles, Central Crossing Spire',
  },
  {
    draftText: 'White Quartz Wall',
    issue: 'Quartz has Pillars, Stairs, and Slabs, but no Wall block in Vanilla.',
    vanillaFix: 'Diorite Walls (matching white stone texture) topped with Gold Blocks & Lanterns',
    whereUsed: 'Front Porch Lights & Stage 8 Courtyard Fence',
  },
];

// Deterministic tiny seeded hash for crisp pixel-art block textures
function pixelHash(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

const swatchCache = new Map<string, string>();

/**
 * Generates an authentic 16x16 Minecraft-inspired pixel-art Canvas for a block.
 * Used both as Three.js CanvasTexture (with NearestFilter) and as 2D UI swatch icons!
 */
export function drawBlockCanvas(block: VanillaBlockDef, size = 32): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const px = size / 16;
  const seed = block.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  ctx.fillStyle = block.color;
  ctx.fillRect(0, 0, size, size);

  const sec = block.secondaryColor ?? block.color;
  const acc = block.accentColor ?? '#FFFFFF';

  if (block.pattern === 'smooth') {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        if (h > 0.78) {
          ctx.fillStyle = sec;
          ctx.fillRect(x * px, y * px, px, px);
        }
      }
    }
    ctx.strokeStyle = 'rgba(15,23,42,0.09)';
    ctx.lineWidth = Math.max(1, px * 0.6);
    ctx.strokeRect(px * 0.3, px * 0.3, size - px * 0.6, size - px * 0.6);
  } else if (block.pattern === 'rough' || block.pattern === 'ore') {
    // Natural stone, dirt and sand: light and dark grains.
    const light = block.accentColor && block.pattern === 'rough' ? block.accentColor : 'rgba(255,255,255,0.14)';
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        if (h > 0.7) {
          ctx.fillStyle = sec;
          ctx.fillRect(x * px, y * px, px, px);
        } else if (h < 0.12) {
          ctx.fillStyle = light;
          ctx.fillRect(x * px, y * px, px, px);
        }
      }
    }
    if (block.pattern === 'ore') {
      // Clusters of the ore (or the flecks of a mixed block).
      ctx.fillStyle = acc;
      for (let i = 0; i < 5; i++) {
        const cx = 1 + Math.floor(pixelHash(i, 3, seed) * 12);
        const cy = 1 + Math.floor(pixelHash(7, i, seed) * 12);
        ctx.fillRect(cx * px, cy * px, 2 * px, 2 * px);
        ctx.fillRect((cx + 1) * px, (cy + 2) * px, px, px);
      }
    }
  } else if (block.pattern === 'plant') {
    // Leaves and stems; the accent is the flower or fruit.
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        if (h > 0.6) {
          ctx.fillStyle = sec;
          ctx.fillRect(x * px, y * px, px, px);
        }
      }
    }
    ctx.fillStyle = sec;
    ctx.fillRect(7 * px, 6 * px, 2 * px, 10 * px);
    if (block.accentColor) {
      ctx.fillStyle = acc;
      ctx.fillRect(5 * px, 2 * px, 6 * px, 4 * px);
      ctx.fillRect(6 * px, 1 * px, 4 * px, 6 * px);
      ctx.fillRect(2 * px, 9 * px, 3 * px, 3 * px);
      ctx.fillRect(11 * px, 8 * px, 3 * px, 3 * px);
    }
  } else if (block.pattern === 'bricks') {
    ctx.fillStyle = sec;
    for (let y = 0; y < 16; y += 4) {
      ctx.fillRect(0, y * px, size, px);
      const offset = (y / 4) % 2 === 0 ? 0 : 4;
      for (let x = offset; x < 16; x += 8) {
        ctx.fillRect(x * px, y * px, px, 4 * px);
      }
    }
  } else if (block.pattern === 'planks') {
    ctx.fillStyle = sec;
    for (let y = 0; y < 16; y += 4) {
      ctx.fillRect(0, y * px, size, px * 0.9);
      const seam = ((y / 4) * 5 + 3) % 14 + 1;
      ctx.fillRect(seam * px, y * px, px, 4 * px);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 1; y < 16; y += 4) {
      ctx.fillRect(0, y * px, size, px * 0.7);
    }
  } else if (block.pattern === 'wool') {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        if (h > 0.55) {
          ctx.fillStyle = sec;
          ctx.fillRect(x * px, y * px, px, px);
        } else if (h < 0.16) {
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(x * px, y * px, px, px);
        }
      }
    }
  } else if (block.pattern === 'glass') {
    ctx.fillStyle = block.color;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 1;
    // Crisp stained glass border + diagonal highlight glints
    ctx.fillStyle = sec;
    ctx.fillRect(0, 0, size, px * 1.5);
    ctx.fillRect(0, size - px * 1.5, size, px * 1.5);
    ctx.fillRect(0, 0, px * 1.5, size);
    ctx.fillRect(size - px * 1.5, 0, px * 1.5, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(3 * px, 3 * px, 3 * px, px);
    ctx.fillRect(3 * px, 4 * px, px, 2 * px);
    ctx.fillRect(10 * px, 11 * px, 2 * px, px);
  } else if (block.pattern === 'gold' || block.pattern === 'gem') {
    ctx.fillStyle = sec;
    ctx.fillRect(0, 0, size, px * 2);
    ctx.fillRect(0, size - px * 2, size, px * 2);
    ctx.fillRect(0, 0, px * 2, size);
    ctx.fillRect(size - px * 2, 0, px * 2, size);
    ctx.fillStyle = acc;
    ctx.fillRect(2 * px, 2 * px, 10 * px, px * 1.5);
    ctx.fillRect(2 * px, 2 * px, px * 1.5, 10 * px);
    if (block.pattern === 'gem') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(4 * px, 4 * px, 3 * px, 2 * px);
      ctx.fillRect(10 * px, 9 * px, 2 * px, 2 * px);
    }
  } else if (block.pattern === 'copper') {
    ctx.fillStyle = sec;
    ctx.fillRect(0, 7 * px, size, px * 1.5);
    ctx.fillRect(7 * px, 0, px * 1.5, size);
    ctx.fillRect(0, 0, size, px);
    ctx.fillRect(0, 0, px, size);
    ctx.fillStyle = acc;
    ctx.fillRect(2 * px, 2 * px, 4 * px, px);
    ctx.fillRect(10 * px, 10 * px, 4 * px, px);
  } else if (block.pattern === 'glow') {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        ctx.fillStyle = h > 0.65 ? acc : h < 0.28 ? sec : block.color;
        ctx.fillRect(x * px, y * px, px, px);
      }
    }
  } else if (block.pattern === 'leaves') {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        ctx.fillStyle = h > 0.68 ? acc : h < 0.35 ? sec : block.color;
        ctx.fillRect(x * px, y * px, px, px);
      }
    }
  } else if (block.pattern === 'grass') {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const h = pixelHash(x, y, seed);
        if (h > 0.62) {
          ctx.fillStyle = sec;
          ctx.fillRect(x * px, y * px, px, px);
        }
      }
    }
  } else if (block.pattern === 'log') {
    for (let x = 0; x < 16; x += 2) {
      ctx.fillStyle = x % 4 === 0 ? sec : block.color;
      ctx.fillRect(x * px, 0, px * 1.5, size);
    }
  } else if (block.pattern === 'lantern') {
    ctx.fillStyle = sec;
    ctx.fillRect(0, 0, size, px * 3);
    ctx.fillRect(0, size - px * 3, size, px * 3);
    ctx.fillRect(0, 0, px * 2, size);
    ctx.fillRect(size - px * 2, 0, px * 2, size);
    ctx.fillStyle = acc;
    ctx.fillRect(4 * px, 4 * px, 8 * px, 8 * px);
  } else if (block.pattern === 'chain' || block.pattern === 'wall') {
    ctx.fillStyle = sec;
    ctx.fillRect(4 * px, 0, 8 * px, size);
    ctx.fillStyle = block.color;
    ctx.fillRect(5 * px, 2 * px, 6 * px, 4 * px);
    ctx.fillRect(5 * px, 10 * px, 6 * px, 4 * px);
  } else if (block.pattern === 'candle') {
    ctx.fillStyle = '#F6F8FB';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = block.color;
    ctx.fillRect(3 * px, 6 * px, 3 * px, 9 * px);
    ctx.fillStyle = '#4BB8E8';
    ctx.fillRect(7 * px, 5 * px, 3 * px, 10 * px);
    ctx.fillStyle = sec;
    ctx.fillRect(11 * px, 7 * px, 3 * px, 8 * px);
    ctx.fillStyle = '#FF9900';
    ctx.fillRect(4 * px, 3 * px, px, 2 * px);
    ctx.fillRect(8 * px, 2 * px, px, 2 * px);
    ctx.fillRect(12 * px, 4 * px, px, 2 * px);
  } else if (block.pattern === 'flower') {
    ctx.fillStyle = '#6BB34B';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = block.color;
    ctx.fillRect(2 * px, 3 * px, 4 * px, 4 * px);
    ctx.fillStyle = sec;
    ctx.fillRect(9 * px, 2 * px, 4 * px, 4 * px);
    ctx.fillStyle = acc;
    ctx.fillRect(5 * px, 10 * px, 4 * px, 4 * px);
    ctx.fillStyle = '#E03B3B';
    ctx.fillRect(11 * px, 9 * px, 3 * px, 3 * px);
  } else if (block.pattern === 'fish') {
    // Crisp Koi fish scales, calico markings, eye, and tail fin
    ctx.fillStyle = block.color;
    ctx.fillRect(0, 0, size, size);
    // Calico secondary band across mid-body
    ctx.fillStyle = sec;
    ctx.fillRect(5 * px, 0, 5 * px, size);
    ctx.fillRect(12 * px, 3 * px, 4 * px, 10 * px);
    // Dorsal stripe highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 2 * px, 12 * px, 2 * px);
    // Crisp dark eye near head
    ctx.fillStyle = acc;
    ctx.fillRect(2 * px, 5 * px, 2 * px, 2 * px);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2 * px, 5 * px, px, px);
    // Tail fin stripe on rear
    ctx.fillStyle = sec;
    ctx.fillRect(14 * px, 1 * px, 2 * px, 14 * px);
  } else if (block.pattern === 'bookshelf') {
    // Oak timber frame + two rows of colorful Minecraft book spines
    ctx.fillStyle = block.color;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = sec;
    ctx.fillRect(0, 0, size, px * 1.5);
    ctx.fillRect(0, 7 * px, size, px * 2);
    ctx.fillRect(0, 14.5 * px, size, px * 1.5);
    const spineColors = ['#C83E3E', '#2E6BC6', '#3C9B4F', '#E2A624', '#8B45B5', '#D65B3A'];
    // Upper shelf books
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = spineColors[i % spineColors.length];
      ctx.fillRect((1 + i * 2.3) * px, 2 * px, 1.9 * px, 5 * px);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect((1 + i * 2.3) * px, 3 * px, 1.9 * px, 0.8 * px);
    }
    // Lower shelf books
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = spineColors[(i + 3) % spineColors.length];
      ctx.fillRect((1 + i * 2.3) * px, 9.5 * px, 1.9 * px, 5 * px);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect((1 + i * 2.3) * px, 10.5 * px, 1.9 * px, 0.8 * px);
    }
  } else if (block.pattern === 'door') {
    // Crisp architectural Minecraft door: outer frame, inset panels/glazing, hinges, and handle
    ctx.fillStyle = block.color;
    ctx.fillRect(0, 0, size, size);
    // Outer stile & rail border
    ctx.fillStyle = sec;
    ctx.fillRect(0, 0, size, px * 1.6);
    ctx.fillRect(0, size - px * 1.6, size, px * 1.6);
    ctx.fillRect(0, 0, px * 1.8, size);
    ctx.fillRect(size - px * 1.8, 0, px * 1.8, size);
    // Two recessed door panels (or glazed glass panes for glass_door)
    const isGlazed = block.id === 'glass_door';
    ctx.fillStyle = isGlazed ? sec : 'rgba(0,0,0,0.22)';
    ctx.fillRect(3 * px, 2.5 * px, 10 * px, 5 * px);
    ctx.fillRect(3 * px, 9 * px, 10 * px, 4.8 * px);
    if (isGlazed) {
      // Diagonal glass glint
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(4 * px, 3.5 * px, 3 * px, px);
      ctx.fillRect(4 * px, 4.5 * px, px, 2 * px);
      ctx.fillRect(9 * px, 10.5 * px, 2.5 * px, px);
    } else {
      // Inner wood panel bevel
      ctx.fillStyle = block.color;
      ctx.fillRect(3.8 * px, 3.2 * px, 8.4 * px, 3.6 * px);
      ctx.fillRect(3.8 * px, 9.7 * px, 8.4 * px, 3.4 * px);
    }
    // Left iron hinges
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0.6 * px, 3 * px, 1.5 * px, 2.2 * px);
    ctx.fillRect(0.6 * px, 11 * px, 1.5 * px, 2.2 * px);
    // Right door handle / lever
    ctx.fillStyle = acc;
    ctx.fillRect(11.6 * px, 7.2 * px, 2.6 * px, 1.6 * px);
  }

  return canvas;
}

/**
 * A block a Cubelight file named that isn't in the set above: it keeps its own
 * id and name (for Materials and export) and is drawn like `lookLike`.
 */
export function registerExtraBlock(id: string, lookLike: string, name: string): string {
  if (VANILLA_BLOCKS[id]) return id;
  const base = VANILLA_BLOCKS[lookLike] ?? VANILLA_BLOCKS.stone_bricks;
  VANILLA_BLOCKS[id] = {
    ...base,
    id,
    name,
    mcId: `minecraft:${id}`,
    extra: true,
    like: base.id,
    obtainTip: `Cubelight draws ${name} like ${base.name.split(' / ')[0]}.`,
  };
  return id;
}

export function getBlockSwatchUrl(blockId: string): string {
  const cached = swatchCache.get(blockId);
  if (cached) return cached;
  const def = VANILLA_BLOCKS[blockId];
  if (!def || typeof document === 'undefined') return '';
  const url = drawBlockCanvas(def, 32).toDataURL();
  swatchCache.set(blockId, url);
  return url;
}

export function formatStacks(count: number): string {
  if (count <= 64) return `${count} block${count === 1 ? '' : 's'}`;
  const stacks = Math.floor(count / 64);
  const rem = count % 64;
  return rem > 0 ? `${stacks} st + ${rem}` : `${stacks} stacks`;
}
