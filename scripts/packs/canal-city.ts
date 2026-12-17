/**
 * Canal City: a featured collection of five packs on one shared map, drawn
 * from the owner's three reference pictures (a tree-lined canal between red
 * brick and dark towers, a canal street of lit terraced houses with a brick
 * arch bridge, and an overgrown stone-tower district).
 *
 *   npx tsx scripts/packs/canal-city.ts
 *
 * Writes public/packs/canal-city/*.cubelight.json and checks each pack reads
 * with no errors and no notes. Everything is seeded, so a rerun gives the
 * same files.
 *
 * The map (world coordinates, shared by every pack; Y 0 is the ground layer):
 *   - the canal runs along Z from -104 to 104, water X -4..4 at Y -2..-1;
 *   - quays or banks X ±5..±13, a road X ±14..±17, a pavement X ±18..±19;
 *   - tower plots X ±20..±38;
 *   - south district (Z < -37): brick and blackstone towers on tree-lined banks;
 *   - cross streets with bridges at Z -37..-31 and 31..37;
 *   - the middle (Z -30..30): terraced canal houses on stone quays, an arch bridge at Z 0;
 *   - north district (Z > 37): overgrown stone towers on wild banks;
 *   - the skyline: three glass towers past the canal's north end (Z 110..).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blockForMinecraftId } from '../../src/data/blocks';
import { readCubelightText, stringifyCubelight } from '../../src/format/cubelight';

type P3 = [number, number, number];
interface Placement {
  fill?: string;
  block?: string;
  from?: P3;
  to?: P3;
  at?: P3 | P3[];
  walls?: true;
  facing?: 'x';
  note?: string;
}
interface Step {
  name: string;
  phase: number;
  about: string;
  tip?: string;
  helper?: string;
  place: Placement[];
}
interface Opts {
  walls?: boolean;
  facing?: 'x';
  note?: string;
}

// --- Seeded randomness -------------------------------------------------------------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];

// --- A build, written in world coordinates -----------------------------------------
class Build {
  palette = new Map<string, string>();
  phases: { id: number; title: string }[] = [];
  steps: Step[] = [];
  private ph = 0;
  private cur?: Step;
  constructor(
    public title: string,
    public tagline: string,
    public style: string,
    /** Where the build's own [0, 0, 0] sits on the shared map. */
    public at: P3
  ) {}

  phase(title: string) {
    this.phases.push({ id: this.phases.length + 1, title });
    this.ph = this.phases.length;
  }
  step(name: string, about: string, tip?: string, helper?: string) {
    this.cur = { name, phase: this.ph, about, ...(tip ? { tip } : {}), ...(helper ? { helper } : {}), place: [] };
    this.steps.push(this.cur);
  }
  private key(id: string) {
    if (id === 'air') return 'air';
    if (!blockForMinecraftId(id)) throw new Error(`${this.title}: unknown block ${id}`);
    const key = id.slice(0, 32);
    this.palette.set(key, `minecraft:${id}`);
    return key;
  }
  private rel = (p: P3): P3 => [p[0] - this.at[0], p[1] - this.at[1], p[2] - this.at[2]];
  private push(p: Placement, o: Opts) {
    if (!this.cur) throw new Error(`${this.title}: place before step`);
    if (o.walls) p.walls = true;
    if (o.facing) p.facing = o.facing;
    if (o.note) p.note = o.note;
    this.cur.place.push(p);
  }
  fill(id: string, a: P3, b: P3, o: Opts = {}) {
    const lo: P3 = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])];
    const hi: P3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
    this.push({ fill: this.key(id), from: this.rel(lo), to: this.rel(hi) }, o);
  }
  walls(id: string, a: P3, b: P3, o: Opts = {}) {
    this.fill(id, a, b, { ...o, walls: true });
  }
  blocks(id: string, pts: P3[], o: Opts = {}) {
    if (!pts.length) return;
    const seen = new Set<string>();
    const uniq = pts.filter((p) => !seen.has(p.join()) && !!seen.add(p.join()));
    this.push({ block: this.key(id), at: uniq.length === 1 ? this.rel(uniq[0]) : uniq.map(this.rel) }, o);
  }
  json() {
    const steps = this.steps.filter((s) => s.place.length);
    return {
      title: this.title,
      tagline: this.tagline,
      author: 'Claude',
      style: this.style,
      survival: true,
      editions: ['java', 'bedrock'],
      palette: Object.fromEntries(this.palette),
      phases: this.phases.filter((p) => steps.some((s) => s.phase === p.id)),
      steps,
    };
  }
}

// --- Shared pieces -------------------------------------------------------------------
/** A round tree: a log trunk and a leaf crown, a few leaves missing at the edge. */
function tree(
  b: Build,
  r: () => number,
  x: number,
  y0: number,
  z: number,
  o: { log: string; leaves: string; trunk: number; radius: number; thick?: boolean; accent?: string; clipZ?: [number, number] }
) {
  const t = o.thick ? 1 : 0;
  b.fill(o.log, [x, y0, z], [x + t, y0 + o.trunk - 1, z + t]);
  const cy = y0 + o.trunk - 1;
  const R = o.radius;
  const leaves: P3[] = [];
  const accent: P3[] = [];
  const cx = x + t / 2;
  const cz = z + t / 2;
  for (let dy = -Math.ceil(R * 0.6); dy <= Math.ceil(R * 0.9); dy++)
    for (let dx = -Math.ceil(R) - t; dx <= Math.ceil(R) + t; dx++)
      for (let dz = -Math.ceil(R) - t; dz <= Math.ceil(R) + t; dz++) {
        const px = x + dx;
        const pz = z + dz;
        const d = Math.hypot(px - cx, pz - cz, dy * 1.35);
        if (d > R + 0.35) continue;
        const inTrunk = px >= x && px <= x + t && pz >= z && pz <= z + t && dy <= 0;
        if (inTrunk) continue;
        if (o.clipZ && (pz < o.clipZ[0] || pz > o.clipZ[1])) continue;
        if (d > R - 0.9 && r() < 0.22) continue;
        (o.accent && r() < 0.18 ? accent : leaves).push([px, cy + dy, pz]);
      }
  // Drop leaves that touch nothing: every leaf joins the crown or the trunk.
  const crown = new Set([...leaves, ...accent].map((p) => p.join()));
  for (let y = y0; y < y0 + o.trunk; y++) for (let dx = 0; dx <= t; dx++) for (let dz = 0; dz <= t; dz++) crown.add([x + dx, y, z + dz].join());
  const joined = (p: P3) =>
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, c, e]) => crown.has([p[0] + a, p[1] + c, p[2] + e].join()));
  b.blocks(o.leaves, leaves.filter(joined));
  if (o.accent) b.blocks(o.accent, accent.filter(joined));
}

