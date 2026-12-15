import type { Voxel } from '../cathedralVoxels';
import type { ManualStep } from '../manualSteps';
import type { BuildProject } from '../../types/project';

/**
 * Fantasy Pavilion: a tall, round-cornered white library tower on a lake shore.
 * Blue-glass window bays between quartz buttresses, a dark trim band, a flared
 * cornice glowing with sea lanterns, an open pillared gallery overgrown with ivy,
 * a ribbed prismarine onion dome ringed by white spires, and a star finial.
 * Inside: a tiled library hall with a central oak platform, a bookshelf staircase
 * up to a mezzanine balcony, a chandelier, and a second library in the gallery.
 *
 * Coordinates: the front faces -Z. The tower stands on X -10..10, Z -10..10
 * (a rounded square); Y 0 is the ground, Y 1 the floor.
 */
function buildPavilionVoxels(): Voxel[] {
  const map = new Map<string, Voxel>();
  const set = (x: number, y: number, z: number, blockId: string, stepId: number, label: string, facing?: 'x' | 'z') => {
    // Drawn with +X to the right of the front, then mirrored: facing the front in
    // Minecraft (looking +Z), +X is on your left.
    const v: Voxel = { x: -x, y, z, blockId, stepId, label };
    if (facing) v.facing = facing;
    map.set(`${-x},${y},${z}`, v);
  };
  const has = (x: number, y: number, z: number) => map.has(`${-x},${y},${z}`);
  const fill = (
    x1: number, y1: number, z1: number,
    x2: number, y2: number, z2: number,
    blockId: string, stepId: number, label: string, facing?: 'x' | 'z'
  ) => {
    for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++)
      for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
        for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) set(x, y, z, blockId, stepId, label, facing);
  };

  // A steady pseudo-random number per block, for mixed textures and scattered plants.
  const hash = (x: number, y: number, z: number) => {
    let n = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const wallMix = (x: number, y: number, z: number) => {
    const r = hash(x, y, z);
    return r < 0.55 ? 'calcite' : r < 0.88 ? 'white_concrete' : 'polished_diorite';
  };

  // --- Tower footprint: a 21 × 21 square with rounded corners -----------------
  const R = 10;
  const RC = 4;
  const inTower = (x: number, z: number) => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    if (ax > R || az > R) return false;
    const dx = Math.max(ax - (R - RC), 0);
    const dz = Math.max(az - (R - RC), 0);
    return dx * dx + dz * dz <= RC * RC + 0.5;
  };
  // depth: 0 on the wall ring, 1 just inside it, and so on; -1 just outside, -2 ...
  const G = 18;
  const depthMap = new Map<string, number>();
  const bfs = (inside: boolean) => {
    const dist = new Map<string, number>();
    const queue: [number, number][] = [];
    for (let x = -G; x <= G; x++)
      for (let z = -G; z <= G; z++)
        if (inTower(x, z) !== inside) {
          dist.set(`${x},${z}`, 0);
          queue.push([x, z]);
        }
    for (let i = 0; i < queue.length; i++) {
      const [x, z] = queue[i];
      const d = dist.get(`${x},${z}`)!;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + a;
        const nz = z + b;
        if (Math.abs(nx) > G || Math.abs(nz) > G || dist.has(`${nx},${nz}`)) continue;
        dist.set(`${nx},${nz}`, d + 1);
        queue.push([nx, nz]);
      }
    }
    return dist;
  };
  const fromOutside = bfs(true);
  const fromInside = bfs(false);
  for (let x = -G; x <= G; x++)
    for (let z = -G; z <= G; z++) {
      const k = `${x},${z}`;
      depthMap.set(k, inTower(x, z) ? fromOutside.get(k)! - 1 : -fromInside.get(k)!);
    }
  const depth = (x: number, z: number) => depthMap.get(`${x},${z}`) ?? -99;
  const cellsAt = (d: number) => {
    const out: [number, number][] = [];
    for (const [k, v] of depthMap) if (v === d) out.push(k.split(',').map(Number) as [number, number]);
    return out;
  };
  const inside = () => {
    const out: [number, number][] = [];
    for (const [k, v] of depthMap) if (v >= 0) out.push(k.split(',').map(Number) as [number, number]);
    return out;
  };
  // Which face a cell belongs to, and its position t along that face (-6..6 on the flat part).
  const faceOf = (x: number, z: number): 'front' | 'back' | 'left' | 'right' =>
    Math.abs(z) >= Math.abs(x) ? (z < 0 ? 'front' : 'back') : x < 0 ? 'left' : 'right';
  const tOf = (x: number, z: number) => (Math.abs(z) >= Math.abs(x) ? x : z);
  const isPillarT = (t: number) => Math.abs(t) === 2 || Math.abs(t) === 6;
  const isArcT = (t: number) => Math.abs(t) >= 7;
  const isBayCentre = (t: number) => t === 0 || Math.abs(t) === 4;
  const isCorner = (x: number, z: number) => Math.abs(x) === 9 && Math.abs(z) === 9;
  // Cells just outside the wall that carry a buttress
  const isButtress = (x: number, z: number) => depth(x, z) === -1 && (isCorner(x, z) || (!isArcT(tOf(x, z)) && isPillarT(tOf(x, z))));
  const GLASS = 'light_blue_glass';

  // =========================================================================
  // STEP 1: Lake and lawn (Y 0)
  // =========================================================================
  fill(-26, 0, -19, 34, 0, 16, 'grass_block', 1, 'Lawn');
  fill(-26, 0, -33, 34, 0, -20, 'water_block', 1, 'Lake');
  fill(-1, 0, -18, 1, 0, -14, 'calcite', 1, 'Shore Path');

  // =========================================================================
  // STEP 2: Plinth, front steps and tiled library floor (Y 1)
  // =========================================================================
  const tileInlay = (x: number, z: number) => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    return (
      (ax >= 5 && ax <= 6 && az >= 5 && az <= 6) ||
      (ax <= 1 && az >= 5 && az <= 6) ||
      (az <= 1 && ax >= 5 && ax <= 6)
    );
  };
  for (const [x, z] of inside()) {
    const d = depth(x, z);
    if (d === 0) set(x, 1, z, 'quartz_bricks', 2, 'Wall Footing');
    else if (tileInlay(x, z)) set(x, 1, z, 'light_blue_glazed_terracotta', 2, 'Blue Tile Inlay');
    else set(x, 1, z, (x + z) % 2 === 0 ? 'calcite' : 'polished_diorite', 2, 'Library Floor Tile');
  }
  for (const [x, z] of cellsAt(-1)) set(x, 1, z, 'quartz_bricks', 2, 'Plinth');
  for (const [x, z] of cellsAt(-2)) set(x, 1, z, 'smooth_quartz_slab', 2, 'Plinth Edge');
  fill(-2, 1, -12, 2, 1, -12, 'quartz_stairs', 2, 'Front Steps');
  fill(-2, 1, -13, 2, 1, -13, 'quartz_slab', 2, 'Bottom Step');

  // =========================================================================
  // STEP 3: Lower walls, arched door and tall windows (Y 2–12)
  // =========================================================================
  for (const [x, z] of cellsAt(0)) {
    const t = tOf(x, z);
    const front = faceOf(x, z) === 'front';
    for (let y = 2; y <= 12; y++) {
      if (isArcT(t)) {
        if (y >= 3 && y <= 11) set(x, y, z, GLASS, 3, 'Corner Window');
        else set(x, y, z, wallMix(x, y, z), 3, 'White Wall');
      } else if (isPillarT(t) || y === 2 || y === 12) {
        set(x, y, z, wallMix(x, y, z), 3, 'White Wall');
      } else if (front && Math.abs(t) <= 1) {
        // Arched wooden door with a tall window above it
        if (y <= 3 && t === 0) set(x, y, z, 'spruce_door', 3, 'Front Door');
        else if (y <= 4 || (y === 5 && t === 0)) set(x, y, z, 'spruce_planks', 3, 'Door Panel');
        else if (y === 5) set(x, y, z, 'smooth_quartz', 3, 'Door Arch');
        else if (y === 6) set(x, y, z, t === 0 ? 'chiseled_quartz_block' : 'smooth_quartz', 3, 'Door Arch');
        else if (y === 11 && t !== 0) set(x, y, z, 'smooth_quartz', 3, 'Window Arch');
        else set(x, y, z, GLASS, 3, 'Window over the Door');
      } else if (y === 11 && !isBayCentre(t)) {
        set(x, y, z, 'smooth_quartz', 3, 'Window Arch');
      } else {
        set(x, y, z, y === 7 ? 'blue_stained_glass' : GLASS, 3, y === 7 ? 'Window Transom' : 'Tall Window');
      }
    }
  }

  // =========================================================================
  // STEP 4: Buttress pillars (Y 2–21)
  // =========================================================================
  for (const [x, z] of cellsAt(-1)) {
    if (!isButtress(x, z)) continue;
    for (let y = 2; y <= 21; y++) {
      const block =
        y === 2 || y === 13 || y === 14 ? 'quartz_bricks' : y === 12 || y === 21 ? 'chiseled_quartz_block' : 'quartz_pillar';
      set(x, y, z, block, 4, isCorner(x, z) ? 'Corner Buttress' : 'Buttress Pillar');
    }
  }

  // =========================================================================
  // STEP 5: Dark trim band (Y 13–14)
  // =========================================================================
  for (const [x, z] of cellsAt(0)) {
    set(x, 13, z, 'polished_deepslate', 5, 'Dark Trim Band');
    set(x, 14, z, 'deepslate_tiles', 5, 'Dark Trim Band');
  }
  for (const [x, z] of cellsAt(-1)) if (!isButtress(x, z)) set(x, 13, z, 'deepslate_tile_slab', 5, 'Trim Ledge');

  // =========================================================================
  // STEP 6: Upper walls, windows and the diamond lattice (Y 15–21)
  // =========================================================================
  for (const [x, z] of cellsAt(0)) {
    const t = tOf(x, z);
    const front = faceOf(x, z) === 'front';
    for (let y = 15; y <= 21; y++) {
      if (front && Math.abs(t) <= 1) {
        const lattice = Math.abs(t) + Math.abs(y - 18) === 2 || (t === 0 && y === 18);
        if (lattice) set(x, y, z, 'chiseled_quartz_block', 6, 'Diamond Lattice');
        else if ((y === 15 || y === 21) && t !== 0) set(x, y, z, 'smooth_quartz', 6, 'Lattice Frame');
        else set(x, y, z, GLASS, 6, 'Lattice Window');
      } else if (isArcT(t)) {
        if (y >= 16 && y <= 20) set(x, y, z, GLASS, 6, 'Upper Corner Window');
        else set(x, y, z, wallMix(x, y, z), 6, 'White Wall');
      } else if (isPillarT(t) || y === 15) {
        set(x, y, z, wallMix(x, y, z), 6, 'White Wall');
      } else if (y === 21) {
        if (isBayCentre(t)) set(x, y, z, GLASS, 6, 'Upper Window');
        else set(x, y, z, 'smooth_quartz', 6, 'Window Arch');
      } else {
        set(x, y, z, GLASS, 6, 'Upper Window');
      }
    }
  }

  // =========================================================================
  // STEP 7: Library platform, desks and lantern posts (Y 2–7)
  // =========================================================================
  fill(-3, 2, -3, 3, 2, 3, 'spruce_planks', 7, 'Oak Platform');
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      if (Math.abs(x) < 4 && Math.abs(z) < 4) continue;
      if (Math.abs(x) === 4 && Math.abs(z) === 4) continue;
      if (z === -4 && Math.abs(x) <= 1) set(x, 2, z, 'spruce_stairs', 7, 'Platform Steps');
      else set(x, 2, z, 'spruce_slab', 7, 'Platform Edge');
    }
  for (const sx of [-4, 4])
    for (const sz of [-4, 4]) {
      fill(sx, 2, sz, sx, 3, sz, 'lightning_rod', 7, 'Copper Lamp Post');
      set(sx, 4, sz, 'lantern', 7, 'Lamp Post Lantern');
    }
  // Left desk
  fill(-3, 3, -2, -2, 3, 2, 'bookshelf', 7, 'Bookshelf Desk');
  fill(-3, 4, -2, -2, 4, 2, 'oak_slab', 7, 'Desk Top');
  set(-2, 5, -2, 'white_candle', 7, 'Desk Candle');
  set(-3, 5, 1, 'white_candle', 7, 'Desk Candle');
  set(-2, 5, 0, 'amethyst_cluster', 7, 'Amethyst Cluster');
  // Right desk and a shelf tower with a lantern on top
  fill(2, 3, -2, 3, 3, 0, 'bookshelf', 7, 'Bookshelf Desk');
  fill(2, 4, -2, 3, 4, 0, 'oak_slab', 7, 'Desk Top');
  set(3, 5, -1, 'amethyst_cluster', 7, 'Amethyst Cluster');
  set(2, 5, -2, 'white_candle', 7, 'Desk Candle');
  fill(2, 3, 2, 3, 5, 3, 'bookshelf', 7, 'Bookshelf Tower');
  fill(2, 6, 2, 3, 6, 3, 'oak_planks', 7, 'Tower Top');
  set(2, 7, 2, 'lantern', 7, 'Tower Lantern');
  // Back desk
  fill(-1, 3, 3, 1, 3, 3, 'bookshelf', 7, 'Bookshelf Desk');
  fill(-1, 4, 3, 1, 4, 3, 'oak_slab', 7, 'Desk Top');
  set(0, 5, 3, 'white_candle', 7, 'Desk Candle');
  // Reading spot and lecterns
  fill(-1, 3, -1, 0, 3, 0, 'red_carpet', 7, 'Red Reading Rug');
  set(1, 3, -1, 'lectern', 7, 'Lectern');
  set(-1, 3, 2, 'lectern', 7, 'Lectern');

  // =========================================================================
  // STEP 8: Bookshelf walls and the bookshelf staircase (Y 2–21)
  // =========================================================================
  const stairSide = (x: number, z: number) => x <= -6 && z >= -6 && z <= 4;
  for (const [x, z] of cellsAt(1)) {
    const t = tOf(x, z);
    if (faceOf(x, z) === 'front' && Math.abs(x) <= 1) {
      set(x, 12, z, 'oak_planks', 8, 'Oak Beam');
      continue; // the doorway
    }
    if (stairSide(x, z)) {
      fill(x, 2, z, x, 20, z, 'bookshelf', 8, 'Bookshelf Wall');
      set(x, 21, z, 'oak_planks', 8, 'Oak Trim');
      continue;
    }
    const tall = isArcT(t) || isPillarT(t);
    if (tall) fill(x, 2, z, x, 11, z, 'bookshelf', 8, 'Bookshelf Tower');
    else {
      fill(x, 2, z, x, 4, z, 'bookshelf', 8, 'Low Bookshelf');
      set(x, 5, z, 'oak_slab', 8, 'Shelf Top');
    }
    set(x, 12, z, 'oak_planks', 8, 'Oak Beam');
  }
  // Staircase climbing toward the back along the left side, on a wedge of bookshelves
  for (let k = 0; k <= 10; k++) {
    const z = -6 + k;
    for (const x of [-8, -7]) {
      if (k > 0) fill(x, 2, z, x, 1 + k, z, 'bookshelf', 8, 'Bookshelf Stair Wedge');
      set(x, 2 + k, z, 'spruce_stairs', 8, 'Library Staircase');
    }
  }

  // =========================================================================
  // STEP 9: Mezzanine balcony, upper shelves, reading nooks and ladder (Y 13–23)
  // =========================================================================
  for (let d = 1; d <= 4; d++)
    for (const [x, z] of cellsAt(d)) if (!stairSide(x, z)) set(x, 13, z, 'spruce_planks', 9, 'Balcony Floor');
  for (const [x, z] of cellsAt(4)) if (!(x <= -6 && z <= 6)) set(x, 14, z, 'oak_fence', 9, 'Balcony Railing');
  const LADDER: [number, number] = [2, 9];
  for (const [x, z] of cellsAt(1)) {
    if (stairSide(x, z) || (x === LADDER[0] && z === LADDER[1])) continue;
    const t = tOf(x, z);
    if (isArcT(t) || isPillarT(t)) {
      fill(x, 14, z, x, 19, z, 'bookshelf', 9, 'Upper Bookshelf Tower');
      set(x, 20, z, 'oak_planks', 9, 'Oak Trim');
      set(x, 21, z, 'lantern', 9, 'Shelf Lantern');
    } else {
      fill(x, 14, z, x, 15, z, 'bookshelf', 9, 'Upper Bookshelf');
      set(x, 16, z, 'oak_slab', 9, 'Shelf Top');
      if (hash(x, 16, z) < 0.3) set(x, 17, z, 'white_candle', 9, 'Shelf Candle');
    }
  }
  fill(LADDER[0], 14, LADDER[1], LADDER[0], 23, LADDER[1], 'ladder', 9, 'Ladder to the Gallery');
  // Reading nooks on the balcony
  fill(-1, 14, 7, 1, 14, 7, 'bookshelf', 9, 'Reading Desk');
  fill(-1, 15, 7, 1, 15, 7, 'oak_slab', 9, 'Desk Top');
  set(-1, 16, 7, 'white_candle', 9, 'Desk Candle');
  set(1, 16, 7, 'amethyst_cluster', 9, 'Amethyst Cluster');
  set(7, 14, -2, 'lectern', 9, 'Lectern');
  set(7, 14, 2, 'lectern', 9, 'Lectern');
  set(7, 14, 0, 'bookshelf', 9, 'Book Stand');
  set(7, 15, 0, 'lantern', 9, 'Stand Lantern');
  set(-3, 14, -7, 'lectern', 9, 'Lectern');
  set(3, 14, -7, 'lectern', 9, 'Lectern');
  set(-6, 14, 7, 'flowering_azalea_leaves', 9, 'Potted Azalea');
  set(6, 14, 7, 'flowering_azalea_leaves', 9, 'Potted Azalea');

  // =========================================================================
  // STEP 10: Flared cornice and the gallery floor (Y 22–24)
  // =========================================================================
  for (const [x, z] of cellsAt(0)) {
    set(x, 22, z, 'quartz_bricks', 10, 'Cornice Core');
    set(x, 23, z, 'quartz_bricks', 10, 'Cornice Core');
  }
  // Corbelled out one more block on each course: Y 22 to two blocks out, Y 23 to three
  const glowAt = (x: number, z: number) => !isCorner(x, z) && !isArcT(tOf(x, z)) && isBayCentre(tOf(x, z));
  for (const [x, z] of cellsAt(-1)) {
    set(x, 22, z, glowAt(x, z) ? 'sea_lantern' : isButtress(x, z) ? 'quartz_bricks' : 'smooth_quartz', 10, glowAt(x, z) ? 'Cornice Sea Lantern' : 'Cornice');
    set(x, 23, z, 'smooth_quartz', 10, 'Cornice');
  }
  for (const [x, z] of cellsAt(-2)) {
    set(x, 22, z, 'smooth_quartz', 10, 'Cornice');
    set(x, 23, z, 'smooth_quartz', 10, 'Cornice');
  }
  for (const [x, z] of cellsAt(-3)) set(x, 23, z, glowAt(x, z) ? 'sea_lantern' : 'smooth_quartz', 10, glowAt(x, z) ? 'Cornice Sea Lantern' : 'Cornice');
  for (const [x, z] of inside()) {
    const d = depth(x, z);
    if (d === 0) set(x, 24, z, 'quartz_bricks', 10, 'Gallery Floor Edge');
    else if (x === LADDER[0] && z === LADDER[1]) set(x, 24, z, 'spruce_trapdoor', 10, 'Ladder Hatch');
    else if (Math.abs(x) >= 3 && Math.abs(x) <= 4 && Math.abs(z) >= 3 && Math.abs(z) <= 4)
      set(x, 24, z, 'light_blue_glazed_terracotta', 10, 'Blue Tile Inlay');
    else set(x, 24, z, (x + z) % 2 === 0 ? 'calcite' : 'polished_diorite', 10, 'Gallery Floor Tile');
  }
  for (const d of [-1, -2, -3]) for (const [x, z] of cellsAt(d)) set(x, 24, z, 'smooth_quartz', 10, 'Gallery Terrace');
  for (const [x, z] of cellsAt(-4)) set(x, 24, z, 'smooth_quartz_slab', 10, 'Terrace Lip');

  // =========================================================================
  // STEP 11: Chandelier, hanging lanterns and ivy in the hall (Y 11–23)
  // =========================================================================
  fill(0, 19, 0, 0, 23, 0, 'chain', 11, 'Chandelier Chain');
  set(0, 18, 0, 'gold_block', 11, 'Chandelier Hub');
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    set(dx, 18, dz, 'oak_fence', 11, 'Chandelier Arm');
    set(dx * 2, 18, dz * 2, 'oak_fence', 11, 'Chandelier Arm');
    set(dx * 2, 17, dz * 2, 'lantern', 11, 'Chandelier Lantern');
  }
  for (const sx of [-4, 4])
    for (const sz of [-4, 4]) {
      fill(sx, 20, sz, sx, 23, sz, 'chain', 11, 'Lantern Chain');
      set(sx, 19, sz, 'lantern', 11, 'Hanging Lantern');
    }
  for (const d of [1, 2, 3])
    for (const [x, z] of cellsAt(d)) {
      if (x === LADDER[0] && z === LADDER[1]) continue;
      const r = hash(x, 23, z);
      if (r < 0.45) {
        set(x, 23, z, 'oak_leaves', 11, 'Ceiling Ivy');
        if (r < 0.2) for (const y of [22, 21]) { if (has(x, y, z)) break; set(x, y, z, 'vine', 11, 'Hanging Ivy'); }
      } else if (d === 3 && r > 0.82) {
        fill(x, 22, z, x, 23, z, 'end_rod', 11, 'Hanging Light Rod');
      }
    }
  for (const [x, z] of cellsAt(4)) {
    if (x <= -6 && z <= 6) continue;
    if (hash(x, 12, z) < 0.3) fill(x, 11, z, x, 12, z, 'vine', 11, 'Balcony Ivy', faceOf(x, z) === 'left' || faceOf(x, z) === 'right' ? 'x' : undefined);
  }

  // =========================================================================
  // STEP 12: Gallery pillars, eaves and pediments (Y 25–34)
  // =========================================================================
  for (const [x, z] of cellsAt(0)) {
    const t = tOf(x, z);
    for (let y = 25; y <= 30; y++) {
      if (y === 30) set(x, y, z, 'smooth_quartz', 12, 'Gallery Lintel');
      else if (isArcT(t)) set(x, y, z, wallMix(x, y, z), 12, 'Gallery Corner Wall');
      else if (isPillarT(t)) set(x, y, z, 'quartz_bricks', 12, 'Gallery Pillar');
    }
  }
  for (const [x, z] of cellsAt(-1)) {
    if (isCorner(x, z)) {
      for (let y = 25; y <= 34; y++)
        set(x, y, z, y === 30 || y === 34 ? 'chiseled_quartz_block' : 'quartz_bricks', 12, 'Corner Turret');
    } else if (isButtress(x, z)) {
      for (let y = 25; y <= 30; y++) set(x, y, z, y === 30 ? 'chiseled_quartz_block' : 'quartz_pillar', 12, 'Gallery Pilaster');
    }
  }
  for (const [x, z] of cellsAt(-3)) if (hash(x, 25, z) < 0.6) set(x, 25, z, (x + z) % 2 === 0 ? 'quartz_slab' : 'smooth_quartz', 12, 'Stepped Parapet');
  for (const [x, z] of inside()) set(x, 31, z, 'smooth_quartz', 12, 'Gallery Ceiling');
  for (const [x, z] of cellsAt(-1)) if (!isCorner(x, z)) set(x, 31, z, 'quartz_bricks', 12, 'Eave');
  for (const [x, z] of cellsAt(-2)) set(x, 31, z, 'smooth_quartz_slab', 12, 'Eave Lip');
  // Stepped gables over the openings, one block out from the wall
  const onFace = (face: 'front' | 'back' | 'left' | 'right', t: number): [number, number] =>
    face === 'front' ? [t, -11] : face === 'back' ? [t, 11] : face === 'left' ? [-11, t] : [11, t];
  const gable = (face: 'front' | 'back' | 'left' | 'right', t0: number, t1: number, apex: string) => {
    for (let k = 0; t0 + k <= t1 - k; k++) {
      for (let t = t0 + k; t <= t1 - k; t++) {
        const [x, z] = onFace(face, t);
        const isApex = t0 + k === t1 - k;
        const end = !isApex && (t === t0 + k || t === t1 - k);
        set(x, 32 + k, z, isApex ? apex : end ? 'quartz_slab' : 'smooth_quartz', 12, 'Gable');
      }
    }
  };
  for (const face of ['front', 'back', 'left', 'right'] as const) {
    gable(face, -2, 2, 'chiseled_quartz_block');
    gable(face, -5, -3, 'quartz_slab');
    gable(face, 3, 5, 'quartz_slab');
  }

  // =========================================================================
  // STEP 13: Gallery library, ivy, bells and light rods (Y 22–30)
  // =========================================================================
  for (const [x, z] of cellsAt(1)) {
    if (x === LADDER[0] && z === LADDER[1]) continue;
    const t = tOf(x, z);
    if (isArcT(t)) fill(x, 25, z, x, 29, z, 'bookshelf', 13, 'Gallery Bookshelf');
    else if (isPillarT(t)) {
      fill(x, 25, z, x, 27, z, 'bookshelf', 13, 'Gallery Bookshelf');
      set(x, 28, z, 'oak_slab', 13, 'Shelf Top');
    }
    set(x, 30, z, 'oak_planks', 13, 'Oak Arch Beam');
  }
  fill(-1, 25, -1, 1, 26, 1, 'bookshelf', 13, 'Central Book Stack');
  fill(-1, 27, -1, 1, 27, 1, 'oak_slab', 13, 'Stack Top');
  set(0, 28, 0, 'lantern', 13, 'Reading Lantern');
  set(-1, 28, -1, 'white_candle', 13, 'Candle');
  set(1, 28, 1, 'white_candle', 13, 'Candle');
  set(1, 28, -1, 'amethyst_cluster', 13, 'Amethyst Cluster');
  for (const [x, z] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) set(x, 25, z, 'lectern', 13, 'Lectern');
  for (const sx of [-5, 5])
    for (const sz of [-5, 5]) {
      fill(sx, 25, sz, sx, 26, sz, 'oak_fence', 13, 'Lantern Post');
      set(sx, 27, sz, 'lantern', 13, 'Post Lantern');
    }
  // Outside: light rods and gold bells on the pilasters
  for (const [x, z] of cellsAt(-2)) {
    const t = tOf(x, z);
    if (isArcT(t) || !isPillarT(t)) continue;
    fill(x, 25, z, x, 27, z, 'end_rod', 13, 'Light Rod');
    set(x, 30, z, 'bell', 13, 'Gold Bell');
  }
  // Ivy in the openings, on the terrace and spilling over the cornice
  for (const [x, z] of cellsAt(0)) {
    const t = tOf(x, z);
    if (isArcT(t) || isPillarT(t)) continue;
    const side = faceOf(x, z) === 'left' || faceOf(x, z) === 'right' ? 'x' : undefined;
    if (hash(x, 25, z) < 0.65) set(x, 25, z, 'azalea_leaves', 13, 'Ivy Planter');
    if (Math.abs(t) % 2 === 1) {
      // Ivy curtains beside the pillars: a clump of leaves under the lintel, vines below it
      const r = hash(x, 29, z);
      set(x, 29, z, r < 0.6 ? 'oak_leaves' : 'vine', 13, r < 0.6 ? 'Ivy Clump' : 'Hanging Ivy', r < 0.6 ? undefined : side);
      set(x, 28, z, 'vine', 13, 'Hanging Ivy', side);
      if (r < 0.45) set(x, 27, z, 'vine', 13, 'Hanging Ivy', side);
    }
  }
  for (const [x, z] of cellsAt(-1)) {
    if (isButtress(x, z) || isCorner(x, z)) continue;
    if (hash(x, 25, z) < 0.65) set(x, 25, z, hash(x, 26, z) < 0.5 ? 'oak_leaves' : 'azalea_leaves', 13, 'Terrace Ivy');
  }
  for (const [x, z] of cellsAt(-4)) {
    const r = hash(x, 23, z);
    if (r < 0.3) {
      set(x, 23, z, 'oak_leaves', 13, 'Cornice Ivy');
      if (r < 0.12) set(x, 22, z, 'vine', 13, 'Cornice Ivy', faceOf(x, z) === 'left' || faceOf(x, z) === 'right' ? 'x' : undefined);
    }
  }

  // =========================================================================
  // STEP 14: Ribbed prismarine onion dome (Y 32–44)
  // =========================================================================
  const DOME: Record<number, number> = { 32: 8.4, 33: 9.6, 34: 10.2, 35: 10.1, 36: 9.6, 37: 8.8, 38: 7.6, 39: 6.2, 40: 4.6, 41: 3.1, 42: 1.6 };
  for (let y = 32; y <= 42; y++) {
    const r = DOME[y];
    const rUp = DOME[y + 1] ?? 0;
    for (let x = -11; x <= 11; x++)
      for (let z = -11; z <= 11; z++) {
        const d = Math.hypot(x, z);
        const ang = Math.atan2(z, x);
        const toRib = ang - Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
        const rib = d > 1.5 && d * Math.abs(Math.sin(toRib)) < 0.55;
        if (d > (rib ? r + 0.6 : r)) continue;
        if (d <= r - 1.5 && d <= rUp - 0.2) continue; // hollow inside
        if (has(x, y, z)) continue; // the gables stand in front of the dome
        set(x, y, z, rib ? 'prismarine' : 'prismarine_bricks', 14, rib ? 'Dome Rib' : 'Prismarine Dome');
      }
  }

  // =========================================================================
  // STEP 15: White spires and the star finial (Y 34–53)
  // =========================================================================
  // Crown of the dome: a stepped white lantern, then the spire and the star
  fill(-1, 43, -1, 1, 43, 1, 'smooth_quartz', 15, 'Spire Base');
  for (const [x, z] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) set(x, 43, z, 'quartz_slab', 15, 'Spire Base Step');
  fill(-1, 44, -1, 1, 45, 1, 'quartz_bricks', 15, 'Spire Lantern');
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) set(x, 46, z, 'quartz_slab', 15, 'Spire Lantern Cap');
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(x, 46, z, 'smooth_quartz', 15, 'Spire Lantern Cap');
  fill(0, 47, 0, 0, 48, 0, 'quartz_pillar', 15, 'Central Spire');
  fill(0, 49, 0, 0, 50, 0, 'diorite_wall', 15, 'Central Spire');
  fill(0, 51, 0, 0, 53, 0, 'end_rod', 15, 'Star Finial');
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x, 52, z, 'end_rod', 15, 'Star Finial');
  // Tall spires on the four central gables
  for (const [x, z] of [[0, -11], [0, 11], [-11, 0], [11, 0]]) {
    fill(x, 35, z, x, 40, z, 'diorite_wall', 15, 'Gable Spire');
    fill(x, 41, z, x, 43, z, 'end_rod', 15, 'Gable Spire Tip');
  }
  // Corner spires on the turrets
  for (const sx of [-9, 9])
    for (const sz of [-9, 9]) {
      fill(sx, 35, sz, sx, 36, sz, 'quartz_pillar', 15, 'Corner Spire');
      fill(sx, 37, sz, sx, 42, sz, 'diorite_wall', 15, 'Corner Spire');
      fill(sx, 43, sz, sx, 45, sz, 'end_rod', 15, 'Corner Spire Tip');
    }
  // Little pinnacles on the side gables
  for (const face of ['front', 'back', 'left', 'right'] as const)
    for (const t of [-4, 4]) {
      const [x, z] = onFace(face, t);
      set(x, 34, z, 'end_rod', 15, 'Gable Pinnacle');
    }

  // =========================================================================
  // STEP 16: Round trees, flower beds and the shore border (Y 1–6)
  // =========================================================================
  const FLOWERS = ['poppy', 'allium', 'oxeye_daisy', 'pink_tulip', 'cornflower', 'azure_bluet'];
  const roundTree = (tx: number, tz: number, leaves: string) => {
    fill(tx, 1, tz, tx, 4, tz, 'oak_log', 16, 'Round Tree Trunk');
    for (let y = 3; y <= 4; y++)
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) if (dx || dz) set(tx + dx, y, tz + dz, leaves, 16, 'Round Tree Leaves');
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(tx + dx, 5, tz + dz, leaves, 16, 'Round Tree Leaves');
    set(tx, 6, tz, leaves, 16, 'Round Tree Leaves');
  };
  roundTree(-4, -16, 'oak_leaves');
  roundTree(-8, -15, 'azalea_leaves');
  roundTree(-12, -16, 'oak_leaves');
  roundTree(-16, -15, 'azalea_leaves');
  roundTree(-20, -13, 'oak_leaves');
  for (let x = -11; x <= 11; x++) {
    if (Math.abs(x) <= 2) continue;
    const r = hash(x, 1, -14);
    set(x, 1, -14, r < 0.4 ? 'flowering_azalea_leaves' : FLOWERS[Math.floor(r * 97) % FLOWERS.length], 16, r < 0.4 ? 'Flowering Bush' : 'Flower Bed');
  }
  for (let x = -26; x <= 34; x++) {
    if (Math.abs(x) <= 1) continue;
    const r = hash(x, 1, -19);
    if (r < 0.35) set(x, 1, -19, 'oak_leaves', 16, 'Shore Hedge');
    else if (r < 0.65) set(x, 1, -19, FLOWERS[Math.floor(r * 131) % FLOWERS.length], 16, 'Shore Flowers');
    else if (r < 0.8) set(x, 1, -19, 'short_grass', 16, 'Tall Grass');
    const g = hash(x, 1, -18);
    if (g < 0.25 && Math.abs(x) > 2) set(x, 1, -18, g < 0.12 ? 'short_grass' : FLOWERS[Math.floor(g * 211) % FLOWERS.length], 16, 'Shore Flowers');
  }
  for (let x = -24; x <= 32; x++)
    for (let z = -31; z <= -21; z++) if (hash(x, 1, z) < 0.015) set(x, 1, z, 'lily_pad', 16, 'Lily Pad');

  // =========================================================================
  // STEP 17: Blue-glass fountain and tall spruce trees on brick planters (Y 1–26)
  // =========================================================================
  const FX = 16;
  const FZ = -11;
  for (let x = FX - 2; x <= FX + 2; x++)
    for (let z = FZ - 2; z <= FZ + 2; z++) {
      const rim = Math.abs(x - FX) === 2 || Math.abs(z - FZ) === 2;
      if (rim) {
        set(x, 1, z, 'quartz_bricks', 17, 'Fountain Basin');
        set(x, 2, z, 'smooth_quartz_slab', 17, 'Basin Rim');
      } else if (x !== FX || z !== FZ) set(x, 1, z, 'water_block', 17, 'Fountain Water');
    }
  const sculpture: [number, number, number][] = [
    [0, 1, 0], [0, 2, 0], [-1, 2, 0], [0, 2, 1], [0, 3, 0], [1, 3, 0],
    [0, 4, 0], [0, 4, -1], [0, 5, 0], [-1, 5, 0], [0, 6, 0],
  ];
  for (const [dx, y, dz] of sculpture) set(FX + dx, y, FZ + dz, 'blue_stained_glass', 17, 'Blue Glass Fountain');
  fill(FX, 7, FZ, FX, 8, FZ, GLASS, 17, 'Fountain Spout');
  const spruce = (tx: number, tz: number) => {
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue;
        fill(tx + dx, 1, tz + dz, tx + dx, 2, tz + dz, 'bricks', 17, 'Brick Planter');
        set(tx + dx, 3, tz + dz, 'grass_block', 17, 'Planter Soil');
      }
    fill(tx, 1, tz, tx, 22, tz, 'spruce_log', 17, 'Spruce Trunk');
    for (let y = 5; y <= 25; y++) {
      let r = 0.8 + (3.0 * (25 - y)) / 20;
      if (y % 2 === 0 && y < 23) r -= 0.5;
      for (let dx = -4; dx <= 4; dx++)
        for (let dz = -4; dz <= 4; dz++) {
          if ((!dx && !dz && y <= 22) || Math.hypot(dx, dz) > r) continue;
          set(tx + dx, y, tz + dz, hash(tx + dx, y, tz + dz) < 0.35 ? 'spruce_leaves' : 'oak_leaves', 17, 'Spruce Foliage');
        }
    }
  };
  spruce(22, -7);
  spruce(29, -5);

  return Array.from(map.values());
}

