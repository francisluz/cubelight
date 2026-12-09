# Blocks

A Cubelight file can use any of these 1,165 Minecraft blocks (Java 26.1, Bedrock 1.26.60). Cubelight draws each one: its colour, its pattern and its shape, so stairs look like stairs and a poppy like a flower. The looks are Cubelight's own, not Minecraft's textures.

- **Id:** what goes in a palette, like `"W": "minecraft:oak_planks"`. `minecraft:` is optional.
- **Bedrock:** given only where Bedrock Edition uses another id (182 blocks). Cubelight writes it into its own exports; an assistant can leave it out. A Bedrock id written in place of the Java one is read too.
- **Older names** still read: `chain` (now `iron_chain`), `grass` (now `short_grass`), `grass_path` (now `dirt_path`).
- **Shape:** how Cubelight draws it. Doors, panes, gates and signs take `"facing": "x"` when their wall runs along Z; stairs take it to climb along X.
- A block that isn't on this list (a mod's, say) still reads: Cubelight keeps its id and name and draws it like the nearest block here, with a note.

For tools, the same list is in [`blocks.json`](blocks.json).

| Category | Blocks | What's in it |
|---|---|---|
| [Structure](#structure) | 322 | Stone, bricks, wood: blocks, stairs, slabs, walls, fences, doors. |
| [Trim & colour](#trim--colour) | 143 | Concrete, terracotta, copper, prismarine and purpur. |
| [Wool](#wool) | 80 | Wool, carpets, beds and banners in all 16 colours. |
| [Glass](#glass) | 35 | Glass and panes, clear and stained. |
| [Light & detail](#light--detail) | 218 | Lights, metal and gem blocks, signs, heads, pots. |
| [Garden](#garden) | 229 | Ground, plants, leaves, ores, ice and coral. |
| [Redstone & tools](#redstone--tools) | 118 | Redstone parts, rails, workstations, storage. |
| [Technical](#technical) | 20 | Creative-only blocks: portals, command blocks, barriers. |

## Structure

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `acacia_door` | Acacia Door |  | door |
| `acacia_fence` | Acacia Fence |  | fence |
| `acacia_fence_gate` | Acacia Fence Gate |  | gate |
| `acacia_log` | Acacia Log |  | block |
| `acacia_planks` | Acacia Planks |  | block |
| `acacia_shelf` | Acacia Shelf |  | flat |
| `acacia_slab` | Acacia Slab |  | slab |
| `acacia_stairs` | Acacia Stairs |  | stairs |
| `acacia_trapdoor` | Acacia Trapdoor |  | trapdoor |
| `acacia_wood` | Acacia Wood |  | block |
| `andesite` | Andesite |  | block |
| `andesite_slab` | Andesite Slab |  | slab |
| `andesite_stairs` | Andesite Stairs |  | stairs |
| `andesite_wall` | Andesite Wall |  | wall |
| `bamboo_block` | Block of Bamboo |  | block |
| `bamboo_door` | Bamboo Door |  | door |
| `bamboo_fence` | Bamboo Fence |  | fence |
| `bamboo_fence_gate` | Bamboo Fence Gate |  | gate |
| `bamboo_mosaic` | Bamboo Mosaic |  | block |
| `bamboo_mosaic_slab` | Bamboo Mosaic Slab |  | slab |
| `bamboo_mosaic_stairs` | Bamboo Mosaic Stairs |  | stairs |
| `bamboo_planks` | Bamboo Planks |  | block |
| `bamboo_shelf` | Bamboo Shelf |  | flat |
| `bamboo_slab` | Bamboo Slab |  | slab |
| `bamboo_stairs` | Bamboo Stairs |  | stairs |
| `bamboo_trapdoor` | Bamboo Trapdoor |  | trapdoor |
| `basalt` | Basalt |  | block |
| `birch_door` | Birch Door |  | door |
| `birch_fence` | Birch Fence |  | fence |
| `birch_fence_gate` | Birch Fence Gate |  | gate |
| `birch_log` | Birch Log |  | block |
| `birch_planks` | Birch Planks |  | block |
| `birch_shelf` | Birch Shelf |  | flat |
| `birch_slab` | Birch Slab |  | slab |
| `birch_stairs` | Birch Stairs |  | stairs |
| `birch_trapdoor` | Birch Trapdoor |  | trapdoor |
| `birch_wood` | Birch Wood |  | block |
| `blackstone` | Blackstone |  | block |
| `blackstone_slab` | Blackstone Slab |  | slab |
| `blackstone_stairs` | Blackstone Stairs |  | stairs |
| `blackstone_wall` | Blackstone Wall |  | wall |
| `brick_slab` | Brick Slab |  | slab |
| `brick_stairs` | Brick Stairs |  | stairs |
| `brick_wall` | Brick Wall |  | wall |
| `bricks` | Bricks | `brick_block` | block |
| `calcite` | Calcite |  | block |
| `cherry_door` | Cherry Door |  | door |
| `cherry_fence` | Cherry Fence |  | fence |
| `cherry_fence_gate` | Cherry Fence Gate |  | gate |
| `cherry_log` | Cherry Log |  | block |
| `cherry_planks` | Cherry Planks |  | block |
| `cherry_shelf` | Cherry Shelf |  | flat |
| `cherry_slab` | Cherry Slab |  | slab |
| `cherry_stairs` | Cherry Stairs |  | stairs |
| `cherry_trapdoor` | Cherry Trapdoor |  | trapdoor |
| `cherry_wood` | Cherry Wood |  | block |
| `chiseled_deepslate` | Chiseled Deepslate |  | block |
| `chiseled_nether_bricks` | Chiseled Nether Bricks |  | block |
| `chiseled_polished_blackstone` | Chiseled Polished Blackstone |  | block |
| `chiseled_quartz_block` | Chiseled Quartz Block |  | block |
| `chiseled_red_sandstone` | Chiseled Red Sandstone |  | block |
| `chiseled_resin_bricks` | Chiseled Resin Bricks |  | block |
| `chiseled_sandstone` | Chiseled Sandstone |  | block |
| `chiseled_stone_bricks` | Chiseled Stone Bricks |  | block |
| `chiseled_tuff` | Chiseled Tuff |  | block |
| `chiseled_tuff_bricks` | Chiseled Tuff Bricks |  | block |
| `cobbled_deepslate` | Cobbled Deepslate |  | block |
| `cobbled_deepslate_slab` | Cobbled Deepslate Slab |  | slab |
| `cobbled_deepslate_stairs` | Cobbled Deepslate Stairs |  | stairs |
| `cobbled_deepslate_wall` | Cobbled Deepslate Wall |  | wall |
| `cobblestone` | Cobblestone |  | block |
| `cobblestone_slab` | Cobblestone Slab |  | slab |
| `cobblestone_stairs` | Cobblestone Stairs | `stone_stairs` | stairs |
| `cobblestone_wall` | Cobblestone Wall |  | wall |
| `cracked_deepslate_bricks` | Cracked Deepslate Bricks |  | block |
| `cracked_deepslate_tiles` | Cracked Deepslate Tiles |  | block |
| `cracked_nether_bricks` | Cracked Nether Bricks |  | block |
| `cracked_polished_blackstone_bricks` | Cracked Polished Blackstone Bricks |  | block |
| `cracked_stone_bricks` | Cracked Stone Bricks |  | block |
| `crimson_door` | Crimson Door |  | door |
| `crimson_fence` | Crimson Fence |  | fence |
| `crimson_fence_gate` | Crimson Fence Gate |  | gate |
| `crimson_hyphae` | Crimson Hyphae |  | block |
| `crimson_planks` | Crimson Planks |  | block |
| `crimson_shelf` | Crimson Shelf |  | flat |
| `crimson_slab` | Crimson Slab |  | slab |
| `crimson_stairs` | Crimson Stairs |  | stairs |
| `crimson_stem` | Crimson Stem |  | block |
| `crimson_trapdoor` | Crimson Trapdoor |  | trapdoor |
| `crying_obsidian` | Crying Obsidian |  | block |
| `cut_red_sandstone` | Cut Red Sandstone |  | block |
| `cut_red_sandstone_slab` | Cut Red Sandstone Slab |  | slab |
| `cut_sandstone` | Cut Sandstone |  | block |
| `cut_sandstone_slab` | Cut Sandstone Slab |  | slab |
| `dark_oak_door` | Dark Oak Door |  | door |
| `dark_oak_fence` | Dark Oak Fence |  | fence |
| `dark_oak_fence_gate` | Dark Oak Fence Gate |  | gate |
| `dark_oak_log` | Dark Oak Log |  | block |
| `dark_oak_planks` | Dark Oak Planks |  | block |
| `dark_oak_shelf` | Dark Oak Shelf |  | flat |
| `dark_oak_slab` | Dark Oak Slab |  | slab |
| `dark_oak_stairs` | Dark Oak Stairs |  | stairs |
| `dark_oak_trapdoor` | Dark Oak Trapdoor |  | trapdoor |
| `dark_oak_wood` | Dark Oak Wood |  | block |
| `deepslate` | Deepslate |  | block |
| `deepslate_brick_slab` | Deepslate Brick Slab |  | slab |
| `deepslate_brick_stairs` | Deepslate Brick Stairs |  | stairs |
| `deepslate_brick_wall` | Deepslate Brick Wall |  | wall |
| `deepslate_bricks` | Deepslate Bricks |  | block |
| `deepslate_tile_slab` | Deepslate Tile Slab |  | slab |
| `deepslate_tile_stairs` | Deepslate Tile Stairs |  | stairs |
| `deepslate_tile_wall` | Deepslate Tile Wall |  | wall |
| `deepslate_tiles` | Deepslate Tiles |  | block |
| `diorite` | Diorite |  | block |
| `diorite_slab` | Diorite Slab |  | slab |
| `diorite_stairs` | Diorite Stairs |  | stairs |
| `diorite_wall` | Diorite Wall |  | wall |
| `dripstone_block` | Dripstone Block |  | block |
| `end_stone` | End Stone |  | block |
| `end_stone_brick_slab` | End Stone Brick Slab |  | slab |
| `end_stone_brick_stairs` | End Stone Brick Stairs | `end_brick_stairs` | stairs |
| `end_stone_brick_wall` | End Stone Brick Wall |  | wall |
| `end_stone_bricks` | End Stone Bricks | `end_bricks` | block |
| `gilded_blackstone` | Gilded Blackstone |  | block |
| `granite` | Granite |  | block |
| `granite_slab` | Granite Slab |  | slab |
| `granite_stairs` | Granite Stairs |  | stairs |
| `granite_wall` | Granite Wall |  | wall |
| `infested_chiseled_stone_bricks` | Infested Chiseled Stone Bricks |  | block |
| `infested_cobblestone` | Infested Cobblestone |  | block |
| `infested_cracked_stone_bricks` | Infested Cracked Stone Bricks |  | block |
| `infested_deepslate` | Infested Deepslate |  | block |
| `infested_mossy_stone_bricks` | Infested Mossy Stone Bricks |  | block |
| `infested_stone` | Infested Stone |  | block |
| `infested_stone_bricks` | Infested Stone Bricks |  | block |
| `iron_door` | Iron Door |  | door |
| `iron_trapdoor` | Iron Trapdoor |  | trapdoor |
| `jungle_door` | Jungle Door |  | door |
| `jungle_fence` | Jungle Fence |  | fence |
| `jungle_fence_gate` | Jungle Fence Gate |  | gate |
| `jungle_log` | Jungle Log |  | block |
| `jungle_planks` | Jungle Planks |  | block |
| `jungle_shelf` | Jungle Shelf |  | flat |
| `jungle_slab` | Jungle Slab |  | slab |
| `jungle_stairs` | Jungle Stairs |  | stairs |
| `jungle_trapdoor` | Jungle Trapdoor |  | trapdoor |
| `jungle_wood` | Jungle Wood |  | block |
| `ladder` | Ladder |  | flat |
| `mangrove_door` | Mangrove Door |  | door |
| `mangrove_fence` | Mangrove Fence |  | fence |
| `mangrove_fence_gate` | Mangrove Fence Gate |  | gate |
| `mangrove_log` | Mangrove Log |  | block |
| `mangrove_planks` | Mangrove Planks |  | block |
| `mangrove_shelf` | Mangrove Shelf |  | flat |
| `mangrove_slab` | Mangrove Slab |  | slab |
| `mangrove_stairs` | Mangrove Stairs |  | stairs |
| `mangrove_trapdoor` | Mangrove Trapdoor |  | trapdoor |
| `mangrove_wood` | Mangrove Wood |  | block |
| `mossy_cobblestone` | Mossy Cobblestone |  | block |
| `mossy_cobblestone_slab` | Mossy Cobblestone Slab |  | slab |
| `mossy_cobblestone_stairs` | Mossy Cobblestone Stairs |  | stairs |
| `mossy_cobblestone_wall` | Mossy Cobblestone Wall |  | wall |
| `mossy_stone_brick_slab` | Mossy Stone Brick Slab |  | slab |
| `mossy_stone_brick_stairs` | Mossy Stone Brick Stairs |  | stairs |
| `mossy_stone_brick_wall` | Mossy Stone Brick Wall |  | wall |
| `mossy_stone_bricks` | Mossy Stone Bricks |  | block |
| `mud_brick_slab` | Mud Brick Slab |  | slab |
| `mud_brick_stairs` | Mud Brick Stairs |  | stairs |
| `mud_brick_wall` | Mud Brick Wall |  | wall |
| `mud_bricks` | Mud Bricks |  | block |
| `nether_brick_fence` | Nether Brick Fence |  | fence |
| `nether_brick_slab` | Nether Brick Slab |  | slab |
| `nether_brick_stairs` | Nether Brick Stairs |  | stairs |
| `nether_brick_wall` | Nether Brick Wall |  | wall |
| `nether_bricks` | Nether Bricks | `nether_brick` | block |
| `oak_door` | Oak Door | `wooden_door` | door |
| `oak_fence` | Oak Fence |  | fence |
| `oak_fence_gate` | Oak Fence Gate | `fence_gate` | gate |
| `oak_log` | Oak Log |  | block |
| `oak_planks` | Oak Planks |  | block |
| `oak_shelf` | Oak Shelf |  | flat |
| `oak_slab` | Oak Slab |  | slab |
| `oak_stairs` | Oak Stairs |  | stairs |
| `oak_trapdoor` | Oak Trapdoor | `trapdoor` | trapdoor |
| `oak_wood` | Oak Wood |  | block |
| `obsidian` | Obsidian |  | block |
| `packed_mud` | Packed Mud |  | block |
| `pale_oak_door` | Pale Oak Door |  | door |
| `pale_oak_fence` | Pale Oak Fence |  | fence |
| `pale_oak_fence_gate` | Pale Oak Fence Gate |  | gate |
| `pale_oak_log` | Pale Oak Log |  | block |
| `pale_oak_planks` | Pale Oak Planks |  | block |
| `pale_oak_shelf` | Pale Oak Shelf |  | flat |
| `pale_oak_slab` | Pale Oak Slab |  | slab |
| `pale_oak_stairs` | Pale Oak Stairs |  | stairs |
| `pale_oak_trapdoor` | Pale Oak Trapdoor |  | trapdoor |
| `pale_oak_wood` | Pale Oak Wood |  | block |
| `petrified_oak_slab` | Petrified Oak Slab |  | slab |
| `polished_andesite` | Polished Andesite |  | block |
| `polished_andesite_slab` | Polished Andesite Slab |  | slab |
| `polished_andesite_stairs` | Polished Andesite Stairs |  | stairs |
| `polished_basalt` | Polished Basalt |  | block |
| `polished_blackstone` | Polished Blackstone |  | block |
| `polished_blackstone_brick_slab` | Polished Blackstone Brick Slab |  | slab |
| `polished_blackstone_brick_stairs` | Polished Blackstone Brick Stairs |  | stairs |
| `polished_blackstone_brick_wall` | Polished Blackstone Brick Wall |  | wall |
| `polished_blackstone_bricks` | Polished Blackstone Bricks |  | block |
| `polished_blackstone_button` | Polished Blackstone Button |  | small |
| `polished_blackstone_pressure_plate` | Polished Blackstone Pressure Plate |  | thin |
| `polished_blackstone_slab` | Polished Blackstone Slab |  | slab |
| `polished_blackstone_stairs` | Polished Blackstone Stairs |  | stairs |
| `polished_blackstone_wall` | Polished Blackstone Wall |  | wall |
| `polished_deepslate` | Polished Deepslate |  | block |
| `polished_deepslate_slab` | Polished Deepslate Slab |  | slab |
| `polished_deepslate_stairs` | Polished Deepslate Stairs |  | stairs |
| `polished_deepslate_wall` | Polished Deepslate Wall |  | wall |
| `polished_diorite` | Polished Diorite |  | block |
| `polished_diorite_slab` | Polished Diorite Slab |  | slab |
| `polished_diorite_stairs` | Polished Diorite Stairs |  | stairs |
| `polished_granite` | Polished Granite |  | block |
| `polished_granite_slab` | Polished Granite Slab |  | slab |
| `polished_granite_stairs` | Polished Granite Stairs |  | stairs |
| `polished_tuff` | Polished Tuff |  | block |
| `polished_tuff_slab` | Polished Tuff Slab |  | slab |
| `polished_tuff_stairs` | Polished Tuff Stairs |  | stairs |
| `polished_tuff_wall` | Polished Tuff Wall |  | wall |
| `quartz_block` | Block of Quartz |  | block |
| `quartz_bricks` | Quartz Bricks |  | block |
| `quartz_pillar` | Quartz Pillar |  | block |
| `quartz_slab` | Quartz Slab |  | slab |
| `quartz_stairs` | Quartz Stairs |  | stairs |
| `red_nether_brick_slab` | Red Nether Brick Slab |  | slab |
| `red_nether_brick_stairs` | Red Nether Brick Stairs |  | stairs |
| `red_nether_brick_wall` | Red Nether Brick Wall |  | wall |
| `red_nether_bricks` | Red Nether Bricks | `red_nether_brick` | block |
| `red_sandstone` | Red Sandstone |  | block |
| `red_sandstone_slab` | Red Sandstone Slab |  | slab |
| `red_sandstone_stairs` | Red Sandstone Stairs |  | stairs |
| `red_sandstone_wall` | Red Sandstone Wall |  | wall |
| `reinforced_deepslate` | Reinforced Deepslate |  | block |
| `resin_block` | Block of Resin |  | block |
| `resin_brick_slab` | Resin Brick Slab |  | slab |
| `resin_brick_stairs` | Resin Brick Stairs |  | stairs |
| `resin_brick_wall` | Resin Brick Wall |  | wall |
| `resin_bricks` | Resin Bricks |  | block |
| `sandstone` | Sandstone |  | block |
| `sandstone_slab` | Sandstone Slab |  | slab |
| `sandstone_stairs` | Sandstone Stairs |  | stairs |
| `sandstone_wall` | Sandstone Wall |  | wall |
| `scaffolding` | Scaffolding |  | block |
| `smooth_basalt` | Smooth Basalt |  | block |
| `smooth_quartz` | Smooth Quartz Block |  | block |
| `smooth_quartz_slab` | Smooth Quartz Slab |  | slab |
| `smooth_quartz_stairs` | Smooth Quartz Stairs |  | stairs |
| `smooth_red_sandstone` | Smooth Red Sandstone |  | block |
| `smooth_red_sandstone_slab` | Smooth Red Sandstone Slab |  | slab |
| `smooth_red_sandstone_stairs` | Smooth Red Sandstone Stairs |  | stairs |
| `smooth_sandstone` | Smooth Sandstone |  | block |
| `smooth_sandstone_slab` | Smooth Sandstone Slab |  | slab |
| `smooth_sandstone_stairs` | Smooth Sandstone Stairs |  | stairs |
| `smooth_stone` | Smooth Stone |  | block |
| `smooth_stone_slab` | Smooth Stone Slab |  | slab |
| `spruce_door` | Spruce Door |  | door |
| `spruce_fence` | Spruce Fence |  | fence |
| `spruce_fence_gate` | Spruce Fence Gate |  | gate |
| `spruce_log` | Spruce Log |  | block |
| `spruce_planks` | Spruce Planks |  | block |
| `spruce_shelf` | Spruce Shelf |  | flat |
| `spruce_slab` | Spruce Slab |  | slab |
| `spruce_stairs` | Spruce Stairs |  | stairs |
| `spruce_trapdoor` | Spruce Trapdoor |  | trapdoor |
| `spruce_wood` | Spruce Wood |  | block |
| `stone` | Stone |  | block |
| `stone_brick_slab` | Stone Brick Slab |  | slab |
| `stone_brick_stairs` | Stone Brick Stairs |  | stairs |
| `stone_brick_wall` | Stone Brick Wall |  | wall |
| `stone_bricks` | Stone Bricks |  | block |
| `stone_button` | Stone Button |  | small |
| `stone_pressure_plate` | Stone Pressure Plate |  | thin |
| `stone_slab` | Stone Slab | `normal_stone_slab` | slab |
| `stone_stairs` | Stone Stairs | `normal_stone_stairs` | stairs |
| `stripped_acacia_log` | Stripped Acacia Log |  | block |
| `stripped_acacia_wood` | Stripped Acacia Wood |  | block |
| `stripped_bamboo_block` | Block of Stripped Bamboo |  | block |
| `stripped_birch_log` | Stripped Birch Log |  | block |
| `stripped_birch_wood` | Stripped Birch Wood |  | block |
| `stripped_cherry_log` | Stripped Cherry Log |  | block |
| `stripped_cherry_wood` | Stripped Cherry Wood |  | block |
| `stripped_crimson_hyphae` | Stripped Crimson Hyphae |  | block |
| `stripped_crimson_stem` | Stripped Crimson Stem |  | block |
| `stripped_dark_oak_log` | Stripped Dark Oak Log |  | block |
| `stripped_dark_oak_wood` | Stripped Dark Oak Wood |  | block |
| `stripped_jungle_log` | Stripped Jungle Log |  | block |
| `stripped_jungle_wood` | Stripped Jungle Wood |  | block |
| `stripped_mangrove_log` | Stripped Mangrove Log |  | block |
| `stripped_mangrove_wood` | Stripped Mangrove Wood |  | block |
| `stripped_oak_log` | Stripped Oak Log |  | block |
| `stripped_oak_wood` | Stripped Oak Wood |  | block |
| `stripped_pale_oak_log` | Stripped Pale Oak Log |  | block |
| `stripped_pale_oak_wood` | Stripped Pale Oak Wood |  | block |
| `stripped_spruce_log` | Stripped Spruce Log |  | block |
| `stripped_spruce_wood` | Stripped Spruce Wood |  | block |
| `stripped_warped_hyphae` | Stripped Warped Hyphae |  | block |
| `stripped_warped_stem` | Stripped Warped Stem |  | block |
| `tuff` | Tuff |  | block |
| `tuff_brick_slab` | Tuff Brick Slab |  | slab |
| `tuff_brick_stairs` | Tuff Brick Stairs |  | stairs |
| `tuff_brick_wall` | Tuff Brick Wall |  | wall |
| `tuff_bricks` | Tuff Bricks |  | block |
| `tuff_slab` | Tuff Slab |  | slab |
| `tuff_stairs` | Tuff Stairs |  | stairs |
| `tuff_wall` | Tuff Wall |  | wall |
| `warped_door` | Warped Door |  | door |
| `warped_fence` | Warped Fence |  | fence |
| `warped_fence_gate` | Warped Fence Gate |  | gate |
| `warped_hyphae` | Warped Hyphae |  | block |
| `warped_planks` | Warped Planks |  | block |
| `warped_shelf` | Warped Shelf |  | flat |
| `warped_slab` | Warped Slab |  | slab |
| `warped_stairs` | Warped Stairs |  | stairs |
| `warped_stem` | Warped Stem |  | block |
| `warped_trapdoor` | Warped Trapdoor |  | trapdoor |

## Trim & colour

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `black_concrete` | Black Concrete |  | block |
| `black_concrete_powder` | Black Concrete Powder |  | block |
| `black_glazed_terracotta` | Black Glazed Terracotta |  | block |
| `black_terracotta` | Black Terracotta |  | block |
| `blue_concrete` | Blue Concrete |  | block |
| `blue_concrete_powder` | Blue Concrete Powder |  | block |
| `blue_glazed_terracotta` | Blue Glazed Terracotta |  | block |
| `blue_terracotta` | Blue Terracotta |  | block |
| `brown_concrete` | Brown Concrete |  | block |
| `brown_concrete_powder` | Brown Concrete Powder |  | block |
| `brown_glazed_terracotta` | Brown Glazed Terracotta |  | block |
| `brown_terracotta` | Brown Terracotta |  | block |
| `chiseled_copper` | Chiseled Copper |  | block |
| `copper_block` | Block of Copper |  | block |
| `copper_door` | Copper Door |  | door |
| `copper_grate` | Copper Grate |  | block |
| `copper_trapdoor` | Copper Trapdoor |  | trapdoor |
| `cut_copper` | Cut Copper |  | block |
| `cut_copper_slab` | Cut Copper Slab |  | slab |
| `cut_copper_stairs` | Cut Copper Stairs |  | stairs |
| `cyan_concrete` | Cyan Concrete |  | block |
| `cyan_concrete_powder` | Cyan Concrete Powder |  | block |
| `cyan_glazed_terracotta` | Cyan Glazed Terracotta |  | block |
| `cyan_terracotta` | Cyan Terracotta |  | block |
| `dark_prismarine` | Dark Prismarine |  | block |
| `dark_prismarine_slab` | Dark Prismarine Slab |  | slab |
| `dark_prismarine_stairs` | Dark Prismarine Stairs |  | stairs |
| `exposed_chiseled_copper` | Exposed Chiseled Copper |  | block |
| `exposed_copper` | Exposed Copper |  | block |
| `exposed_copper_door` | Exposed Copper Door |  | door |
| `exposed_copper_grate` | Exposed Copper Grate |  | block |
| `exposed_copper_trapdoor` | Exposed Copper Trapdoor |  | trapdoor |
| `exposed_cut_copper` | Exposed Cut Copper |  | block |
| `exposed_cut_copper_slab` | Exposed Cut Copper Slab |  | slab |
| `exposed_cut_copper_stairs` | Exposed Cut Copper Stairs |  | stairs |
| `gray_concrete` | Gray Concrete |  | block |
| `gray_concrete_powder` | Gray Concrete Powder |  | block |
| `gray_glazed_terracotta` | Gray Glazed Terracotta |  | block |
| `gray_terracotta` | Gray Terracotta |  | block |
| `green_concrete` | Green Concrete |  | block |
| `green_concrete_powder` | Green Concrete Powder |  | block |
| `green_glazed_terracotta` | Green Glazed Terracotta |  | block |
| `green_terracotta` | Green Terracotta |  | block |
| `light_blue_concrete` | Light Blue Concrete |  | block |
| `light_blue_concrete_powder` | Light Blue Concrete Powder |  | block |
| `light_blue_glazed_terracotta` | Light Blue Glazed Terracotta |  | block |
| `light_blue_terracotta` | Light Blue Terracotta |  | block |
| `light_gray_concrete` | Light Gray Concrete |  | block |
| `light_gray_concrete_powder` | Light Gray Concrete Powder |  | block |
| `light_gray_glazed_terracotta` | Light Gray Glazed Terracotta | `silver_glazed_terracotta` | block |
| `light_gray_terracotta` | Light Gray Terracotta |  | block |
| `lime_concrete` | Lime Concrete |  | block |
| `lime_concrete_powder` | Lime Concrete Powder |  | block |
| `lime_glazed_terracotta` | Lime Glazed Terracotta |  | block |
| `lime_terracotta` | Lime Terracotta |  | block |
| `magenta_concrete` | Magenta Concrete |  | block |
| `magenta_concrete_powder` | Magenta Concrete Powder |  | block |
| `magenta_glazed_terracotta` | Magenta Glazed Terracotta |  | block |
| `magenta_terracotta` | Magenta Terracotta |  | block |
| `orange_concrete` | Orange Concrete |  | block |
| `orange_concrete_powder` | Orange Concrete Powder |  | block |
| `orange_glazed_terracotta` | Orange Glazed Terracotta |  | block |
| `orange_terracotta` | Orange Terracotta |  | block |
| `oxidized_chiseled_copper` | Oxidized Chiseled Copper |  | block |
| `oxidized_copper` | Oxidized Copper |  | block |
| `oxidized_copper_door` | Oxidized Copper Door |  | door |
| `oxidized_copper_grate` | Oxidized Copper Grate |  | block |
| `oxidized_copper_trapdoor` | Oxidized Copper Trapdoor |  | trapdoor |
| `oxidized_cut_copper` | Oxidized Cut Copper |  | block |
| `oxidized_cut_copper_slab` | Oxidized Cut Copper Slab |  | slab |
| `oxidized_cut_copper_stairs` | Oxidized Cut Copper Stairs |  | stairs |
| `pink_concrete` | Pink Concrete |  | block |
| `pink_concrete_powder` | Pink Concrete Powder |  | block |
| `pink_glazed_terracotta` | Pink Glazed Terracotta |  | block |
| `pink_terracotta` | Pink Terracotta |  | block |
| `prismarine` | Prismarine |  | block |
| `prismarine_brick_slab` | Prismarine Brick Slab |  | slab |
| `prismarine_brick_stairs` | Prismarine Brick Stairs | `prismarine_bricks_stairs` | stairs |
| `prismarine_bricks` | Prismarine Bricks |  | block |
| `prismarine_slab` | Prismarine Slab |  | slab |
| `prismarine_stairs` | Prismarine Stairs |  | stairs |
| `prismarine_wall` | Prismarine Wall |  | wall |
| `purple_concrete` | Purple Concrete |  | block |
| `purple_concrete_powder` | Purple Concrete Powder |  | block |
| `purple_glazed_terracotta` | Purple Glazed Terracotta |  | block |
| `purple_terracotta` | Purple Terracotta |  | block |
| `purpur_block` | Purpur Block |  | block |
| `purpur_pillar` | Purpur Pillar |  | block |
| `purpur_slab` | Purpur Slab |  | slab |
| `purpur_stairs` | Purpur Stairs |  | stairs |
| `red_concrete` | Red Concrete |  | block |
| `red_concrete_powder` | Red Concrete Powder |  | block |
| `red_glazed_terracotta` | Red Glazed Terracotta |  | block |
| `red_terracotta` | Red Terracotta |  | block |
| `terracotta` | Terracotta | `hardened_clay` | block |
| `waxed_chiseled_copper` | Waxed Chiseled Copper |  | block |
| `waxed_copper_block` | Waxed Block of Copper | `waxed_copper` | block |
| `waxed_copper_door` | Waxed Copper Door |  | door |
| `waxed_copper_grate` | Waxed Copper Grate |  | block |
| `waxed_copper_trapdoor` | Waxed Copper Trapdoor |  | trapdoor |
| `waxed_cut_copper` | Waxed Cut Copper |  | block |
| `waxed_cut_copper_slab` | Waxed Cut Copper Slab |  | slab |
| `waxed_cut_copper_stairs` | Waxed Cut Copper Stairs |  | stairs |
| `waxed_exposed_chiseled_copper` | Waxed Exposed Chiseled Copper |  | block |
| `waxed_exposed_copper` | Waxed Exposed Copper |  | block |
| `waxed_exposed_copper_door` | Waxed Exposed Copper Door |  | door |
| `waxed_exposed_copper_grate` | Waxed Exposed Copper Grate |  | block |
| `waxed_exposed_copper_trapdoor` | Waxed Exposed Copper Trapdoor |  | trapdoor |
| `waxed_exposed_cut_copper` | Waxed Exposed Cut Copper |  | block |
| `waxed_exposed_cut_copper_slab` | Waxed Exposed Cut Copper Slab |  | slab |
| `waxed_exposed_cut_copper_stairs` | Waxed Exposed Cut Copper Stairs |  | stairs |
| `waxed_oxidized_chiseled_copper` | Waxed Oxidized Chiseled Copper |  | block |
| `waxed_oxidized_copper` | Waxed Oxidized Copper |  | block |
| `waxed_oxidized_copper_door` | Waxed Oxidized Copper Door |  | door |
| `waxed_oxidized_copper_grate` | Waxed Oxidized Copper Grate |  | block |
| `waxed_oxidized_copper_trapdoor` | Waxed Oxidized Copper Trapdoor |  | trapdoor |
| `waxed_oxidized_cut_copper` | Waxed Oxidized Cut Copper |  | block |
| `waxed_oxidized_cut_copper_slab` | Waxed Oxidized Cut Copper Slab |  | slab |
| `waxed_oxidized_cut_copper_stairs` | Waxed Oxidized Cut Copper Stairs |  | stairs |
| `waxed_weathered_chiseled_copper` | Waxed Weathered Chiseled Copper |  | block |
| `waxed_weathered_copper` | Waxed Weathered Copper |  | block |
| `waxed_weathered_copper_door` | Waxed Weathered Copper Door |  | door |
| `waxed_weathered_copper_grate` | Waxed Weathered Copper Grate |  | block |
| `waxed_weathered_copper_trapdoor` | Waxed Weathered Copper Trapdoor |  | trapdoor |
| `waxed_weathered_cut_copper` | Waxed Weathered Cut Copper |  | block |
| `waxed_weathered_cut_copper_slab` | Waxed Weathered Cut Copper Slab |  | slab |
| `waxed_weathered_cut_copper_stairs` | Waxed Weathered Cut Copper Stairs |  | stairs |
| `weathered_chiseled_copper` | Weathered Chiseled Copper |  | block |
| `weathered_copper` | Weathered Copper |  | block |
| `weathered_copper_door` | Weathered Copper Door |  | door |
| `weathered_copper_grate` | Weathered Copper Grate |  | block |
| `weathered_copper_trapdoor` | Weathered Copper Trapdoor |  | trapdoor |
| `weathered_cut_copper` | Weathered Cut Copper |  | block |
| `weathered_cut_copper_slab` | Weathered Cut Copper Slab |  | slab |
| `weathered_cut_copper_stairs` | Weathered Cut Copper Stairs |  | stairs |
| `white_concrete` | White Concrete |  | block |
| `white_concrete_powder` | White Concrete Powder |  | block |
| `white_glazed_terracotta` | White Glazed Terracotta |  | block |
| `white_terracotta` | White Terracotta |  | block |
| `yellow_concrete` | Yellow Concrete |  | block |
| `yellow_concrete_powder` | Yellow Concrete Powder |  | block |
| `yellow_glazed_terracotta` | Yellow Glazed Terracotta |  | block |
| `yellow_terracotta` | Yellow Terracotta |  | block |

## Wool

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `black_banner` | Black Banner | `standing_banner` | flat |
| `black_bed` | Black Bed | `bed` | slab |
| `black_carpet` | Black Carpet |  | thin |
| `black_wall_banner` | Black Banner | `wall_banner` | flat |
| `black_wool` | Black Wool |  | block |
| `blue_banner` | Blue Banner | `standing_banner` | flat |
| `blue_bed` | Blue Bed | `bed` | slab |
| `blue_carpet` | Blue Carpet |  | thin |
| `blue_wall_banner` | Blue Banner | `wall_banner` | flat |
| `blue_wool` | Blue Wool |  | block |
| `brown_banner` | Brown Banner | `standing_banner` | flat |
| `brown_bed` | Brown Bed | `bed` | slab |
| `brown_carpet` | Brown Carpet |  | thin |
| `brown_wall_banner` | Brown Banner | `wall_banner` | flat |
| `brown_wool` | Brown Wool |  | block |
| `cyan_banner` | Cyan Banner | `standing_banner` | flat |
| `cyan_bed` | Cyan Bed | `bed` | slab |
| `cyan_carpet` | Cyan Carpet |  | thin |
| `cyan_wall_banner` | Cyan Banner | `wall_banner` | flat |
| `cyan_wool` | Cyan Wool |  | block |
| `gray_banner` | Gray Banner | `standing_banner` | flat |
| `gray_bed` | Gray Bed | `bed` | slab |
| `gray_carpet` | Gray Carpet |  | thin |
| `gray_wall_banner` | Gray Banner | `wall_banner` | flat |
| `gray_wool` | Gray Wool |  | block |
| `green_banner` | Green Banner | `standing_banner` | flat |
| `green_bed` | Green Bed | `bed` | slab |
| `green_carpet` | Green Carpet |  | thin |
| `green_wall_banner` | Green Banner | `wall_banner` | flat |
| `green_wool` | Green Wool |  | block |
| `light_blue_banner` | Light Blue Banner | `standing_banner` | flat |
| `light_blue_bed` | Light Blue Bed | `bed` | slab |
| `light_blue_carpet` | Light Blue Carpet |  | thin |
| `light_blue_wall_banner` | Light Blue Banner | `wall_banner` | flat |
| `light_blue_wool` | Light Blue Wool |  | block |
| `light_gray_banner` | Light Gray Banner | `standing_banner` | flat |
| `light_gray_bed` | Light Gray Bed | `bed` | slab |
| `light_gray_carpet` | Light Gray Carpet |  | thin |
| `light_gray_wall_banner` | Light Gray Banner | `wall_banner` | flat |
| `light_gray_wool` | Light Gray Wool |  | block |
| `lime_banner` | Lime Banner | `standing_banner` | flat |
| `lime_bed` | Lime Bed | `bed` | slab |
| `lime_carpet` | Lime Carpet |  | thin |
| `lime_wall_banner` | Lime Banner | `wall_banner` | flat |
| `lime_wool` | Lime Wool |  | block |
| `magenta_banner` | Magenta Banner | `standing_banner` | flat |
| `magenta_bed` | Magenta Bed | `bed` | slab |
| `magenta_carpet` | Magenta Carpet |  | thin |
| `magenta_wall_banner` | Magenta Banner | `wall_banner` | flat |
| `magenta_wool` | Magenta Wool |  | block |
| `orange_banner` | Orange Banner | `standing_banner` | flat |
| `orange_bed` | Orange Bed | `bed` | slab |
| `orange_carpet` | Orange Carpet |  | thin |
| `orange_wall_banner` | Orange Banner | `wall_banner` | flat |
| `orange_wool` | Orange Wool |  | block |
| `pink_banner` | Pink Banner | `standing_banner` | flat |
| `pink_bed` | Pink Bed | `bed` | slab |
| `pink_carpet` | Pink Carpet |  | thin |
| `pink_wall_banner` | Pink Banner | `wall_banner` | flat |
| `pink_wool` | Pink Wool |  | block |
| `purple_banner` | Purple Banner | `standing_banner` | flat |
| `purple_bed` | Purple Bed | `bed` | slab |
| `purple_carpet` | Purple Carpet |  | thin |
| `purple_wall_banner` | Purple Banner | `wall_banner` | flat |
| `purple_wool` | Purple Wool |  | block |
| `red_banner` | Red Banner | `standing_banner` | flat |
| `red_bed` | Red Bed | `bed` | slab |
| `red_carpet` | Red Carpet |  | thin |
| `red_wall_banner` | Red Banner | `wall_banner` | flat |
| `red_wool` | Red Wool |  | block |
| `white_banner` | White Banner | `standing_banner` | flat |
| `white_bed` | White Bed | `bed` | slab |
| `white_carpet` | White Carpet |  | thin |
| `white_wall_banner` | White Banner | `wall_banner` | flat |
| `white_wool` | White Wool |  | block |
| `yellow_banner` | Yellow Banner | `standing_banner` | flat |
| `yellow_bed` | Yellow Bed | `bed` | slab |
| `yellow_carpet` | Yellow Carpet |  | thin |
| `yellow_wall_banner` | Yellow Banner | `wall_banner` | flat |
| `yellow_wool` | Yellow Wool |  | block |

## Glass

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `black_stained_glass` | Black Stained Glass |  | block |
| `black_stained_glass_pane` | Black Stained Glass Pane |  | pane |
| `blue_stained_glass` | Blue Stained Glass |  | block |
| `blue_stained_glass_pane` | Blue Stained Glass Pane |  | pane |
| `brown_stained_glass` | Brown Stained Glass |  | block |
| `brown_stained_glass_pane` | Brown Stained Glass Pane |  | pane |
| `cyan_stained_glass` | Cyan Stained Glass |  | block |
| `cyan_stained_glass_pane` | Cyan Stained Glass Pane |  | pane |
| `glass` | Glass |  | block |
| `glass_pane` | Glass Pane |  | pane |
| `gray_stained_glass` | Gray Stained Glass |  | block |
| `gray_stained_glass_pane` | Gray Stained Glass Pane |  | pane |
| `green_stained_glass` | Green Stained Glass |  | block |
| `green_stained_glass_pane` | Green Stained Glass Pane |  | pane |
| `light_blue_stained_glass` | Light Blue Stained Glass |  | block |
| `light_blue_stained_glass_pane` | Light Blue Stained Glass Pane |  | pane |
| `light_gray_stained_glass` | Light Gray Stained Glass |  | block |
| `light_gray_stained_glass_pane` | Light Gray Stained Glass Pane |  | pane |
| `lime_stained_glass` | Lime Stained Glass |  | block |
| `lime_stained_glass_pane` | Lime Stained Glass Pane |  | pane |
| `magenta_stained_glass` | Magenta Stained Glass |  | block |
| `magenta_stained_glass_pane` | Magenta Stained Glass Pane |  | pane |
| `orange_stained_glass` | Orange Stained Glass |  | block |
| `orange_stained_glass_pane` | Orange Stained Glass Pane |  | pane |
| `pink_stained_glass` | Pink Stained Glass |  | block |
| `pink_stained_glass_pane` | Pink Stained Glass Pane |  | pane |
| `purple_stained_glass` | Purple Stained Glass |  | block |
| `purple_stained_glass_pane` | Purple Stained Glass Pane |  | pane |
| `red_stained_glass` | Red Stained Glass |  | block |
| `red_stained_glass_pane` | Red Stained Glass Pane |  | pane |
| `tinted_glass` | Tinted Glass |  | block |
| `white_stained_glass` | White Stained Glass |  | block |
| `white_stained_glass_pane` | White Stained Glass Pane |  | pane |
| `yellow_stained_glass` | Yellow Stained Glass |  | block |
| `yellow_stained_glass_pane` | Yellow Stained Glass Pane |  | pane |

## Light & detail

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `acacia_hanging_sign` | Acacia Hanging Sign |  | flat |
| `acacia_sign` | Acacia Sign | `acacia_standing_sign` | flat |
| `acacia_wall_hanging_sign` | Acacia Hanging Sign | `acacia_hanging_sign` | flat |
| `acacia_wall_sign` | Acacia Sign |  | flat |
| `amethyst_block` | Block of Amethyst |  | block |
| `bamboo_hanging_sign` | Bamboo Hanging Sign |  | flat |
| `bamboo_sign` | Bamboo Sign | `bamboo_standing_sign` | flat |
| `bamboo_wall_hanging_sign` | Bamboo Hanging Sign | `bamboo_hanging_sign` | flat |
| `bamboo_wall_sign` | Bamboo Sign |  | flat |
| `beacon` | Beacon |  | block |
| `bell` | Bell |  | lantern |
| `birch_hanging_sign` | Birch Hanging Sign |  | flat |
| `birch_sign` | Birch Sign | `birch_standing_sign` | flat |
| `birch_wall_hanging_sign` | Birch Hanging Sign | `birch_hanging_sign` | flat |
| `birch_wall_sign` | Birch Sign |  | flat |
| `black_candle` | Black Candle |  | small |
| `black_candle_cake` | Cake with Black Candle |  | slab |
| `blue_candle` | Blue Candle |  | small |
| `blue_candle_cake` | Cake with Blue Candle |  | slab |
| `bookshelf` | Bookshelf |  | block |
| `brown_candle` | Brown Candle |  | small |
| `brown_candle_cake` | Cake with Brown Candle |  | slab |
| `cake` | Cake |  | slab |
| `campfire` | Campfire |  | slab |
| `candle` | Candle |  | small |
| `candle_cake` | Cake with Candle |  | slab |
| `cherry_hanging_sign` | Cherry Hanging Sign |  | flat |
| `cherry_sign` | Cherry Sign | `cherry_standing_sign` | flat |
| `cherry_wall_hanging_sign` | Cherry Hanging Sign | `cherry_hanging_sign` | flat |
| `cherry_wall_sign` | Cherry Sign |  | flat |
| `chiseled_bookshelf` | Chiseled Bookshelf |  | block |
| `coal_block` | Block of Coal |  | block |
| `conduit` | Conduit |  | head |
| `copper_bars` | Copper Bars |  | pane |
| `copper_bulb` | Copper Bulb |  | block |
| `copper_chain` | Copper Chain |  | rod |
| `copper_golem_statue` | Copper Golem Statue |  | head |
| `copper_lantern` | Copper Lantern |  | lantern |
| `copper_torch` | Copper Torch |  | torch |
| `copper_wall_torch` | Copper Torch | `copper_torch` | torch |
| `creeper_head` | Creeper Head |  | head |
| `creeper_wall_head` | Creeper Head | `creeper_head` | head |
| `crimson_hanging_sign` | Crimson Hanging Sign |  | flat |
| `crimson_sign` | Crimson Sign | `crimson_standing_sign` | flat |
| `crimson_wall_hanging_sign` | Crimson Hanging Sign | `crimson_hanging_sign` | flat |
| `crimson_wall_sign` | Crimson Sign |  | flat |
| `cyan_candle` | Cyan Candle |  | small |
| `cyan_candle_cake` | Cake with Cyan Candle |  | slab |
| `dark_oak_hanging_sign` | Dark Oak Hanging Sign |  | flat |
| `dark_oak_sign` | Dark Oak Sign | `darkoak_standing_sign` | flat |
| `dark_oak_wall_hanging_sign` | Dark Oak Hanging Sign | `dark_oak_hanging_sign` | flat |
| `dark_oak_wall_sign` | Dark Oak Sign | `darkoak_wall_sign` | flat |
| `decorated_pot` | Decorated Pot |  | head |
| `diamond_block` | Block of Diamond |  | block |
| `dragon_egg` | Dragon Egg |  | head |
| `dragon_head` | Dragon Head |  | head |
| `dragon_wall_head` | Dragon Head | `dragon_head` | head |
| `dried_ghast` | Dried Ghast |  | head |
| `emerald_block` | Block of Emerald |  | block |
| `end_rod` | End Rod |  | rod |
| `exposed_copper_bars` | Exposed Copper Bars |  | pane |
| `exposed_copper_bulb` | Exposed Copper Bulb |  | block |
| `exposed_copper_chain` | Exposed Copper Chain |  | rod |
| `exposed_copper_golem_statue` | Exposed Copper Golem Statue |  | head |
| `exposed_copper_lantern` | Exposed Copper Lantern |  | lantern |
| `fire` | Fire |  | plant |
| `flower_pot` | Flower Pot |  | pot |
| `glowstone` | Glowstone |  | block |
| `gold_block` | Block of Gold |  | block |
| `gray_candle` | Gray Candle |  | small |
| `gray_candle_cake` | Cake with Gray Candle |  | slab |
| `green_candle` | Green Candle |  | small |
| `green_candle_cake` | Cake with Green Candle |  | slab |
| `heavy_core` | Heavy Core |  | head |
| `iron_bars` | Iron Bars |  | rod |
| `iron_block` | Block of Iron |  | block |
| `iron_chain` | Iron Chain |  | rod |
| `jack_o_lantern` | Jack o'Lantern | `lit_pumpkin` | block |
| `jungle_hanging_sign` | Jungle Hanging Sign |  | flat |
| `jungle_sign` | Jungle Sign | `jungle_standing_sign` | flat |
| `jungle_wall_hanging_sign` | Jungle Hanging Sign | `jungle_hanging_sign` | flat |
| `jungle_wall_sign` | Jungle Sign |  | flat |
| `lantern` | Lantern |  | lantern |
| `lapis_block` | Block of Lapis Lazuli |  | block |
| `light_blue_candle` | Light Blue Candle |  | small |
| `light_blue_candle_cake` | Cake with Light Blue Candle |  | slab |
| `light_gray_candle` | Light Gray Candle |  | small |
| `light_gray_candle_cake` | Cake with Light Gray Candle |  | slab |
| `lime_candle` | Lime Candle |  | small |
| `lime_candle_cake` | Cake with Lime Candle |  | slab |
| `magenta_candle` | Magenta Candle |  | small |
| `magenta_candle_cake` | Cake with Magenta Candle |  | slab |
| `mangrove_hanging_sign` | Mangrove Hanging Sign |  | flat |
| `mangrove_sign` | Mangrove Sign | `mangrove_standing_sign` | flat |
| `mangrove_wall_hanging_sign` | Mangrove Hanging Sign | `mangrove_hanging_sign` | flat |
| `mangrove_wall_sign` | Mangrove Sign |  | flat |
| `netherite_block` | Block of Netherite |  | block |
| `oak_hanging_sign` | Oak Hanging Sign |  | flat |
| `oak_sign` | Oak Sign | `standing_sign` | flat |
| `oak_wall_hanging_sign` | Oak Hanging Sign | `oak_hanging_sign` | flat |
| `oak_wall_sign` | Oak Sign | `wall_sign` | flat |
| `ochre_froglight` | Ochre Froglight |  | block |
| `orange_candle` | Orange Candle |  | small |
| `orange_candle_cake` | Cake with Orange Candle |  | slab |
| `oxidized_copper_bars` | Oxidized Copper Bars |  | pane |
| `oxidized_copper_bulb` | Oxidized Copper Bulb |  | block |
| `oxidized_copper_chain` | Oxidized Copper Chain |  | rod |
| `oxidized_copper_golem_statue` | Oxidized Copper Golem Statue |  | head |
| `oxidized_copper_lantern` | Oxidized Copper Lantern |  | lantern |
| `pale_oak_hanging_sign` | Pale Oak Hanging Sign |  | flat |
| `pale_oak_sign` | Pale Oak Sign | `pale_oak_standing_sign` | flat |
| `pale_oak_wall_hanging_sign` | Pale Oak Hanging Sign | `pale_oak_hanging_sign` | flat |
| `pale_oak_wall_sign` | Pale Oak Sign |  | flat |
| `pearlescent_froglight` | Pearlescent Froglight |  | block |
| `piglin_head` | Piglin Head |  | head |
| `piglin_wall_head` | Piglin Head | `piglin_head` | head |
| `pink_candle` | Pink Candle |  | lantern |
| `pink_candle_cake` | Cake with Pink Candle |  | slab |
| `player_head` | Player Head |  | head |
| `player_wall_head` | Player Head | `player_head` | head |
| `potted_acacia_sapling` | Potted Acacia Sapling | `flower_pot` | pot |
| `potted_allium` | Potted Allium | `flower_pot` | pot |
| `potted_azalea_bush` | Potted Azalea | `flower_pot` | pot |
| `potted_azure_bluet` | Potted Azure Bluet | `flower_pot` | pot |
| `potted_bamboo` | Potted Bamboo | `flower_pot` | pot |
| `potted_birch_sapling` | Potted Birch Sapling | `flower_pot` | pot |
| `potted_blue_orchid` | Potted Blue Orchid | `flower_pot` | pot |
| `potted_brown_mushroom` | Potted Brown Mushroom | `flower_pot` | pot |
| `potted_cactus` | Potted Cactus | `flower_pot` | pot |
| `potted_cherry_sapling` | Potted Cherry Sapling | `flower_pot` | pot |
| `potted_closed_eyeblossom` | Potted Closed Eyeblossom | `flower_pot` | pot |
| `potted_cornflower` | Potted Cornflower | `flower_pot` | pot |
| `potted_crimson_fungus` | Potted Crimson Fungus | `flower_pot` | pot |
| `potted_crimson_roots` | Potted Crimson Roots | `flower_pot` | pot |
| `potted_dandelion` | Potted Dandelion | `flower_pot` | pot |
| `potted_dark_oak_sapling` | Potted Dark Oak Sapling | `flower_pot` | pot |
| `potted_dead_bush` | Potted Dead Bush | `flower_pot` | pot |
| `potted_fern` | Potted Fern | `flower_pot` | pot |
| `potted_flowering_azalea_bush` | Potted Flowering Azalea | `flower_pot` | pot |
| `potted_golden_dandelion` | Potted Golden Dandelion | `flower_pot` | pot |
| `potted_jungle_sapling` | Potted Jungle Sapling | `flower_pot` | pot |
| `potted_lily_of_the_valley` | Potted Lily of the Valley | `flower_pot` | pot |
| `potted_mangrove_propagule` | Potted Mangrove Propagule | `flower_pot` | pot |
| `potted_oak_sapling` | Potted Oak Sapling | `flower_pot` | pot |
| `potted_open_eyeblossom` | Potted Open Eyeblossom | `flower_pot` | pot |
| `potted_orange_tulip` | Potted Orange Tulip | `flower_pot` | pot |
| `potted_oxeye_daisy` | Potted Oxeye Daisy | `flower_pot` | pot |
| `potted_pale_oak_sapling` | Potted Pale Oak Sapling | `flower_pot` | pot |
| `potted_pink_tulip` | Potted Pink Tulip | `flower_pot` | pot |
| `potted_poppy` | Potted Poppy | `flower_pot` | pot |
| `potted_red_mushroom` | Potted Red Mushroom | `flower_pot` | pot |
| `potted_red_tulip` | Potted Red Tulip | `flower_pot` | pot |
| `potted_spruce_sapling` | Potted Spruce Sapling | `flower_pot` | pot |
| `potted_torchflower` | Potted Torchflower | `flower_pot` | pot |
| `potted_warped_fungus` | Potted Warped Fungus | `flower_pot` | pot |
| `potted_warped_roots` | Potted Warped Roots | `flower_pot` | pot |
| `potted_white_tulip` | Potted White Tulip | `flower_pot` | pot |
| `potted_wither_rose` | Potted Wither Rose | `flower_pot` | pot |
| `purple_candle` | Purple Candle |  | small |
| `purple_candle_cake` | Cake with Purple Candle |  | slab |
| `raw_copper_block` | Block of Raw Copper |  | block |
| `raw_gold_block` | Block of Raw Gold |  | block |
| `raw_iron_block` | Block of Raw Iron |  | block |
| `red_candle` | Red Candle |  | small |
| `red_candle_cake` | Cake with Red Candle |  | slab |
| `sea_lantern` | Sea Lantern |  | block |
| `shroomlight` | Shroomlight |  | block |
| `skeleton_skull` | Skeleton Skull |  | head |
| `skeleton_wall_skull` | Skeleton Skull | `skeleton_skull` | head |
| `soul_campfire` | Soul Campfire |  | slab |
| `soul_fire` | Soul Fire |  | plant |
| `soul_lantern` | Soul Lantern |  | lantern |
| `soul_torch` | Soul Torch |  | torch |
| `soul_wall_torch` | Soul Torch | `soul_torch` | torch |
| `spruce_hanging_sign` | Spruce Hanging Sign |  | flat |
| `spruce_sign` | Spruce Sign | `spruce_standing_sign` | flat |
| `spruce_wall_hanging_sign` | Spruce Hanging Sign | `spruce_hanging_sign` | flat |
| `spruce_wall_sign` | Spruce Sign |  | flat |
| `torch` | Torch |  | torch |
| `verdant_froglight` | Verdant Froglight |  | block |
| `wall_torch` | Torch | `torch` | torch |
| `warped_hanging_sign` | Warped Hanging Sign |  | flat |
| `warped_sign` | Warped Sign | `warped_standing_sign` | flat |
| `warped_wall_hanging_sign` | Warped Hanging Sign | `warped_hanging_sign` | flat |
| `warped_wall_sign` | Warped Sign |  | flat |
| `waxed_copper_bars` | Waxed Copper Bars |  | pane |
| `waxed_copper_bulb` | Waxed Copper Bulb |  | block |
| `waxed_copper_chain` | Waxed Copper Chain |  | rod |
| `waxed_copper_golem_statue` | Waxed Copper Golem Statue |  | head |
| `waxed_copper_lantern` | Waxed Copper Lantern |  | lantern |
| `waxed_exposed_copper_bars` | Waxed Exposed Copper Bars |  | pane |
| `waxed_exposed_copper_bulb` | Waxed Exposed Copper Bulb |  | block |
| `waxed_exposed_copper_chain` | Waxed Exposed Copper Chain |  | rod |
| `waxed_exposed_copper_golem_statue` | Waxed Exposed Copper Golem Statue |  | head |
| `waxed_exposed_copper_lantern` | Waxed Exposed Copper Lantern |  | lantern |
| `waxed_oxidized_copper_bars` | Waxed Oxidized Copper Bars |  | pane |
| `waxed_oxidized_copper_bulb` | Waxed Oxidized Copper Bulb |  | block |
| `waxed_oxidized_copper_chain` | Waxed Oxidized Copper Chain |  | rod |
| `waxed_oxidized_copper_golem_statue` | Waxed Oxidized Copper Golem Statue |  | head |
| `waxed_oxidized_copper_lantern` | Waxed Oxidized Copper Lantern |  | lantern |
| `waxed_weathered_copper_bars` | Waxed Weathered Copper Bars |  | pane |
| `waxed_weathered_copper_bulb` | Waxed Weathered Copper Bulb |  | block |
| `waxed_weathered_copper_chain` | Waxed Weathered Copper Chain |  | rod |
| `waxed_weathered_copper_golem_statue` | Waxed Weathered Copper Golem Statue |  | head |
| `waxed_weathered_copper_lantern` | Waxed Weathered Copper Lantern |  | lantern |
| `weathered_copper_bars` | Weathered Copper Bars |  | pane |
| `weathered_copper_bulb` | Weathered Copper Bulb |  | block |
| `weathered_copper_chain` | Weathered Copper Chain |  | rod |
| `weathered_copper_golem_statue` | Weathered Copper Golem Statue |  | head |
| `weathered_copper_lantern` | Weathered Copper Lantern |  | lantern |
| `white_candle` | White Candle |  | small |
| `white_candle_cake` | Cake with White Candle |  | slab |
| `wither_skeleton_skull` | Wither Skeleton Skull |  | head |
| `wither_skeleton_wall_skull` | Wither Skeleton Skull | `wither_skeleton_skull` | head |
| `yellow_candle` | Yellow Candle |  | small |
| `yellow_candle_cake` | Cake with Yellow Candle |  | slab |
| `zombie_head` | Zombie Head |  | head |
| `zombie_wall_head` | Zombie Head | `zombie_head` | head |

## Garden

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `acacia_leaves` | Acacia Leaves |  | block |
| `acacia_sapling` | Acacia Sapling |  | plant |
| `allium` | Allium |  | plant |
| `amethyst_cluster` | Amethyst Cluster |  | small |
| `ancient_debris` | Ancient Debris |  | block |
| `attached_melon_stem` | Attached Melon Stem | `melon_stem` | plant |
| `attached_pumpkin_stem` | Attached Pumpkin Stem | `pumpkin_stem` | plant |
| `azalea` | Azalea |  | block |
| `azalea_leaves` | Azalea Leaves |  | block |
| `azure_bluet` | Azure Bluet |  | plant |
| `bamboo` | Bamboo |  | wall |
| `bamboo_sapling` | Bamboo Shoot |  | plant |
| `bee_nest` | Bee Nest |  | block |
| `beetroots` | Beetroots | `beetroot` | plant |
| `big_dripleaf` | Big Dripleaf |  | block |
| `big_dripleaf_stem` | Big Dripleaf Stem | `big_dripleaf` | wall |
| `birch_leaves` | Birch Leaves |  | block |
| `birch_sapling` | Birch Sapling |  | plant |
| `blue_ice` | Blue Ice |  | block |
| `blue_orchid` | Blue Orchid |  | plant |
| `bone_block` | Bone Block |  | block |
| `brain_coral` | Brain Coral |  | plant |
| `brain_coral_block` | Brain Coral Block |  | block |
| `brain_coral_fan` | Brain Coral Fan |  | plant |
| `brain_coral_wall_fan` | Brain Coral Wall Fan |  | flat |
| `brown_mushroom` | Brown Mushroom |  | plant |
| `brown_mushroom_block` | Brown Mushroom Block |  | block |
| `bubble_coral` | Bubble Coral |  | plant |
| `bubble_coral_block` | Bubble Coral Block |  | block |
| `bubble_coral_fan` | Bubble Coral Fan |  | plant |
| `bubble_coral_wall_fan` | Bubble Coral Wall Fan |  | flat |
| `budding_amethyst` | Budding Amethyst |  | block |
| `bush` | Bush |  | plant |
| `cactus` | Cactus |  | wall |
| `cactus_flower` | Cactus Flower |  | plant |
| `carrots` | Carrots |  | plant |
| `carved_pumpkin` | Carved Pumpkin |  | block |
| `cave_vines` | Cave Vines |  | plant |
| `cave_vines_plant` | Cave Vines Plant | `cave_vines` | plant |
| `cherry_leaves` | Cherry Leaves |  | block |
| `cherry_sapling` | Cherry Sapling |  | plant |
| `chorus_flower` | Chorus Flower |  | block |
| `chorus_plant` | Chorus Plant |  | wall |
| `clay` | Clay |  | block |
| `closed_eyeblossom` | Closed Eyeblossom |  | plant |
| `coal_ore` | Coal Ore |  | block |
| `coarse_dirt` | Coarse Dirt |  | block |
| `cobweb` | Cobweb | `web` | plant |
| `cocoa` | Cocoa |  | block |
| `copper_ore` | Copper Ore |  | block |
| `cornflower` | Cornflower |  | plant |
| `creaking_heart` | Creaking Heart |  | block |
| `crimson_fungus` | Crimson Fungus |  | plant |
| `crimson_nylium` | Crimson Nylium |  | block |
| `crimson_roots` | Crimson Roots |  | plant |
| `dandelion` | Dandelion |  | plant |
| `dark_oak_leaves` | Dark Oak Leaves |  | block |
| `dark_oak_sapling` | Dark Oak Sapling |  | plant |
| `dead_brain_coral` | Dead Brain Coral |  | plant |
| `dead_brain_coral_block` | Dead Brain Coral Block |  | block |
| `dead_brain_coral_fan` | Dead Brain Coral Fan |  | plant |
| `dead_brain_coral_wall_fan` | Dead Brain Coral Wall Fan |  | flat |
| `dead_bubble_coral` | Dead Bubble Coral |  | plant |
| `dead_bubble_coral_block` | Dead Bubble Coral Block |  | block |
| `dead_bubble_coral_fan` | Dead Bubble Coral Fan |  | plant |
| `dead_bubble_coral_wall_fan` | Dead Bubble Coral Wall Fan |  | flat |
| `dead_bush` | Dead Bush | `deadbush` | plant |
| `dead_fire_coral` | Dead Fire Coral |  | plant |
| `dead_fire_coral_block` | Dead Fire Coral Block |  | block |
| `dead_fire_coral_fan` | Dead Fire Coral Fan |  | plant |
| `dead_fire_coral_wall_fan` | Dead Fire Coral Wall Fan |  | flat |
| `dead_horn_coral` | Dead Horn Coral |  | plant |
| `dead_horn_coral_block` | Dead Horn Coral Block |  | block |
| `dead_horn_coral_fan` | Dead Horn Coral Fan |  | plant |
| `dead_horn_coral_wall_fan` | Dead Horn Coral Wall Fan |  | flat |
| `dead_tube_coral` | Dead Tube Coral |  | plant |
| `dead_tube_coral_block` | Dead Tube Coral Block |  | block |
| `dead_tube_coral_fan` | Dead Tube Coral Fan |  | plant |
| `dead_tube_coral_wall_fan` | Dead Tube Coral Wall Fan |  | flat |
| `deepslate_coal_ore` | Deepslate Coal Ore |  | block |
| `deepslate_copper_ore` | Deepslate Copper Ore |  | block |
| `deepslate_diamond_ore` | Deepslate Diamond Ore |  | block |
| `deepslate_emerald_ore` | Deepslate Emerald Ore |  | block |
| `deepslate_gold_ore` | Deepslate Gold Ore |  | block |
| `deepslate_iron_ore` | Deepslate Iron Ore |  | block |
| `deepslate_lapis_ore` | Deepslate Lapis Lazuli Ore |  | block |
| `deepslate_redstone_ore` | Deepslate Redstone Ore |  | block |
| `diamond_ore` | Diamond Ore |  | block |
| `dirt` | Dirt |  | block |
| `dirt_path` | Dirt Path | `grass_path` | block |
| `dried_kelp_block` | Dried Kelp Block |  | block |
| `emerald_ore` | Emerald Ore |  | block |
| `farmland` | Farmland |  | block |
| `fern` | Fern |  | plant |
| `fire_coral` | Fire Coral |  | plant |
| `fire_coral_block` | Fire Coral Block |  | block |
| `fire_coral_fan` | Fire Coral Fan |  | plant |
| `fire_coral_wall_fan` | Fire Coral Wall Fan |  | flat |
| `firefly_bush` | Firefly Bush |  | plant |
| `flowering_azalea` | Flowering Azalea |  | block |
| `flowering_azalea_leaves` | Flowering Azalea Leaves | `azalea_leaves_flowered` | block |
| `frogspawn` | Frogspawn | `frog_spawn` | thin |
| `frosted_ice` | Frosted Ice |  | block |
| `glow_lichen` | Glow Lichen |  | thin |
| `gold_ore` | Gold Ore |  | block |
| `golden_dandelion` | Golden Dandelion |  | plant |
| `grass_block` | Grass Block |  | block |
| `gravel` | Gravel |  | block |
| `hanging_roots` | Hanging Roots |  | plant |
| `hay_block` | Hay Bale |  | block |
| `honeycomb_block` | Honeycomb Block |  | block |
| `horn_coral` | Horn Coral |  | plant |
| `horn_coral_block` | Horn Coral Block |  | block |
| `horn_coral_fan` | Horn Coral Fan |  | plant |
| `horn_coral_wall_fan` | Horn Coral Wall Fan |  | flat |
| `ice` | Ice |  | block |
| `iron_ore` | Iron Ore |  | block |
| `jungle_leaves` | Jungle Leaves |  | block |
| `jungle_sapling` | Jungle Sapling |  | plant |
| `kelp` | Kelp |  | plant |
| `kelp_plant` | Kelp Plant | `kelp` | plant |
| `lapis_ore` | Lapis Lazuli Ore |  | block |
| `large_amethyst_bud` | Large Amethyst Bud |  | small |
| `large_fern` | Large Fern |  | plant |
| `lava` | Lava |  | block |
| `leaf_litter` | Leaf Litter |  | thin |
| `lilac` | Lilac |  | plant |
| `lily_of_the_valley` | Lily of the Valley |  | plant |
| `lily_pad` | Lily Pad | `waterlily` | thin |
| `magma_block` | Magma Block | `magma` | block |
| `mangrove_leaves` | Mangrove Leaves |  | block |
| `mangrove_propagule` | Mangrove Propagule |  | plant |
| `mangrove_roots` | Mangrove Roots |  | block |
| `medium_amethyst_bud` | Medium Amethyst Bud |  | small |
| `melon` | Melon | `melon_block` | block |
| `melon_stem` | Melon Stem |  | plant |
| `moss_block` | Moss Block |  | block |
| `moss_carpet` | Moss Carpet |  | thin |
| `mud` | Mud |  | block |
| `muddy_mangrove_roots` | Muddy Mangrove Roots |  | block |
| `mushroom_stem` | Mushroom Stem |  | block |
| `mycelium` | Mycelium |  | block |
| `nether_gold_ore` | Nether Gold Ore |  | block |
| `nether_quartz_ore` | Nether Quartz Ore | `quartz_ore` | block |
| `nether_sprouts` | Nether Sprouts |  | plant |
| `nether_wart` | Nether Wart |  | plant |
| `nether_wart_block` | Nether Wart Block |  | block |
| `netherrack` | Netherrack |  | block |
| `oak_leaves` | Oak Leaves |  | block |
| `oak_sapling` | Oak Sapling |  | plant |
| `open_eyeblossom` | Open Eyeblossom |  | plant |
| `orange_tulip` | Orange Tulip |  | plant |
| `oxeye_daisy` | Oxeye Daisy |  | plant |
| `packed_ice` | Packed Ice |  | block |
| `pale_hanging_moss` | Pale Hanging Moss |  | plant |
| `pale_moss_block` | Pale Moss Block |  | block |
| `pale_moss_carpet` | Pale Moss Carpet |  | thin |
| `pale_oak_leaves` | Pale Oak Leaves |  | block |
| `pale_oak_sapling` | Pale Oak Sapling |  | plant |
| `peony` | Peony |  | plant |
| `pink_petals` | Pink Petals |  | flowers |
| `pink_tulip` | Pink Tulip |  | plant |
| `pitcher_crop` | Pitcher Crop |  | block |
| `pitcher_plant` | Pitcher Plant |  | plant |
| `podzol` | Podzol |  | block |
| `pointed_dripstone` | Pointed Dripstone |  | rod |
| `poppy` | Poppy |  | plant |
| `potatoes` | Potatoes |  | plant |
| `powder_snow` | Powder Snow |  | block |
| `pumpkin` | Pumpkin |  | block |
| `pumpkin_stem` | Pumpkin Stem |  | plant |
| `red_mushroom` | Red Mushroom |  | plant |
| `red_mushroom_block` | Red Mushroom Block |  | block |
| `red_sand` | Red Sand |  | block |
| `red_tulip` | Red Tulip |  | plant |
| `redstone_ore` | Redstone Ore |  | block |
| `resin_clump` | Resin Clump |  | thin |
| `rooted_dirt` | Rooted Dirt | `dirt_with_roots` | block |
| `rose_bush` | Rose Bush |  | plant |
| `sand` | Sand |  | block |
| `sculk` | Sculk |  | block |
| `sculk_catalyst` | Sculk Catalyst |  | block |
| `sculk_shrieker` | Sculk Shrieker |  | slab |
| `sculk_vein` | Sculk Vein |  | thin |
| `sea_pickle` | Sea Pickle |  | small |
| `seagrass` | Seagrass |  | plant |
| `short_dry_grass` | Short Dry Grass |  | plant |
| `short_grass` | Short Grass |  | plant |
| `small_amethyst_bud` | Small Amethyst Bud |  | small |
| `small_dripleaf` | Small Dripleaf | `small_dripleaf_block` | plant |
| `sniffer_egg` | Sniffer Egg |  | head |
| `snow` | Snow | `snow_layer` | thin |
| `snow_block` | Snow Block | `snow` | block |
| `soul_sand` | Soul Sand |  | block |
| `soul_soil` | Soul Soil |  | block |
| `sponge` | Sponge |  | block |
| `spore_blossom` | Spore Blossom |  | plant |
| `spruce_leaves` | Spruce Leaves |  | block |
| `spruce_sapling` | Spruce Sapling |  | plant |
| `sugar_cane` | Sugar Cane | `reeds` | plant |
| `sunflower` | Sunflower |  | plant |
| `suspicious_gravel` | Suspicious Gravel |  | block |
| `suspicious_sand` | Suspicious Sand |  | block |
| `sweet_berry_bush` | Sweet Berry Bush |  | plant |
| `tall_dry_grass` | Tall Dry Grass |  | plant |
| `tall_grass` | Tall Grass |  | plant |
| `tall_seagrass` | Tall Seagrass | `seagrass` | plant |
| `torchflower` | Torchflower |  | plant |
| `torchflower_crop` | Torchflower Crop |  | plant |
| `tube_coral` | Tube Coral |  | plant |
| `tube_coral_block` | Tube Coral Block |  | block |
| `tube_coral_fan` | Tube Coral Fan |  | plant |
| `tube_coral_wall_fan` | Tube Coral Wall Fan |  | flat |
| `turtle_egg` | Turtle Egg |  | small |
| `twisting_vines` | Twisting Vines |  | plant |
| `twisting_vines_plant` | Twisting Vines Plant | `twisting_vines` | plant |
| `vine` | Vines |  | flat |
| `warped_fungus` | Warped Fungus |  | plant |
| `warped_nylium` | Warped Nylium |  | block |
| `warped_roots` | Warped Roots |  | plant |
| `warped_wart_block` | Warped Wart Block |  | block |
| `water` | Water |  | block |
| `weeping_vines` | Weeping Vines |  | plant |
| `weeping_vines_plant` | Weeping Vines Plant | `weeping_vines` | plant |
| `wet_sponge` | Wet Sponge |  | block |
| `wheat` | Wheat Crops |  | plant |
| `white_tulip` | White Tulip |  | plant |
| `wildflowers` | Wildflowers |  | thin |
| `wither_rose` | Wither Rose |  | plant |

## Redstone & tools

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `acacia_button` | Acacia Button |  | small |
| `acacia_pressure_plate` | Acacia Pressure Plate |  | thin |
| `activator_rail` | Activator Rail |  | thin |
| `anvil` | Anvil |  | block |
| `bamboo_button` | Bamboo Button |  | small |
| `bamboo_pressure_plate` | Bamboo Pressure Plate |  | thin |
| `barrel` | Barrel |  | block |
| `beehive` | Beehive |  | block |
| `birch_button` | Birch Button |  | small |
| `birch_pressure_plate` | Birch Pressure Plate |  | thin |
| `black_shulker_box` | Black Shulker Box |  | block |
| `blast_furnace` | Blast Furnace |  | block |
| `blue_shulker_box` | Blue Shulker Box |  | block |
| `brewing_stand` | Brewing Stand |  | small |
| `brown_shulker_box` | Brown Shulker Box |  | block |
| `calibrated_sculk_sensor` | Calibrated Sculk Sensor |  | slab |
| `cartography_table` | Cartography Table |  | block |
| `cauldron` | Cauldron |  | block |
| `cherry_button` | Cherry Button |  | small |
| `cherry_pressure_plate` | Cherry Pressure Plate |  | thin |
| `chest` | Chest |  | block |
| `chipped_anvil` | Chipped Anvil |  | block |
| `comparator` | Redstone Comparator | `unpowered_comparator` | thin |
| `composter` | Composter |  | block |
| `copper_chest` | Copper Chest |  | block |
| `crafter` | Crafter |  | block |
| `crafting_table` | Crafting Table |  | block |
| `crimson_button` | Crimson Button |  | small |
| `crimson_pressure_plate` | Crimson Pressure Plate |  | thin |
| `cyan_shulker_box` | Cyan Shulker Box |  | block |
| `damaged_anvil` | Damaged Anvil |  | block |
| `dark_oak_button` | Dark Oak Button |  | small |
| `dark_oak_pressure_plate` | Dark Oak Pressure Plate |  | thin |
| `daylight_detector` | Daylight Detector |  | thin |
| `detector_rail` | Detector Rail |  | thin |
| `dispenser` | Dispenser |  | block |
| `dropper` | Dropper |  | block |
| `enchanting_table` | Enchanting Table |  | slab |
| `ender_chest` | Ender Chest |  | block |
| `exposed_copper_chest` | Exposed Copper Chest |  | block |
| `exposed_lightning_rod` | Exposed Lightning Rod |  | rod |
| `fletching_table` | Fletching Table |  | block |
| `furnace` | Furnace |  | block |
| `gray_shulker_box` | Gray Shulker Box |  | block |
| `green_shulker_box` | Green Shulker Box |  | block |
| `grindstone` | Grindstone |  | block |
| `heavy_weighted_pressure_plate` | Heavy Weighted Pressure Plate |  | thin |
| `honey_block` | Honey Block |  | block |
| `hopper` | Hopper |  | block |
| `jukebox` | Jukebox |  | block |
| `jungle_button` | Jungle Button |  | small |
| `jungle_pressure_plate` | Jungle Pressure Plate |  | thin |
| `lava_cauldron` | Lava Cauldron | `cauldron` | block |
| `lectern` | Lectern |  | block |
| `lever` | Lever |  | small |
| `light_blue_shulker_box` | Light Blue Shulker Box |  | block |
| `light_gray_shulker_box` | Light Gray Shulker Box |  | block |
| `light_weighted_pressure_plate` | Light Weighted Pressure Plate |  | thin |
| `lightning_rod` | Lightning Rod |  | rod |
| `lime_shulker_box` | Lime Shulker Box |  | block |
| `lodestone` | Lodestone |  | block |
| `loom` | Loom |  | block |
| `magenta_shulker_box` | Magenta Shulker Box |  | block |
| `mangrove_button` | Mangrove Button |  | small |
| `mangrove_pressure_plate` | Mangrove Pressure Plate |  | thin |
| `note_block` | Note Block | `noteblock` | block |
| `oak_button` | Oak Button | `wooden_button` | small |
| `oak_pressure_plate` | Oak Pressure Plate | `wooden_pressure_plate` | thin |
| `observer` | Observer |  | block |
| `orange_shulker_box` | Orange Shulker Box |  | block |
| `oxidized_copper_chest` | Oxidized Copper Chest |  | block |
| `oxidized_lightning_rod` | Oxidized Lightning Rod |  | rod |
| `pale_oak_button` | Pale Oak Button |  | small |
| `pale_oak_pressure_plate` | Pale Oak Pressure Plate |  | thin |
| `pink_shulker_box` | Pink Shulker Box |  | block |
| `piston` | Piston |  | block |
| `piston_head` | Piston Head | `piston_arm_collision` | head |
| `powder_snow_cauldron` | Powder Snow Cauldron | `cauldron` | block |
| `powered_rail` | Powered Rail | `golden_rail` | thin |
| `purple_shulker_box` | Purple Shulker Box |  | block |
| `rail` | Rail |  | thin |
| `red_shulker_box` | Red Shulker Box |  | block |
| `redstone_block` | Block of Redstone |  | block |
| `redstone_lamp` | Redstone Lamp |  | block |
| `redstone_torch` | Redstone Torch |  | torch |
| `redstone_wall_torch` | Redstone Torch | `redstone_torch` | torch |
| `redstone_wire` | Redstone Wire |  | thin |
| `repeater` | Redstone Repeater | `unpowered_repeater` | thin |
| `respawn_anchor` | Respawn Anchor |  | block |
| `sculk_sensor` | Sculk Sensor |  | slab |
| `shulker_box` | Shulker Box | `undyed_shulker_box` | block |
| `slime_block` | Slime Block | `slime` | block |
| `smithing_table` | Smithing Table |  | block |
| `smoker` | Smoker |  | block |
| `spruce_button` | Spruce Button |  | small |
| `spruce_pressure_plate` | Spruce Pressure Plate |  | thin |
| `sticky_piston` | Sticky Piston |  | block |
| `stonecutter` | Stonecutter | `stonecutter_block` | slab |
| `target` | Target |  | block |
| `tnt` | TNT |  | block |
| `trapped_chest` | Trapped Chest |  | block |
| `tripwire` | Tripwire | `trip_wire` | thin |
| `tripwire_hook` | Tripwire Hook |  | small |
| `warped_button` | Warped Button |  | small |
| `warped_pressure_plate` | Warped Pressure Plate |  | thin |
| `water_cauldron` | Water Cauldron | `cauldron` | block |
| `waxed_copper_chest` | Waxed Copper Chest |  | block |
| `waxed_exposed_copper_chest` | Waxed Exposed Copper Chest |  | block |
| `waxed_exposed_lightning_rod` | Waxed Exposed Lightning Rod |  | rod |
| `waxed_lightning_rod` | Waxed Lightning Rod |  | rod |
| `waxed_oxidized_copper_chest` | Waxed Oxidized Copper Chest |  | block |
| `waxed_oxidized_lightning_rod` | Waxed Oxidized Lightning Rod |  | rod |
| `waxed_weathered_copper_chest` | Waxed Weathered Copper Chest |  | block |
| `waxed_weathered_lightning_rod` | Waxed Weathered Lightning Rod |  | rod |
| `weathered_copper_chest` | Weathered Copper Chest |  | block |
| `weathered_lightning_rod` | Weathered Lightning Rod |  | rod |
| `white_shulker_box` | White Shulker Box |  | block |
| `yellow_shulker_box` | Yellow Shulker Box |  | block |

## Technical

| Id | Name | Bedrock | Shape |
|---|---|---|---|
| `barrier` | Barrier |  | block |
| `bedrock` | Bedrock |  | block |
| `bubble_column` | Bubble Column |  | block |
| `chain_command_block` | Chain Command Block |  | block |
| `command_block` | Command Block |  | block |
| `end_gateway` | End Gateway |  | block |
| `end_portal` | End Portal |  | thin |
| `end_portal_frame` | End Portal Frame |  | block |
| `jigsaw` | Jigsaw Block |  | block |
| `light` | Light | `light_block_15` | block |
| `moving_piston` | Moving Piston | `moving_block` | block |
| `nether_portal` | Nether Portal | `portal` | flat |
| `repeating_command_block` | Repeating Command Block |  | block |
| `spawner` | Monster Spawner | `mob_spawner` | block |
| `structure_block` | Structure Block |  | block |
| `structure_void` | Structure Void |  | block |
| `test_block` | Test Block | `unknown` | block |
| `test_instance_block` | Test Instance Block | `unknown` | block |
| `trial_spawner` | Trial Spawner |  | block |
| `vault` | Vault |  | block |