/** A street lamp: a fence post with a lantern on top. */
function lamps(b: Build, pts: [number, number][], post = 'dark_oak_fence') {
  for (const [x, z] of pts) b.fill(post, [x, 1, z], [x, 2, z]);
  b.blocks('lantern', pts.map(([x, z]) => [x, 3, z] as P3));
}

/** The canal's water and stone quay walls for a stretch of Z. */
function canal(b: Build, z1: number, z2: number, quay = 'stone_bricks', quayTop = 'smooth_stone') {
  b.fill('water', [-4, -2, z1], [4, -1, z2], { note: 'Canal: two blocks deep' });
  for (const s of [-1, 1]) {
    b.fill(quay, [5 * s, -2, z1], [5 * s, -1, z2]);
    b.fill(quayTop, [5 * s, 0, z1], [5 * s, 0, z2]);
  }
}

/** A road with a pavement on each side of the canal, Z z1..z2. */
function roads(b: Build, z1: number, z2: number) {
  for (const s of [-1, 1]) {
    b.fill('gray_concrete', [14 * s, 0, z1], [17 * s, 0, z2]);
    b.fill('smooth_stone', [18 * s, 0, z1], [19 * s, 0, z2]);
  }
}

// --- Towers --------------------------------------------------------------------------
interface TowerSpec {
  name: string;
  tagline: string;
  /** Footprint's low corner and size; sizes are 3n + 1 so piers land on both corners. */
  x: number;
  z: number;
  w: number;
  d: number;
  /** Floors in each tier; each tier above steps in 3 blocks on every side. */
  tiers: number[];
  pier: string;
  band: string;
  glass: string;
  lit: string;
  litRate: number;
  /** Blocks mixed into piers and bands now and then (weathered stone). */
  mix?: { id: string; rate: number }[];
  base: string;
  /** Which side faces the street: -1 is the low-X wall, 1 the high-X wall. */
  front: -1 | 1;
  roofGarden?: boolean;
  roofTree?: boolean;
  vines?: number;
  /** Wooden balconies on the street side every n floors. */
  balconies?: { every: number; floor: string; rail: string };
  crown?: string;
  seed: number;
}
const FLOOR = 3;