// Step text uses the coordinates as built: +X is to the left of the front.
const VIEW_FRONT: [number, number, number] = [30, 30, -50];
const PAVILION_STEPS: ManualStep[] = [
  {
    id: 1,
    phase: 1,
    stageNumber: 1,
    shortLabel: 'Lake',
    title: 'Lake & Lawn',
    subtitle: 'Lay a wide lawn for the tower and garden, and flood a lake along the whole front.',
    dimensions: '61 × 50 blocks · Y 0',
    yRange: [0, 0],
    cameraPos: [34, 40, -62],
    cameraTarget: [-4, 0, -8],
    instructions: [
      { title: 'Lawn', detail: 'Grass Blocks from the shore back past the tower. The tower will stand centred on X 0, Z 0.', coords: 'X -34..26, Z -19..16, Y 0' },
      { title: 'Lake', detail: 'Water Sources in front of the lawn, 14 blocks deep from the shore.', coords: 'X -34..26, Z -33..-20, Y 0' },
      { title: 'Shore path', detail: 'A 3-wide Calcite path from the shore up to where the front steps will be.', coords: 'X -1..1, Z -18..-14, Y 0' },
    ],
    kidJob: 'Fill the lake: one Water Source in every corner of a square spreads fastest.',
    symmetryTip: 'Mark the centre (X 0, Z 0) with a block before you start: the whole tower is counted from it.',
    blueprintId: 'floor',
  },
  {
    id: 2,
    phase: 1,
    stageNumber: 2,
    shortLabel: 'Plinth',
    title: 'Plinth, Front Steps & Tiled Floor',
    subtitle: 'A rounded 25 × 25 quartz plinth, white steps to the door, and a checkered library floor with blue tile inlays.',
    dimensions: '25 × 26 blocks · Y 1',
    yRange: [1, 1],
    cameraPos: [22, 26, -32],
    cameraTarget: [0, 1, 0],
    instructions: [
      { title: 'Tower outline', detail: 'The tower is a 21 × 21 square with rounded corners: each side is flat for 13 blocks (-6..6 at ±10); going round a corner from the front, the next rows reach out to 8, 9 and 9 from the middle before the side runs flat (use the Layer grid). Lay Quartz Bricks on that outline: it carries the walls.', coords: 'X -10..10, Z -10..10, Y 1' },
      { title: 'Plinth', detail: 'One more ring of Quartz Bricks outside the outline, then a ring of Smooth Quartz Slabs.', coords: 'X -12..12, Z -12..12, Y 1' },
      { title: 'Front steps', detail: 'Five Quartz Stairs climbing toward the door, with five Quartz Slabs in front of them.', coords: 'X -2..2, Z -13..-12, Y 1' },
      { title: 'Library floor', detail: 'Inside the outline, checker Calcite and Polished Diorite. Set 2 × 2 patches of Light Blue Glazed Terracotta at the four corners (X and Z ±5..6) and 3 × 2 patches in the middle of each side.', coords: 'X -9..9, Z -9..9, Y 1' },
    ],
    kidJob: 'Lay the blue tile patches in the library floor.',
    symmetryTip: 'Build one quarter of the rounded outline and copy it to the other three corners.',
    blueprintId: 'floor',
  },
  {
    id: 3,
    phase: 1,
    stageNumber: 3,
    shortLabel: 'Lower Walls',
    title: 'Lower Walls, Arched Door & Tall Windows',
    subtitle: 'White walls on the outline with tall blue windows in every bay and a wooden door in the middle of the front.',
    dimensions: '21 × 21 blocks · Y 2–12',
    yRange: [2, 12],
    cameraPos: VIEW_FRONT,
    cameraTarget: [0, 7, 0],
    instructions: [
      { title: 'Walls and bays', detail: 'On each flat side, solid wall at positions -6, -2, 2 and 6 (counting along the side from its middle). Between them are three 3-wide window bays. Mix Calcite with some White Concrete and a few Polished Diorite for the white walls.', coords: 'Y 2–12 on the outline' },
      { title: 'Windows', detail: 'In each bay: a wall block at Y 2, Light Blue Stained Glass from Y 3 to 10 with a Blue Stained Glass transom at Y 7, then a pointed arch at Y 11 (Smooth Quartz either side, glass in the middle), wall at Y 12. The rounded corners are glass from Y 3 to 11.', coords: 'Y 2–12' },
      { title: 'Front door', detail: 'In the middle bay of the front: a Spruce Door at X 0 (Y 2–3) in a Spruce Plank frame up to Y 5, a Smooth Quartz arch with a Chiseled Quartz keystone at Y 6, and a window above it to Y 11.', coords: 'X -1..1, Z -10, Y 2–11' },
    ],
    kidJob: 'Fill the window bays with the light blue glass.',
    symmetryTip: 'All four sides are the same except the door: build one side and repeat it.',
    blueprintId: 'floor',
  },
  {
    id: 4,
    phase: 1,
    stageNumber: 4,
    shortLabel: 'Buttresses',
    title: 'Quartz Buttress Pillars',
    subtitle: 'Twenty quartz buttresses stand one block out from the solid parts of the wall, all the way to the cornice.',
    dimensions: '23 × 23 blocks · Y 2–21',
    yRange: [2, 21],
    cameraPos: VIEW_FRONT,
    cameraTarget: [0, 11, 0],
    instructions: [
      { title: 'Side buttresses', detail: 'In front of every solid wall position (-6, -2, 2, 6 on each side), one block out: Quartz Bricks at Y 2, Quartz Pillar up to Y 11, Chiseled Quartz at Y 12, Quartz Bricks at Y 13–14, Quartz Pillar up to Y 20, Chiseled Quartz at Y 21.', coords: 'Z -11 & 11, X ±11; Y 2–21' },
      { title: 'Corner buttresses', detail: 'The same column on each rounded corner, where the outline steps in diagonally.', coords: 'X ±9, Z ±9, Y 2–21' },
    ],
    kidJob: 'Place the Chiseled Quartz caps at Y 12 and Y 21 on every pillar.',
    symmetryTip: 'The front door sits between the two middle buttresses at X -2 and X 2.',
  },
  {
    id: 5,
    phase: 1,
    stageNumber: 5,
    shortLabel: 'Trim Band',
    title: 'Dark Trim Band',
    subtitle: 'A dark deepslate band around the middle of the tower with a slab ledge between the buttresses.',
    dimensions: '23 × 23 blocks · Y 13–14',
    yRange: [13, 14],
    cameraPos: VIEW_FRONT,
    cameraTarget: [0, 13, 0],
    instructions: [
      { title: 'Band', detail: 'Polished Deepslate on the whole outline at Y 13 and Deepslate Tiles at Y 14.', coords: 'Y 13–14 on the outline' },
      { title: 'Ledge', detail: 'Deepslate Tile Slabs one block out, between the buttresses.', coords: 'Y 13, one block outside the outline' },
    ],
    kidJob: 'Lay the slab ledge all the way around.',
    symmetryTip: 'The band is the floor level of the balcony inside: check it runs level all round.',
  },
  {
    id: 6,
    phase: 1,
    stageNumber: 6,
    shortLabel: 'Upper Walls',
    title: 'Upper Walls & Diamond Lattice',
    subtitle: 'The second row of tall windows, and a white diamond lattice window over the door.',
    dimensions: '21 × 21 blocks · Y 15–21',
    yRange: [15, 21],
    cameraPos: VIEW_FRONT,
    cameraTarget: [0, 17, 0],
    instructions: [
      { title: 'Upper windows', detail: 'Same bays as below: a wall course at Y 15, glass from Y 16 to 20, a pointed arch at Y 21. The rounded corners are glass from Y 16 to 20.', coords: 'Y 15–21' },
      { title: 'Diamond lattice', detail: 'Over the door: Chiseled Quartz on a diamond (X 0 at Y 16, 18 and 20; X ±1 at Y 17 and 19), glass between, Smooth Quartz in the top and bottom corners.', coords: 'X -1..1, Z -10, Y 15–21' },
    ],
    kidJob: 'Draw the diamond in Chiseled Quartz over the door.',
    symmetryTip: 'Count from the trim band: Y 15 is the first block above it.',
  },
  {
    id: 7,
    phase: 2,
    stageNumber: 7,
    shortLabel: 'Library',
    title: 'Library Platform, Desks & Lamp Posts',
    subtitle: 'A raised spruce platform in the middle of the hall with bookshelf desks, a shelf tower, lecterns, candles, amethyst and a red reading rug.',
    dimensions: '9 × 9 blocks · Y 2–7',
    yRange: [2, 7],
    cameraPos: [8, 40, -14],
    cameraTarget: [0, 2, 2],
    instructions: [
      { title: 'Platform', detail: 'A 7 × 7 Spruce Plank platform, edged with Spruce Slabs, with three Spruce Stairs up from the front.', coords: 'X -4..4, Z -4..4, Y 2' },
      { title: 'Lamp posts', detail: 'Two Lightning Rods with a Lantern on top at each corner of the platform.', coords: 'X ±4, Z ±4, Y 2–4' },
      { title: 'Desks and tower', detail: 'Bookshelf desks with Oak Slab tops on the left (X 2..3, Z -2..2), front right (X -3..-2, Z -2..0) and back (X -1..1, Z 3). A 2 × 2 bookshelf tower at the back right with an Oak Plank top and a Lantern.', coords: 'Y 3–7' },
      { title: 'Reading spot', detail: 'A 2 × 2 Red Carpet in the middle, two Lecterns beside it, White Candles and Amethyst Clusters on the desks.', coords: 'X 0..1, Z -1..0, Y 3' },
    ],
    kidJob: 'Put the candles and amethyst clusters on the desks.',
    symmetryTip: 'Use the Inside camera to look down into the hall.',
  },
  {
    id: 8,
    phase: 2,
    stageNumber: 8,
    shortLabel: 'Shelves',
    title: 'Bookshelf Walls & Staircase',
    subtitle: 'Bookshelves all around the inside of the walls, an oak beam under the balcony, and a staircase on a wedge of bookshelves up the left side.',
    dimensions: '19 × 19 blocks · Y 2–21',
    yRange: [2, 21],
    cameraPos: [-12, 42, -14],
    cameraTarget: [3, 5, 2],
    instructions: [
      { title: 'Wall shelves', detail: 'In the ring just inside the wall: tall bookshelf towers (Y 2–11) behind the solid wall parts and the corners, low shelves (Y 2–4, Oak Slab on top) under the windows. Leave the doorway (X -1..1) open. An Oak Plank beam runs all round at Y 12.', coords: 'Y 2–12, one block inside the wall' },
      { title: 'Staircase', detail: 'Two Spruce Stairs wide, climbing toward the back: Y 2 at Z -6, one up for every block back, to Y 12 at Z 4. Fill under every step with bookshelves.', coords: 'X 7..8, Z -6..4, Y 2–12' },
      { title: 'Bookshelf wall', detail: 'Beside the stairs, the wall ring is bookshelves all the way up to Y 20, with an Oak Plank trim at Y 21.', coords: 'X 9, Z -6..4, Y 2–21' },
    ],
    kidJob: 'Fill the bookshelf wedge under the staircase, one layer at a time.',
    symmetryTip: 'The staircase is on your left as you walk in through the door.',
  },
  {
    id: 9,
    phase: 2,
    stageNumber: 9,
    shortLabel: 'Balcony',
    title: 'Mezzanine Balcony, Reading Nooks & Ladder',
    subtitle: 'A 4-wide spruce balcony all around the hall, with a railing, upper bookshelves, lecterns and a reading desk, and a ladder up to the gallery.',
    dimensions: '19 × 19 blocks · Y 13–23',
    yRange: [13, 23],
    cameraPos: [10, 44, -16],
    cameraTarget: [0, 12, 3],
    instructions: [
      { title: 'Balcony floor', detail: 'Spruce Planks 4 blocks wide all around the inside, level with the dark band, except over the staircase side (X 6..9, Z -6..4) where the stairs come up.', coords: 'Y 13' },
      { title: 'Railing', detail: 'Oak Fence on the inner edge of the balcony, left open where the stairs arrive.', coords: 'Y 14, 4 blocks in from the wall' },
      { title: 'Upper shelves', detail: 'Against the wall: tall towers (Y 14–19, Oak Plank top, Lantern) behind the solid wall parts, low shelves (Y 14–15, Oak Slab top, a few candles) under the windows.', coords: 'Y 14–21' },
      { title: 'Nooks and ladder', detail: 'A bookshelf reading desk at the back (X -1..1, Z 7), lecterns on the right side (X -7, Z ±2) and front (X ±3, Z -7), azaleas in the back corners. A Ladder on the back wall at X -2 climbs from Y 14 to Y 23.', coords: 'Y 14–23' },
    ],
    kidJob: 'Place the lecterns and the reading desk on the balcony.',
    symmetryTip: 'The balcony sits on the bookshelf towers and the oak beam: build them first.',
  },
  {
    id: 10,
    phase: 2,
    stageNumber: 10,
    shortLabel: 'Cornice',
    title: 'Flared Cornice & Gallery Floor',
    subtitle: 'The cornice corbels out one block more on every course, with sea lanterns glowing underneath, and closes the tower with the tiled gallery floor and a wide terrace.',
    dimensions: '29 × 29 blocks · Y 22–24',
    yRange: [22, 24],
    cameraPos: [26, 18, -34],
    cameraTarget: [0, 22, 0],
    instructions: [
      { title: 'Cornice', detail: 'Quartz Bricks on the outline at Y 22–23. Y 22: Smooth Quartz two blocks out (Quartz Bricks over the buttresses, a Sea Lantern in the first ring in the middle of each bay). Y 23: Smooth Quartz three blocks out, with a Sea Lantern in the outer ring in the middle of each bay.', coords: 'Y 22–23' },
      { title: 'Gallery floor', detail: 'Cover the whole tower: Quartz Bricks on the outline, Calcite and Polished Diorite checker inside with four 2 × 2 blue inlays (X and Z ±3..4), and a Spruce Trapdoor over the ladder. Smooth Quartz three blocks out for the terrace, then a Smooth Quartz Slab lip.', coords: 'X -14..14, Z -14..14, Y 24' },
    ],
    kidJob: 'Hide a Sea Lantern in the middle of every window bay under the cornice.',
    symmetryTip: 'Each layer of the cornice is the outline grown by one more block.',
  },
  {
    id: 11,
    phase: 2,
    stageNumber: 11,
    shortLabel: 'Lights',
    title: 'Chandelier, Lanterns & Hanging Ivy',
    subtitle: 'A gold chandelier over the hall, lanterns on chains, ivy and light rods hanging from the ceiling, and vines under the balcony.',
    dimensions: '19 × 19 blocks · Y 11–23',
    yRange: [11, 23],
    cameraPos: [0, 8, -6],
    cameraTarget: [0, 18, 3],
    instructions: [
      { title: 'Chandelier', detail: 'A Chain from the ceiling to Y 19, a Block of Gold at Y 18, two Oak Fence arms each way, and a Lantern under each arm end.', coords: 'X -2..2, Z -2..2, Y 17–23' },
      { title: 'Hanging lanterns', detail: 'Four Chains of four with a Lantern at the bottom.', coords: 'X ±4, Z ±4, Y 19–23' },
      { title: 'Ivy and rods', detail: 'Oak Leaves under the ceiling around the edge with Vines hanging from some, End Rods hanging in pairs, and Vines under the balcony edge.', coords: 'Y 11–23' },
    ],
    kidJob: 'Hang the four chandelier lanterns.',
    symmetryTip: 'The chandelier hangs exactly over the reading rug.',
  },
  {
    id: 12,
    phase: 3,
    stageNumber: 12,
    shortLabel: 'Gallery',
    title: 'Gallery Pillars, Eaves & Gables',
    subtitle: 'An open gallery: pillars and pilasters over the buttresses, corner turrets, a quartz parapet, deep eaves, and stepped gables over every opening.',
    dimensions: '27 × 27 blocks · Y 25–34',
    yRange: [25, 34],
    cameraPos: [12, 36, -32],
    cameraTarget: [0, 29, -2],
    instructions: [
      { title: 'Pillars and openings', detail: 'On the outline: Quartz Brick pillars at -6, -2, 2 and 6 on each side, white wall on the rounded corners, open bays between, and a Smooth Quartz lintel all round at Y 30. Quartz Pillar pilasters one block out in front of each pillar.', coords: 'Y 25–30' },
      { title: 'Corner turrets and parapet', detail: 'Quartz Brick turrets on the corners up to Y 34 (Chiseled Quartz at Y 30 and 34). A stepped parapet of Quartz Slabs and Smooth Quartz, with gaps, along the terrace three blocks out.', coords: 'X ±9, Z ±9; Y 25–34' },
      { title: 'Ceiling and eaves', detail: 'Smooth Quartz over the whole gallery, Quartz Bricks one block out and Smooth Quartz Slabs two blocks out.', coords: 'Y 31' },
      { title: 'Gables', detail: 'One block out from the wall, a stepped gable over each bay: over the middle (-2..2) rows of 5, 3 and a Chiseled Quartz apex; over the side bays (3..5) a row of 3 and a slab. Quartz Slabs at the ends of each row.', coords: 'Y 32–34' },
    ],
    kidJob: 'Build the stepped gables: slab, block, block, block, slab.',
    symmetryTip: 'The gallery pillars sit right on top of the buttresses below.',
  },
  {
    id: 13,
    phase: 3,
    stageNumber: 13,
    shortLabel: 'Gallery Library',
    title: 'Gallery Library, Ivy & Bells',
    subtitle: 'Bookshelves and lecterns inside the gallery, gold bells and light rods outside, and ivy spilling out of the openings and over the cornice.',
    dimensions: '29 × 29 blocks · Y 22–30',
    yRange: [22, 30],
    cameraPos: [7, 31, -27],
    cameraTarget: [0, 28, -3],
    instructions: [
      { title: 'Inside', detail: 'Bookshelves behind the pillars (Y 25–27, Oak Slab top) and the corners (Y 25–29), an Oak Plank beam at Y 30, a 3 × 3 book stack in the middle with a lantern and candles, four lecterns, and lantern posts at the corners.', coords: 'X -9..9, Z -9..9, Y 25–30' },
      { title: 'Outside', detail: 'A stack of three End Rods in front of every pilaster and a Bell hanging under the eave above it.', coords: 'Two blocks out, Y 25–30' },
      { title: 'Ivy', detail: 'Azalea Leaves in the openings, Oak and Azalea Leaves on the terrace, clumps of Oak Leaves under the lintels beside every pillar with Vines hanging below, and Oak Leaves with Vines under the terrace lip.', coords: 'Y 22–29' },
    ],
    kidJob: 'Hang a gold Bell over every pilaster.',
    symmetryTip: 'Let the ivy go where it likes: it looks best when it isn\'t even.',
  },
  {
    id: 14,
    phase: 3,
    stageNumber: 14,
    shortLabel: 'Dome',
    title: 'Ribbed Prismarine Onion Dome',
    subtitle: 'A broad, hollow onion dome of Prismarine Bricks that bulges out past the gallery ceiling and pulls in to a low crown, with eight raised Prismarine ribs.',
    dimensions: '21 × 21 blocks · Y 32–42',
    yRange: [32, 42],
    cameraPos: [26, 46, -30],
    cameraTarget: [0, 37, 0],
    instructions: [
      { title: 'Dome rings', detail: 'Circles of these radii, Y 32 to 42: 8.4, 9.6, 10.2, 10.1, 9.6, 8.8, 7.6, 6.2, 4.6, 3.1, 1.6, so the dome bulges out past the gallery ceiling and then pulls in. Only the outer two blocks of each ring are needed; the top layers are solid.', coords: 'X -10..10, Z -10..10, Y 32–42' },
      { title: 'Ribs', detail: 'Along the 8 directions (front, back, sides and diagonals), Prismarine instead of Prismarine Bricks, standing a block proud of the dome where it fits.', coords: 'Y 32–42' },
    ],
    kidJob: 'Lay the Prismarine ribs from the bottom of the dome to the top.',
    symmetryTip: 'Every ring is a circle: use the Layer grid and copy each quarter.',
  },
  {
    id: 15,
    phase: 3,
    stageNumber: 15,
    shortLabel: 'Spires',
    title: 'White Spires & Star Finial',
    subtitle: 'A central quartz spire with an End Rod star, tall spires on the four main gables and the corner turrets, and little pinnacles on the side gables.',
    dimensions: '23 × 23 blocks · Y 34–53',
    yRange: [34, 53],
    cameraPos: [24, 52, -32],
    cameraTarget: [0, 42, 0],
    instructions: [
      { title: 'Spire lantern', detail: 'On the dome top: 3 × 3 Smooth Quartz with a Quartz Slab step on each side, a 3 × 3 Quartz Brick lantern two tall, and a cap of Smooth Quartz in a plus with Quartz Slabs on the corners.', coords: 'X -2..2, Z -2..2, Y 43–46' },
      { title: 'Central spire and star', detail: 'Two Quartz Pillars, two Diorite Walls, then three End Rods with four more End Rods around the middle one for the star.', coords: 'X -1..1, Z -1..1, Y 47–53' },
      { title: 'Gable spires', detail: 'On the apex of each middle gable: six Diorite Walls and three End Rods.', coords: 'X 0, Z ±11 and X ±11, Z 0; Y 35–43' },
      { title: 'Corner spires', detail: 'On each corner turret: two Quartz Pillars, six Diorite Walls and three End Rods.', coords: 'X ±9, Z ±9, Y 35–45' },
      { title: 'Pinnacles', detail: 'An End Rod on the apex of each small side gable.', coords: 'Y 34' },
    ],
    kidJob: 'Put the five End Rods of the star on the very top.',
    symmetryTip: 'The corner spires and the gable spires make a ring of eight around the dome.',
  },
  {
    id: 16,
    phase: 4,
    stageNumber: 16,
    shortLabel: 'Garden',
    title: 'Round Trees, Flower Bed & Shore',
    subtitle: 'Five little round trees on the left, a flower bed across the front, and a hedge with flowers along the water, plus a few lily pads.',
    dimensions: '61 × 20 blocks · Y 1–6',
    yRange: [1, 6],
    cameraPos: [20, 14, -36],
    cameraTarget: [4, 3, -14],
    instructions: [
      { title: 'Round trees', detail: 'Each: an Oak Log trunk 4 tall, a 3 × 3 ring of leaves at Y 3 and 4, a plus at Y 5 and one block on top. Oak and Azalea Leaves alternately.', coords: 'X 4, 8, 12, 16, 20; Z -16..-13' },
      { title: 'Flower bed', detail: 'Flowering Azalea bushes and flowers (Poppy, Allium, Oxeye Daisy, Pink Tulip, Cornflower, Azure Bluet) in a row in front of the steps, gap for the path.', coords: 'X -11..11, Z -14, Y 1' },
      { title: 'Shore', detail: 'Oak Leaves hedges, flowers and grass along the last row of lawn, a few flowers behind it, and lily pads on the lake.', coords: 'Z -19..-18, Y 1' },
    ],
    kidJob: 'Plant the flowers in the bed and along the shore.',
    symmetryTip: 'The trees stand left of the path, the fountain will be on the right.',
  },
  {
    id: 17,
    phase: 4,
    stageNumber: 17,
    shortLabel: 'Fountain',
    title: 'Blue-Glass Fountain & Tall Spruces',
    subtitle: 'A quartz basin with a twisting blue-glass water sculpture, and two tall spruces on brick planters to the right of the tower.',
    dimensions: '19 × 12 blocks · Y 1–25',
    yRange: [1, 25],
    cameraPos: [6, 22, -40],
    cameraTarget: [-20, 10, -8],
    instructions: [
      { title: 'Fountain', detail: 'A 5 × 5 Quartz Brick basin with a Smooth Quartz Slab rim and water inside. In the middle, Blue Stained Glass rising to Y 6, with a block stepping out each layer, and two Light Blue glass blocks on top.', coords: 'X -18..-14, Z -13..-9, Y 1–8' },
      { title: 'Brick planters', detail: 'A 3 × 3 Brick planter, 2 tall, with Grass Blocks on top, around each trunk.', coords: 'X -22, Z -7 and X -29, Z -5; Y 1–3' },
      { title: 'Spruces', detail: 'A Spruce Log trunk to Y 22. Leaves from Y 5 to 25 in circles that shrink from radius 3.8 to 0.7, every third layer a little smaller so the tree looks tiered.', coords: 'Y 1–25' },
    ],
    kidJob: 'Stack the blue glass of the fountain.',
    symmetryTip: 'Build the trunks first, then the leaves from the bottom up.',
  },
];