function tower(t: TowerSpec): Build {
  const r = rng(t.seed);
  const x2 = t.x + t.w - 1;
  const z2 = t.z + t.d - 1;
  const cx = Math.round((t.x + x2) / 2);
  const cz = Math.round((t.z + z2) / 2);
  const totalFloors = t.tiers.reduce((a, n) => a + n, 0);
  const b = new Build(t.name, t.tagline, 'City tower', [cx, 0, cz]);
  const frontX = t.front < 0 ? t.x : x2;
  const side = t.front < 0 ? 'west (low X)' : 'east (high X)';

  b.phase('Ground floor');
  b.step(
    'Plot and lobby walls',
    `Pave the ${t.w} × ${t.d} plot and raise the lobby: the ground floor's walls, ${FLOOR} blocks high, with tall windows between the corner piers.`,
    `The street door is in the middle of the ${side} wall, facing the canal. Put the paving down first; every pier stands on it.`,
    'Lay the paving while the other builder starts the corner piers.'
  );
  b.fill(t.base, [t.x, 0, t.z], [x2, 0, z2]);
  b.walls(t.lit, [t.x, 1, t.z], [x2, FLOOR, z2]);
  b.walls(t.pier, [t.x, FLOOR + 1, t.z], [x2, FLOOR + 1, z2]);
  const piersAt = (lo: number, hi: number) => {
    const out: number[] = [];
    for (let p = lo; p <= hi; p += 3) out.push(p);
    return out;
  };
  for (const px of piersAt(t.x, x2)) for (const pz of [t.z, z2]) b.fill(t.pier, [px, 1, pz], [px, FLOOR, pz]);
  for (const pz of piersAt(t.z, z2)) for (const px of [t.x, x2]) b.fill(t.pier, [px, 1, pz], [px, FLOOR, pz]);
  b.blocks('dark_oak_door', [[frontX, 1, cz], [frontX, 2, cz]], { facing: 'x', note: 'Street door' });
  b.fill(t.pier, [frontX + t.front, 1, cz - 2], [frontX + t.front, 2, cz - 2], { note: 'Lamp pillar' });
  b.fill(t.pier, [frontX + t.front, 1, cz + 2], [frontX + t.front, 2, cz + 2]);
  b.blocks('lantern', [[frontX + t.front, 3, cz - 2], [frontX + t.front, 3, cz + 2]]);

  // The floors above, tier by tier, a step every few floors.
  let floor = 1; // floor 0 is the lobby
  let inset = 0;
  t.tiers.forEach((floors, ti) => {
    const ax = t.x + inset;
    const az = t.z + inset;
    const bx = x2 - inset;
    const bz = z2 - inset;
    const yBase = floor * FLOOR + 1; // the band under this tier's first floor
    if (ti === 0) b.phase('Tower');
    else {
      b.phase(`Upper tier ${ti}`);
    }
    if (ti > 0) {
      // A terrace on the roof of the tier below, with a parapet.
      const px = t.x + inset - 3;
      const pz = t.z + inset - 3;
      const qx = x2 - inset + 3;
      const qz = z2 - inset + 3;
      b.step(
        `Terrace at floor ${floor}`,
        `Close the roof of the tier below and set the next tier 3 blocks in on every side, leaving a terrace with a parapet.`,
        `The new walls start at X ${ax - b.at[0]} to ${bx - b.at[0]}, Z ${az - b.at[2]} to ${bz - b.at[2]} (from the build's centre).`
      );
      b.fill(t.band, [px, yBase - 1, pz], [qx, yBase - 1, qz]);
      b.walls(t.crown ?? t.band, [px, yBase, pz], [qx, yBase, qz]);
      if (t.roofGarden) {
        const pts: P3[] = [];
        for (let x = px + 1; x <= qx - 1; x++)
          for (const z of [pz + 1, qz - 1]) if (r() < 0.55) pts.push([x, yBase, z]);
        for (let z = pz + 1; z <= qz - 1; z++)
          for (const x of [px + 1, qx - 1]) if (r() < 0.55) pts.push([x, yBase, z]);
        b.blocks(pick(r, ['oak_leaves', 'azalea_leaves']), pts);
      }
    }
    const groups: [number, number][] = [];
    for (let f = 0; f < floors; f += 6) groups.push([f, Math.min(floors, f + 6) - 1]);
    for (const [f1, f2] of groups) {
      const a = floor + f1;
      const c = floor + f2;
      const ylo = a * FLOOR + 1;
      const yhi = c * FLOOR + FLOOR;
      b.step(
        `Floors ${a}–${c}`,
        `Raise floors ${a} to ${c}: glass all round, then the piers every third block and a ${t.band.replace(/_/g, ' ')} band under each floor. Some windows are lit.`,
        `Each floor is ${FLOOR} blocks: one band, two of window. The piers line up with the ones below.`,
        'Fill the lit windows while the other builder runs the bands.'
      );
      b.walls(t.glass, [ax, ylo, az], [bx, yhi, bz]);
      for (const px of piersAt(ax, bx)) for (const pz of [az, bz]) b.fill(t.pier, [px, ylo, pz], [px, yhi, pz]);
      for (const pz of piersAt(az, bz)) for (const px of [ax, bx]) b.fill(t.pier, [px, ylo, pz], [px, yhi, pz]);
      for (let f = a; f <= c; f++) b.walls(t.band, [ax, f * FLOOR + 1, az], [bx, f * FLOOR + 1, bz]);
      // Lit windows: whole two-by-two window cells.
      const lit: P3[] = [];
      const mix = new Map<string, P3[]>();
      for (let f = a; f <= c; f++) {
        const y = f * FLOOR + 2;
        const cells: P3[][] = [];
        for (let px = ax + 1; px < bx; px += 3)
          for (const pz of [az, bz]) cells.push([[px, y, pz], [px + 1, y, pz], [px, y + 1, pz], [px + 1, y + 1, pz]]);
        for (let pz = az + 1; pz < bz; pz += 3)
          for (const px of [ax, bx]) cells.push([[px, y, pz], [px, y, pz + 1], [px, y + 1, pz], [px, y + 1, pz + 1]]);
        for (const cell of cells) if (r() < t.litRate) lit.push(...cell);
        if (t.mix) {
          for (const m of t.mix) {
            const list = mix.get(m.id) ?? [];
            for (let x = ax; x <= bx; x++)
              for (const z of [az, bz]) if (r() < m.rate) list.push([x, f * FLOOR + 1, z]);
            for (let z = az + 1; z < bz; z++)
              for (const x of [ax, bx]) if (r() < m.rate) list.push([x, f * FLOOR + 1, z]);
            for (const px of piersAt(ax, bx))
              for (const pz of [az, bz]) for (let yy = y; yy <= y + 1; yy++) if (r() < m.rate) list.push([px, yy, pz]);
            mix.set(m.id, list);
          }
        }
      }
      b.blocks(t.lit, lit);
      for (const [id, pts] of mix) b.blocks(id, pts);
      if (t.balconies) {
        const deck: P3[] = [];
        const rail: P3[] = [];
        for (let f = a; f <= c; f++) {
          if (f % t.balconies.every !== 0) continue;
          const y = f * FLOOR + 1;
          const bxw = (t.front < 0 ? ax : bx) + t.front;
          for (let z = az + 1; z < bz; z++) {
            deck.push([bxw, y, z]);
            rail.push([bxw, y + 1, z]);
          }
        }
        b.blocks(t.balconies.floor, deck);
        b.blocks(t.balconies.rail, rail);
      }
    }
    floor += floors;
    inset += 3;
  });

  // Roof.
  inset -= 3;
  const ax = t.x + inset;
  const az = t.z + inset;
  const bx = x2 - inset;
  const bz = z2 - inset;
  const yRoof = totalFloors * FLOOR + FLOOR + 1;
  b.phase('Roof');
  b.step(
    'Roof and parapet',
    `Close the top with a flat roof at height ${yRoof} and a parapet round the edge${t.roofGarden ? ', then plant the roof garden' : ''}.`,
    t.roofTree ? 'Plant the roof tree in the middle; its leaves hang over the parapet.' : 'The parapet is one block high, on the outer edge of the roof.'
  );
  b.fill(t.band, [ax, yRoof, az], [bx, yRoof, bz]);
  b.walls(t.crown ?? t.pier, [ax, yRoof + 1, az], [bx, yRoof + 1, bz]);
  if (t.roofGarden) {
    b.fill('moss_block', [ax + 1, yRoof, az + 1], [bx - 1, yRoof, bz - 1]);
    const bush: P3[] = [];
    const grass: P3[] = [];
    for (let x = ax + 1; x < bx; x++)
      for (let z = az + 1; z < bz; z++) {
        const edge = x === ax + 1 || x === bx - 1 || z === az + 1 || z === bz - 1;
        if (edge && r() < 0.6) bush.push([x, yRoof + 1, z]);
        else if (r() < 0.25) grass.push([x, yRoof + 1, z]);
      }
    b.blocks('azalea_leaves', bush);
    b.blocks('short_grass', grass);
  }
  if (t.roofTree) {
    tree(b, r, Math.round((ax + bx) / 2), yRoof + 1, Math.round((az + bz) / 2), {
      log: 'oak_log',
      leaves: 'oak_leaves',
      trunk: 4,
      radius: Math.min(4, (bx - ax) / 2 - 1),
    });
  }
  if (t.vines) {
    b.step(
      'Hanging vines',
      'Hang vines down the walls from the roof and the terraces, on the outside of the piers.',
      'Vines need a wall behind them: put each one against a pier or band block.'
    );
    const vines: P3[] = [];
    const yTop = yRoof;
    for (let n = 0; n < t.vines; n++) {
      const sideN = Math.floor(r() * 4);
      const len = 3 + Math.floor(r() * 12);
      const top = yTop - Math.floor(r() * 10);
      let p: [number, number];
      if (sideN === 0) p = [t.x - 1, t.z + 1 + Math.floor(r() * (t.d - 2))];
      else if (sideN === 1) p = [x2 + 1, t.z + 1 + Math.floor(r() * (t.d - 2))];
      else if (sideN === 2) p = [t.x + 1 + Math.floor(r() * (t.w - 2)), t.z - 1];
      else p = [t.x + 1 + Math.floor(r() * (t.w - 2)), z2 + 1];
      for (let y = top; y > top - len && y > 4; y--) vines.push([p[0], y, p[1]]);
    }
    // Vines on the lower tier only, where the wall is.
    b.blocks('vine', vines.filter(([, y]) => y <= t.tiers[0] * FLOOR + FLOOR));
  }
  return b;
}

// --- Packs ---------------------------------------------------------------------------
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '../../public/packs/canal-city');

interface PackOut {
  file: string;
  title: string;
  tagline: string;
  builds: Build[];
}

// 1. Land: the canal, banks, streets and bridges.
function landSouth(): Build {
  const r = rng(11);
  const b = new Build(
    'South canal and tree banks',
    'The canal’s south reach: stone quays, a park strip of oaks on each bank with a footpath and lamps, the roads, and an iron footbridge.',
    'Canal park',
    [0, 0, -71]
  );
  b.phase('Water and quays');
  b.step('Dig the canal', 'Dig the canal 9 wide and 2 deep from Z -104 to -38, line both sides with stone-brick quay walls, and fill it with water.', 'The water is X -4 to 4; the quay walls are X -5 and 5, capped with smooth stone at ground level.', 'Carry water buckets from a nearby source while the walls go up.');
  canal(b, -104, -38);
  b.fill('stone_bricks', [-5, -2, -105], [5, 0, -105], { note: 'Canal end wall' });
  b.phase('Banks and streets');
  b.step('Park strips and roads', 'Lay the park strip on each bank: grass with a dirt footpath down the middle, then the road and the pavement beyond it.', 'Grass X 6 to 13 (and -6 to -13), path X 9 to 10, road X 14 to 17, pavement X 18 to 19.');
  for (const s of [-1, 1]) {
    b.fill('grass_block', [6 * s, 0, -104], [13 * s, 0, -38]);
    b.fill('dirt_path', [9 * s, 0, -104], [10 * s, 0, -38]);
  }
  roads(b, -104, -38);
  b.step('Footbridge', 'Build the iron footbridge across the canal at Z -70: a three-wide stone deck with iron-bar rails.', 'The deck is level with the quays, so you walk straight across.');
  b.fill('polished_andesite', [-4, 0, -71], [4, 0, -69]);
  b.fill('iron_bars', [-5, 1, -72], [5, 1, -72]);
  b.fill('iron_bars', [-5, 1, -68], [5, 1, -68]);
  b.phase('Trees and lamps');
  b.step('Oak rows', 'Plant two rows of oaks along each bank, staggered so the crowns close over the canal. One maple-red tree on the west bank.', 'Trunks stand at X 7 and 12 (and -7, -12), five blocks apart along the bank.', 'Plant saplings and grow them with bone meal, or build the crowns by hand.');
  let n = 0;
  for (const s of [-1, 1])
    for (const [col, off] of [[7, 0], [12, 2]] as const)
      for (let z = -102 + off; z <= -40; z += 5) {
        if (z >= -73 && z <= -67) continue;
        const red = s < 0 && col === 7 && z === -87;
        tree(b, r, col * s, 1, z, {
          log: red ? 'dark_oak_log' : 'oak_log',
          leaves: red ? 'nether_wart_block' : pick(r, ['oak_leaves', 'oak_leaves', 'dark_oak_leaves']),
          trunk: 4 + Math.floor(r() * 2),
          radius: 2.4 + r() * 0.6,
          clipZ: [-104, -38],
        });
        n++;
      }
  b.step('Lamps', 'Set a lantern on a fence post every eight blocks along both footpaths.', 'The posts stand on the path’s canal side, at X 8 and -8.');
  const lp: [number, number][] = [];
  for (const s of [-1, 1]) for (let z = -100; z <= -40; z += 8) lp.push([8 * s, z]);
  lamps(b, lp);
  return b;
}

function crossStreet(z1: number, name: string, south: boolean): Build {
  const z2 = z1 + 6;
  const b = new Build(
    name,
    south
      ? 'A cross street over the canal on a stone road bridge, with lamp posts at both ends.'
      : 'The north cross street and its stone road bridge, where the canal turns wild.',
    'Bridge',
    [0, 0, z1 + 3]
  );
  b.phase('Bridge');
  b.step('Canal under the bridge', `Carry the canal and its quays on under the street, Z ${z1} to ${z2}.`);
  canal(b, z1, z2);
  b.step('Road and bridge deck', 'Lay the cross street from X -40 to 40, with pavements on both sides, straight over the canal on a stone-brick deck.', 'The road is level with the quays. The deck is the road itself over the water.');
  b.fill('gray_concrete', [-40, 0, z1 + 1], [40, 0, z2 - 1]);
  b.fill('smooth_stone', [-40, 0, z1], [40, 0, z1]);
  b.fill('smooth_stone', [-40, 0, z2], [40, 0, z2]);
  b.fill('stone_bricks', [-5, 0, z1], [5, 0, z1]);
  b.fill('stone_bricks', [-5, 0, z2], [5, 0, z2]);
  b.fill('stone_bricks', [-5, -1, z1], [5, -1, z1 + 0]);
  b.fill('stone_bricks', [-5, -1, z2], [5, -1, z2]);
  b.step('Parapets and lamps', 'Run a stone-brick wall along both sides of the bridge and set a lamp at each corner.', 'The parapets stand on the pavement edge, X -6 to 6.');
  b.fill('stone_brick_wall', [-6, 1, z1], [6, 1, z1]);
  b.fill('stone_brick_wall', [-6, 1, z2], [6, 1, z2]);
  b.blocks('lantern', [[-6, 2, z1], [6, 2, z1], [-6, 2, z2], [6, 2, z2]]);
  return b;
}