export const FANTASY_PAVILION_PROJECT: BuildProject = {
  id: 'fantasy-pavilion',
  projectNumber: '09',
  title: 'Fantasy Pavilion',
  shortTitle: 'Fantasy Pavilion',
  tagline:
    'A tall white library tower on a lake: blue-glass windows between quartz buttresses, an ivy-covered pillared gallery, a ribbed prismarine onion dome ringed by spires, and two floors of bookshelves inside.',
  difficulty: 'Masterpiece',
  mcVersion: 'Vanilla 1.20+',
  estimatedTime: '8–12 hrs · Masterpiece Build',
  dimensionsLabel: '61 × 50 × 54',
  footprintCenter: [-4, -6],
  footprintRadius: 52,
  heroPalette: ['calcite', 'light_blue_glass', 'prismarine_bricks', 'bookshelf', 'polished_deepslate'],
  phases: [
    { id: 1, title: 'Phase 1 · Lake, Plinth & Tower Walls', stageRange: 'Steps 1–6' },
    { id: 2, title: 'Phase 2 · Library, Balcony & Cornice', stageRange: 'Steps 7–11' },
    { id: 3, title: 'Phase 3 · Gallery, Dome & Spires', stageRange: 'Steps 12–15' },
    { id: 4, title: 'Phase 4 · Garden & Waterfront', stageRange: 'Steps 16–17' },
  ],
  steps: PAVILION_STEPS,
  cameraPresets: [
    { key: 'front', label: 'Front', pos: [30, 30, -62], target: [0, 24, 0] },
    { key: 'inside', label: 'Inside', pos: [5, 18, -6], target: [-1, 3, 4] },
    { key: 'gallery', label: 'Gallery', pos: [20, 30, -24], target: [0, 27, 0] },
    { key: 'top', label: 'Top', pos: [0, 110, -6], target: [0, 4, -6] },
  ],
  blueprints: [
    {
      id: 'floor',
      label: 'Floor Plan',
      title: 'Fantasy Pavilion Floor Plan',
      subtitle: 'Slide from the lawn (Y 0) up through the library, the balcony, the gallery and the dome.',
      mode: 'top-down',
      xRange: [-14, 14],
      zRange: [-14, 14],
      yRange: [0, 53],
      defaultY: 1,
      linkedStepId: 2,
      layerDescription: (y) =>
        y === 0
          ? 'Lawn, Lake & Path'
          : y === 1
          ? 'Plinth & Library Floor'
          : y <= 12
          ? 'Lower Walls, Library & Staircase'
          : y <= 14
          ? 'Trim Band & Balcony'
          : y <= 21
          ? 'Upper Walls & Balcony Shelves'
          : y <= 24
          ? 'Cornice & Gallery Floor'
          : y <= 31
          ? 'Gallery & Eaves'
          : y <= 44
          ? 'Gables & Onion Dome'
          : 'Spires & Star Finial',
    },
  ],
  vanillaCorrections: [],
  buildVoxels: () => buildPavilionVoxels(),
};