function landMiddle(): Build {
  const r = rng(23);
  const b = new Build(
    'Canal-house quays',
    'The middle reach: paved quays with black railings, planters and lamps in front of the canal houses, landing steps down to the water, the brick arch bridge, and a small tree square.',
    'Quayside',
    [0, 0, 0]
  );
  b.phase('Water and quays');
  b.step('Canal and quay walls', 'Carry the canal on from Z -30 to 30 between stone-brick quays.', 'Same section as the rest: water X -4 to 4, two deep.');
  canal(b, -30, 30, 'stone_bricks', 'stone_bricks');
  b.step('Quayside paving', 'Pave the quays in front of the houses, X 6 to 10 on each side, with a band of polished andesite along the middle, and the back lanes behind the houses.', 'The houses stand on X 11 to 20; the back lane is X 21 to 24.');
  for (const s of [-1, 1]) {
    b.fill('stone_bricks', [6 * s, 0, -30], [10 * s, 0, 30]);
    b.fill('polished_andesite', [8 * s, 0, -30], [8 * s, 0, 30]);
    b.fill('polished_andesite', [21 * s, 0, -30], [24 * s, 0, 30]);
  }
  b.step('Landing steps', 'Cut two sets of steps down to the water on each quay, where boats can tie up.', 'Each landing is three blocks wide: a stair at the quay edge and one more below it, in the water.');
  const steps: P3[] = [];
  for (const s of [-1, 1])
    for (const zc of [-16, 16]) for (let z = zc - 1; z <= zc + 1; z++) steps.push([5 * s, 0, z], [4 * s, -1, z]);
  b.blocks('stone_brick_stairs', steps, { facing: 'x', note: 'Landing steps' });
  b.phase('Railings, flowers and lamps');
  b.step('Railings', 'Run black iron railings along both quay edges, leaving gaps at the landings and the bridge.', 'The railing stands on the quay wall, X 5 and -5, one block up.');
  for (const s of [-1, 1]) {
    const runs: [number, number][] = [[-30, -18], [-14, -4], [4, 14], [18, 30]];
    for (const [a, c] of runs) b.fill('iron_bars', [5 * s, 1, a], [5 * s, 1, c], { facing: 'x' });
  }
  b.step('Planters and lamps', 'Set planters of red and white flowers along the house side of the quay, with a lamp post between every pair.', 'Planters are a spruce-plank box at X 10 with flowers on top; lamps at X 6.');
  const box: P3[] = [];
  const red: P3[] = [];
  const white: P3[] = [];
  for (const s of [-1, 1])
    for (let z = -28; z <= 28; z += 6) {
      if (Math.abs(z) < 4) continue;
      for (let dz = 0; dz < 2; dz++) {
        box.push([10 * s, 1, z + dz]);
        (r() < 0.55 ? red : white).push([10 * s, 2, z + dz]);
      }
    }
  b.blocks('spruce_planks', box);
  b.blocks('red_tulip', red);
  b.blocks('oxeye_daisy', white);
  const lp: [number, number][] = [];
  for (const s of [-1, 1]) for (let z = -25; z <= 25; z += 6) if (Math.abs(z) > 3) lp.push([6 * s, z]);
  lamps(b, lp);
  b.phase('Arch bridge');
  b.step('Arch', 'Build the brick arch over the canal at Z 0: two springers on the quay walls and the arch rising to the deck.', 'The arch is five blocks wide, Z -2 to 2. The water stays open under it.');
  b.fill('bricks', [-4, -1, -2], [-4, 0, 2]);
  b.fill('bricks', [4, -1, -2], [4, 0, 2]);
  b.fill('bricks', [-3, 0, -2], [3, 0, 2]);
  b.fill('air', [-2, 0, -2], [2, 0, 2]);
  b.step('Deck, ramps and parapets', 'Lay the brick deck one block above the quays, with stair ramps at each end and brick-wall parapets with lanterns.', 'Ramps climb along X: turn the west ramp’s stairs to climb east and the east ramp’s to climb west.');
  b.fill('bricks', [-6, 1, -2], [6, 1, 2]);
  b.fill('brick_stairs', [-7, 1, -2], [-7, 1, 2], { facing: 'x' });
  b.fill('brick_stairs', [7, 1, -2], [7, 1, 2], { facing: 'x' });
  b.fill('brick_wall', [-6, 2, -2], [6, 2, -2]);
  b.fill('brick_wall', [-6, 2, 2], [6, 2, 2]);
  b.blocks('lantern', [[-6, 3, -2], [6, 3, -2], [-6, 3, 2], [6, 3, 2]]);
  b.phase('Tree square');
  b.step('Tree square', 'Behind the west houses, pave a small square with four trees and benches, X -26 to -34, Z -6 to 6.', 'The square opens off the back lane.');
  b.fill('stone_bricks', [-34, 0, -6], [-25, 0, 6]);
  b.fill('mossy_stone_bricks', [-31, 0, -3], [-28, 0, 3]);
  for (const [x, z] of [[-27, -4], [-32, -4], [-27, 4], [-32, 4]] as [number, number][])
    tree(b, r, x, 1, z, { log: 'oak_log', leaves: 'oak_leaves', trunk: 4, radius: 2.3 });
  b.fill('spruce_slab', [-30, 1, -1], [-29, 1, 1]);
  return b;
}

function landNorth(): Build {
  const r = rng(37);
  const b = new Build(
    'North canal and wild banks',
    'The north reach, gone wild: grassy banks with yellow flowers, old stone steps, tall dark oaks over the water, a wooden footbridge and the plaza at the canal’s end.',
    'Wild canal',
    [0, 0, 74]
  );
  b.phase('Water and banks');
  b.step('Canal', 'Dig the canal on from Z 38 to 104, 9 wide and 2 deep, and fill it.', 'Here there are no quay walls: the banks come down to the water.');
  b.fill('water', [-4, -2, 38], [4, -1, 104]);
  b.fill('stone_bricks', [-5, -2, 105], [5, 0, 105], { note: 'Canal end wall' });
  b.step('Grass banks', 'Build the banks: a low grass edge at the water, then the bank at ground level with a dirt path and the road beyond.', 'The water edge is X 5 (and -5) one block down; the bank is X 6 to 13; the path X 11 to 12.');
  for (const s of [-1, 1]) {
    b.fill('dirt', [5 * s, -2, 38], [5 * s, -2, 104]);
    b.fill('grass_block', [5 * s, -1, 38], [5 * s, -1, 104]);
    b.fill('grass_block', [6 * s, 0, 38], [13 * s, 0, 104]);
    b.fill('dirt_path', [11 * s, 0, 38], [12 * s, 0, 104]);
  }
  roads(b, 38, 104);
  b.step('Old stone steps', 'Set broken stone-brick steps down the banks here and there, half buried in the grass.', 'Steps climb along X from the water edge to the bank.');
  const st: P3[] = [];
  const slab: P3[] = [];
  const cobble: P3[] = [];
  for (const s of [-1, 1])
    for (let z = 42; z <= 102; z += 9 + Math.floor(r() * 4)) {
      for (let dz = 0; dz < 2 + Math.floor(r() * 2); dz++) {
        st.push([5 * s, 0, z + dz]);
        if (r() < 0.6) slab.push([6 * s, 1, z + dz]);
      }
      if (r() < 0.7) cobble.push([5 * s, -1, z - 2]);
    }
  b.blocks('stone_brick_stairs', st, { facing: 'x' });
  b.blocks('stone_brick_slab', slab);
  b.blocks('mossy_cobblestone', cobble);
  b.phase('Plants and trees');
  b.step('Flowers and reeds', 'Scatter yellow flowers, grass and ferns along both banks, thickest at the water.', 'Dandelions mostly, with a few ferns at the water’s edge.', 'Bone meal on the grass gives most of it in one go.');
  const flowers: P3[] = [];
  const grass: P3[] = [];
  const ferns: P3[] = [];
  const pads: P3[] = [];
  for (const s of [-1, 1])
    for (let z = 38; z <= 104; z++)
      for (let x = 5; x <= 13; x++) {
        if (x === 11 || x === 12) continue;
        const y = x === 5 ? 0 : 1;
        if (x === 5 && st.some((p) => p[0] === 5 * s && p[2] === z)) continue;
        if (x === 6 && slab.some((p) => p[0] === 6 * s && p[2] === z)) continue;
        const q = r();
        if (q < (x <= 7 ? 0.28 : 0.12)) flowers.push([x * s, y, z]);
        else if (q < (x <= 7 ? 0.55 : 0.3)) grass.push([x * s, y, z]);
        else if (x === 5 && q < 0.65) ferns.push([x * s, y, z]);
      }
  for (let n = 0; n < 14; n++) pads.push([pick(r, [-4, -3, 3, 4]), 0, 40 + Math.floor(r() * 62)]);
  b.blocks('dandelion', flowers);
  b.blocks('short_grass', grass);
  b.blocks('fern', ferns);
  b.blocks('lily_pad', pads);
  b.step('Tall dark oaks', 'Grow tall dark oaks along both banks, with thick trunks and broad crowns that lean over the canal.', 'Trunks are two by two, at X 7 to 8 (and -8 to -7), about nine blocks apart.', 'Plant four dark oak saplings in a square for each tree.');
  for (const s of [-1, 1])
    for (let z = 41 + (s > 0 ? 4 : 0); z <= 100; z += 9) {
      if (z >= 72 && z <= 76) continue;
      tree(b, r, s < 0 ? -8 : 7, 1, z, { log: 'dark_oak_log', leaves: pick(r, ['oak_leaves', 'dark_oak_leaves']), trunk: 7 + Math.floor(r() * 3), radius: 3.6 + r() * 0.8, thick: true, clipZ: [38, 104] });
    }
  b.step('Wooden footbridge', 'Build a spruce footbridge across the canal at Z 74, with fence rails.', 'The deck is level with the banks.');
  b.fill('spruce_planks', [-5, 0, 73], [5, 0, 75]);
  b.fill('spruce_fence', [-5, 1, 73], [5, 1, 73]);
  b.fill('spruce_fence', [-5, 1, 75], [5, 1, 75]);
  b.phase('End plaza');
  b.step('End plaza', 'Pave the plaza at the canal’s north end, X -40 to 40, Z 106 to 109, in front of the skyline towers.', 'The plaza meets both roads.');
  b.fill('smooth_stone', [-40, 0, 106], [40, 0, 109]);
  b.fill('polished_andesite', [-40, 0, 107], [40, 0, 108]);
  lamps(b, [[-10, 107], [10, 107], [-24, 107], [24, 107]]);
  return b;
}

// 2. South district: brick and blackstone towers.
const PLOTS_SOUTH = [-102, -80, -58];
const PLOTS_NORTH = [40, 62, 84];
function southTowers(): Build[] {
  const specs: Omit<TowerSpec, 'x' | 'z' | 'front'>[] = [
    { name: 'Red brick tower', tagline: 'A tall red-brick apartment tower with a stepped top, windows lit here and there.', w: 19, d: 19, tiers: [14, 4], pier: 'bricks', band: 'bricks', glass: 'gray_stained_glass', lit: 'orange_stained_glass', litRate: 0.18, base: 'polished_andesite', crown: 'mud_bricks', seed: 101 },
    { name: 'Blackstone garden tower', tagline: 'A dark blackstone tower full of warm lit windows, with greenery on its terraces and roof.', w: 19, d: 19, tiers: [11, 5], pier: 'polished_blackstone_bricks', band: 'deepslate_tiles', glass: 'black_stained_glass', lit: 'orange_stained_glass', litRate: 0.42, base: 'polished_deepslate', roofGarden: true, vines: 18, seed: 102 },
    { name: 'Grey glass tower', tagline: 'A slim tower of pale concrete and grey glass, the tallest on the south reach.', w: 19, d: 19, tiers: [16, 6, 3], pier: 'light_gray_concrete', band: 'smooth_stone', glass: 'light_gray_stained_glass', lit: 'white_stained_glass', litRate: 0.12, base: 'smooth_stone', seed: 103 },
    { name: 'Brick corner block', tagline: 'A broad red-brick block, lower than its neighbours, with a roof garden.', w: 19, d: 19, tiers: [9], pier: 'bricks', band: 'polished_granite', glass: 'gray_stained_glass', lit: 'orange_stained_glass', litRate: 0.22, base: 'polished_andesite', roofGarden: true, seed: 104 },
    { name: 'Blackstone tower', tagline: 'A sheer dark tower with lit windows climbing its full height.', w: 19, d: 19, tiers: [17, 3], pier: 'polished_blackstone_bricks', band: 'polished_blackstone', glass: 'black_stained_glass', lit: 'orange_stained_glass', litRate: 0.35, base: 'polished_deepslate', crown: 'deepslate_tiles', seed: 105 },
    { name: 'Brick tower with garden', tagline: 'A red-brick tower with a stepped top planted with trees.', w: 19, d: 19, tiers: [12, 4], pier: 'bricks', band: 'bricks', glass: 'gray_stained_glass', lit: 'orange_stained_glass', litRate: 0.2, base: 'polished_andesite', roofGarden: true, roofTree: true, vines: 10, seed: 106 },
  ];
  return specs.map((s, i) => {
    const east = i < 3;
    const z = PLOTS_SOUTH[i % 3];
    return tower({ ...s, x: east ? 20 : -38, z, front: east ? -1 : 1 });
  });
}

// 3. Canal houses.
interface HouseLook {
  wall: string;
  trim: string;
  roof: string;
  roofSlab: string;
}
const HOUSE_LOOKS: HouseLook[] = [
  { wall: 'deepslate_bricks', trim: 'polished_deepslate', roof: 'deepslate_tile_stairs', roofSlab: 'deepslate_tile_slab' },
  { wall: 'bricks', trim: 'mud_bricks', roof: 'deepslate_tile_stairs', roofSlab: 'deepslate_tile_slab' },
  { wall: 'stone_bricks', trim: 'polished_andesite', roof: 'deepslate_tile_stairs', roofSlab: 'deepslate_tile_slab' },
  { wall: 'polished_blackstone_bricks', trim: 'polished_blackstone', roof: 'deepslate_tile_stairs', roofSlab: 'deepslate_tile_slab' },
  { wall: 'mud_bricks', trim: 'bricks', roof: 'deepslate_tile_stairs', roofSlab: 'deepslate_tile_slab' },
];

/** One terraced house: front wall on the quay (x = 11·s), 10 deep, z0..z0+6, four floors and a gable. */
function house(b: Build, r: () => number, s: -1 | 1, z0: number, look: HouseLook, floors: number) {
  const X = (n: number) => n * s;
  const z1 = z0 + 6;
  const zc = z0 + 3;
  const top = floors * 4;
  b.walls(look.wall, [X(11), 1, z0], [X(20), top, z1]);
  b.fill(look.wall, [X(11), 0, z0], [X(20), 0, z1]);
  for (let f = 1; f < floors; f++) b.fill(look.trim, [X(11), f * 4 + 1, z0], [X(11), f * 4 + 1, z1]);
  // Ground floor: a lit shop window and the door.
  b.fill('orange_stained_glass', [X(11), 1, z0 + 1], [X(11), 3, z0 + 3]);
  b.blocks('dark_oak_door', [[X(11), 1, z0 + 5], [X(11), 2, z0 + 5]], { facing: 'x' });
  // Upper windows, mostly lit.
  const lit: P3[] = [];
  const dark: P3[] = [];
  const boxes: P3[] = [];
  const flowers: [P3, string][] = [];
  for (let f = 1; f < floors; f++) {
    const y = f * 4 + 2;
    for (const wz of [z0 + 1, z0 + 4]) {
      const cell: P3[] = [[X(11), y, wz], [X(11), y, wz + 1], [X(11), y + 1, wz], [X(11), y + 1, wz + 1]];
      (r() < 0.72 ? lit : dark).push(...cell);
      if (f <= 2 && r() < 0.7) {
        for (const dz of [0, 1]) {
          boxes.push([X(10), y - 1, wz + dz]);
          flowers.push([[X(10), y, wz + dz], pick(r, ['red_tulip', 'poppy', 'oxeye_daisy', 'oxeye_daisy', 'pink_tulip'])]);
        }
      }
    }
  }
  b.blocks('orange_stained_glass', lit);
  b.blocks('glass', dark);
  b.blocks('dark_oak_planks', boxes);
  const byFlower = new Map<string, P3[]>();
  for (const [p, id] of flowers) byFlower.set(id, [...(byFlower.get(id) ?? []), p]);
  for (const [id, pts] of byFlower) b.blocks(id, pts);
  // Gable roof, ridge running front to back.
  for (let k = 0; k <= 2; k++) {
    b.fill(look.roof, [X(11), top + 1 + k, z0 + k], [X(20), top + 1 + k, z0 + k]);
    b.fill(look.roof, [X(11), top + 1 + k, z1 - k], [X(20), top + 1 + k, z1 - k]);
  }
  b.fill(look.roofSlab, [X(11), top + 4, zc], [X(20), top + 4, zc]);
  // Gable ends.
  for (const gx of [11, 20]) {
    b.fill(look.wall, [X(gx), top + 1, z0 + 1], [X(gx), top + 1, z1 - 1]);
    b.fill(look.wall, [X(gx), top + 2, z0 + 2], [X(gx), top + 2, z1 - 2]);
    b.fill(look.wall, [X(gx), top + 3, zc], [X(gx), top + 3, zc]);
  }
  b.blocks('orange_stained_glass', [[X(11), top + 2, zc]]);
  if (r() < 0.5) b.fill('bricks', [X(18), top + 1, z1 - 1], [X(18), top + 5, z1 - 1]);
  if (r() < 0.45) {
    const az = r() < 0.5 ? z0 : z1;
    b.blocks('flowering_azalea_leaves', [[X(10), 9, az], [X(10), 10, az], [X(10), 8, az], [X(9), 9, az]]);
  }
}

function terrace(s: -1 | 1, zFrom: number, name: string, seed: number): Build {
  const r = rng(seed);
  const b = new Build(
    name,
    `Four narrow canal houses side by side on the ${s < 0 ? 'west' : 'east'} quay: dark and red brick, lit windows, flower boxes and gabled roofs.`,
    'Canal houses',
    [15 * s, 0, zFrom + 13]
  );
  const looks = [0, 1, 2, 3, 4].sort(() => r() - 0.5).map((i) => HOUSE_LOOKS[i]);
  b.phase('Houses');
  for (let h = 0; h < 4; h++) {
    const z0 = zFrom + h * 7;
    const floors = 3 + (h % 2 === 0 ? 1 : 0) + (r() < 0.3 ? 1 : 0);
    b.step(
      `House ${h + 1}`,
      `Build house ${h + 1}: ${floors} floors of ${looks[h].wall.replace(/_/g, ' ')}, its front on the quay with a lit shop window and door, flower boxes under the upper windows, and a gable roof.`,
      `The house is 7 wide and 10 deep; its front wall faces the canal. Roof stairs on each side climb toward the ridge: turn them to face out.`,
      'Fill the flower boxes and hang the lanterns while the walls go up.'
    );
    house(b, r, s, z0, looks[h], floors);
  }
  return b;
}

function lanternTower(): Build {
  const b = new Build(
    'Lantern tower',
    'A slender stone lookout tower behind the east houses, with a glowing lantern room at the top, seen down the whole canal.',
    'Tower',
    [30, 0, 0]
  );
  const x1 = 27;
  const x2 = 33;
  const z1 = -3;
  const z2 = 3;
  b.phase('Shaft');
  b.step('Base', 'Build the square base, 7 by 7, in stone bricks with a door to the lane.', 'The tower stands behind the east houses, X 27 to 33, Z -3 to 3.');
  b.fill('stone_bricks', [x1, 0, z1], [x2, 0, z2]);
  b.walls('stone_bricks', [x1, 1, z1], [x2, 8, z2]);
  b.blocks('dark_oak_door', [[x1, 1, 0], [x1, 2, 0]], { facing: 'x' });
  b.step('Shaft', 'Raise the shaft one block in from the base, to height 34, with narrow windows up each side.', 'Windows every 5 blocks, in the middle of each face.');
  b.walls('stone_bricks', [x1 + 1, 9, z1 + 1], [x2 - 1, 34, z2 - 1]);
  b.walls('chiseled_stone_bricks', [x1, 9, z1], [x2, 9, z2]);
  const win: P3[] = [];
  for (let y = 12; y <= 32; y += 5) win.push([x1 + 1, y, 0], [x2 - 1, y, 0], [30, y, z1 + 1], [30, y, z2 - 1], [x1 + 1, y + 1, 0], [x2 - 1, y + 1, 0], [30, y + 1, z1 + 1], [30, y + 1, z2 - 1]);
  b.blocks('glass', win);
  b.phase('Lantern room');
  b.step('Gallery', 'Build the gallery round the top of the shaft: a ledge one block out with a stone wall rail.', 'The ledge is at height 35, X 27 to 33.');
  b.fill('stone_bricks', [x1, 35, z1], [x2, 35, z2]);
  b.walls('stone_brick_wall', [x1, 36, z1], [x2, 36, z2]);
  b.step('Lantern room and spire', 'Build the lantern room: glass round a glowing core, a dark roof and a spire.', 'Sea lanterns or glowstone give the glow; the glass goes round them.');
  b.walls('glass', [x1 + 1, 36, z1 + 1], [x2 - 1, 39, z2 - 1]);
  b.fill('shroomlight', [29, 36, -1], [31, 39, 1]);
  b.fill('deepslate_tiles', [x1 + 1, 40, z1 + 1], [x2 - 1, 40, z2 - 1]);
  b.fill('deepslate_tiles', [x1 + 2, 41, z1 + 2], [x2 - 2, 42, z2 - 2]);
  b.fill('deepslate_tile_wall', [30, 43, 0], [30, 46, 0]);
  b.blocks('lantern', [[x1, 37, z1], [x2, 37, z1], [x1, 37, z2], [x2, 37, z2]]);
  return b;
}

// 4. North district: overgrown stone towers.
function northTowers(): Build[] {
  const stone = { pier: 'stone_bricks', band: 'stone_bricks', glass: 'gray_stained_glass', lit: 'orange_stained_glass', base: 'mossy_stone_bricks', mix: [{ id: 'mossy_stone_bricks', rate: 0.22 }, { id: 'cracked_stone_bricks', rate: 0.1 }] };
  const specs: Omit<TowerSpec, 'x' | 'z' | 'front'>[] = [
    { ...stone, name: 'Overgrown stone tower', tagline: 'A grey stone-brick tower, mossy and cracked, with vines down its walls and a tree on its roof.', w: 19, d: 19, tiers: [13, 4], litRate: 0.08, roofGarden: true, roofTree: true, vines: 34, seed: 201 },
    { ...stone, name: 'Timber balcony tower', tagline: 'A stone tower with spruce balconies stacked up its canal side and wood-trimmed floors.', w: 19, d: 19, tiers: [11], band: 'spruce_planks', litRate: 0.12, balconies: { every: 2, floor: 'spruce_slab', rail: 'spruce_fence' }, roofGarden: true, vines: 16, seed: 202 },
    { ...stone, name: 'Tall ruin tower', tagline: 'The tallest of the old stone towers, its upper tier gone green.', w: 19, d: 19, tiers: [16, 5, 3], litRate: 0.06, roofGarden: true, roofTree: true, vines: 40, seed: 203 },
    { ...stone, name: 'Mossy apartment block', tagline: 'A broad stone block with moss creeping up from the bank and gardens on every terrace.', w: 19, d: 19, tiers: [8, 3], litRate: 0.1, roofGarden: true, vines: 28, seed: 204 },
    { ...stone, name: 'Stone tower with balconies', tagline: 'A grey tower with stone balconies over the water and a crown of trees.', w: 19, d: 19, tiers: [14, 4], litRate: 0.08, balconies: { every: 3, floor: 'stone_brick_slab', rail: 'stone_brick_wall' }, roofGarden: true, roofTree: true, vines: 30, seed: 205 },
    { ...stone, name: 'Old stone tower', tagline: 'A plain old stone tower, half covered in vines, a tree on top.', w: 19, d: 19, tiers: [12], litRate: 0.1, roofGarden: true, roofTree: true, vines: 36, seed: 206 },
  ];
  return specs.map((s, i) => {
    const east = i < 3;
    return tower({ ...s, x: east ? 20 : -38, z: PLOTS_NORTH[i % 3], front: east ? -1 : 1 });
  });
}

// 5. Skyline: glass towers at the north end.
function skyline(): Build[] {
  const glass = { pier: 'light_gray_concrete', band: 'smooth_stone', glass: 'light_blue_stained_glass', lit: 'white_stained_glass', base: 'smooth_stone', litRate: 0.1 };
  return [
    tower({ ...glass, name: 'Skyline tower west', tagline: 'A pale glass skyscraper at the north end, stepping in twice on its way up.', x: -38, z: 112, w: 19, d: 19, tiers: [18, 7, 4], front: 1, seed: 301 }),
    tower({ ...glass, name: 'Canal’s-end spire', tagline: 'The tallest tower in the city, standing at the head of the canal, so every view down the water ends with it.', x: -9, z: 114, w: 19, d: 19, tiers: [22, 8, 5], front: -1, glass: 'gray_stained_glass', pier: 'smooth_quartz', crown: 'quartz_block', seed: 302 }),
    tower({ ...glass, name: 'Skyline tower east', tagline: 'A dark-glass skyscraper on the east side of the canal’s end.', x: 20, z: 112, w: 19, d: 19, tiers: [16, 6], front: -1, glass: 'black_stained_glass', lit: 'orange_stained_glass', litRate: 0.15, pier: 'polished_deepslate', band: 'deepslate_tiles', seed: 303 }),
  ];
}

const PACKS: PackOut[] = [
  {
    file: 'canal-city-land.cubelight.json',
    title: 'Canal City: canal and streets',
    tagline: 'The whole canal from end to end: tree-lined banks, the quays in front of the canal houses, the wild north banks, the roads and every bridge. Build it first: every other Canal City pack stands along it.',
    builds: [landSouth(), crossStreet(-37, 'South cross street and bridge', true), landMiddle(), crossStreet(31, 'North cross street and bridge', false), landNorth()],
  },
  {
    file: 'canal-city-south-towers.cubelight.json',
    title: 'Canal City: brick and blackstone towers',
    tagline: 'Six towers along the south reach: red brick, dark blackstone with warm lit windows, and grey glass, three on each bank. Build them on the “Canal City: canal and streets” pack.',
    builds: southTowers(),
  },
  {
    file: 'canal-city-canal-houses.cubelight.json',
    title: 'Canal City: canal houses',
    tagline: 'Sixteen narrow canal houses in four terraces on the middle quays, lit windows and flower boxes over the water, and the lantern tower behind them. Build them on the “Canal City: canal and streets” pack.',
    builds: [terrace(-1, -30, 'West houses, south row', 401), terrace(-1, 3, 'West houses, north row', 402), terrace(1, -30, 'East houses, south row', 403), terrace(1, 3, 'East houses, north row', 404), lanternTower()],
  },
  {
    file: 'canal-city-overgrown.cubelight.json',
    title: 'Canal City: overgrown towers',
    tagline: 'Six old stone-brick towers on the wild north reach: moss and cracks, vines down the walls, wooden balconies and trees growing on the roofs. Build them on the “Canal City: canal and streets” pack.',
    builds: northTowers(),
  },
  {
    file: 'canal-city-skyline.cubelight.json',
    title: 'Canal City: skyline',
    tagline: 'Three glass skyscrapers at the canal’s north end, the tallest right at the head of the water. Build them on the “Canal City: canal and streets” pack.',
    builds: skyline(),
  },
];

mkdirSync(outDir, { recursive: true });
let failed = false;
for (const p of PACKS) {
  const file = {
    format: 'cubelight',
    version: 1,
    type: 'pack',
    title: p.title,
    tagline: p.tagline,
    author: 'Claude',
    builds: p.builds.map((b) => ({ at: b.at, build: b.json() })),
  };
  const text = stringifyCubelight(file as unknown as Parameters<typeof stringifyCubelight>[0]);
  const read = readCubelightText(text);
  if (!read.ok) {
    failed = true;
    console.error(`${p.file}: ${read.errors.join(' | ')}`);
    continue;
  }
  if (read.kind !== 'pack') throw new Error(`${p.file} is not a pack`);
  if (read.warnings.length) {
    failed = true;
    console.error(`${p.file}: notes: ${read.warnings.join(' | ')}`);
  }
  writeFileSync(join(outDir, p.file), text);
  console.log(`${p.file}: ${p.builds.length} builds, ${read.blocks.toLocaleString('en')} blocks, ${(text.length / 1024).toFixed(0)} KB`);
}
if (failed) process.exit(1);
