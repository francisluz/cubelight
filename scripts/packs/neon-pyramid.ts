/**
 * Neon Pyramid City: a featured collection of four packs on one shared map,
 * drawn from the owner's reference video of a cyberpunk city: a black stepped
 * pyramid ribbed with white light, standing in a square walled city of dark
 * towers with warm lit windows, neon screens and yellow helipads, a monorail
 * running down a canal into the pyramid's gate, and a skyrail ring over the
 * streets.
 *
 *   npx tsx scripts/packs/neon-pyramid.ts
 *
 * Writes public/packs/neon-pyramid/*.cubelight.json and checks each pack reads
 * with no errors and no notes, that no two builds share a block, and that
 * every block joins the ground. Everything is seeded, so a rerun gives the
 * same files.
 *
 * The map (world coordinates, shared by every pack; Y 0 is the street layer,
 * north is -Z, the pyramid's gate faces north):
 *   - the city is a square, X and Z from -92 to 92, with a low wall on its rim;
 *   - the pyramid's plaza is the middle, X and Z -35..35, the pyramid on -30..30;
 *   - tower blocks stand on six bands each way: -87..-67, -61..-41, -35..-7,
 *     7..35, 41..61, 67..87 (the middle four bands are the pyramid's plaza);
 *   - streets fill the gaps: 36..40 and 62..66 (the skyrail runs over this
 *     one), 88..91 inside the wall, and a 13-wide avenue on each axis (-6..6);
 *   - the north avenue is the canal, with the Pyramid line's monorail above it.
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
type Rand = () => number;
const pick = <T>(r: Rand, xs: T[]) => xs[Math.floor(r() * xs.length)];
const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
function weighted<T>(r: Rand, xs: [T, number][]): T {
  let n = r() * xs.reduce((a, [, w]) => a + w, 0);
  for (const [x, w] of xs) if ((n -= w) < 0) return x;
  return xs[xs.length - 1][0];
}

// --- A build, written in world coordinates -----------------------------------------
const K = (x: number, y: number, z: number) => ((x + 512) * 1024 + (z + 512)) * 1024 + (y + 64);

class Build {
  palette = new Map<string, string>();
  phases: { id: number; title: string }[] = [];
  steps: Step[] = [];
  /** Every block this build places, by world position. */
  vox = new Map<number, string>();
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
  private put(id: string, x: number, y: number, z: number) {
    if (id === 'air') this.vox.delete(K(x, y, z));
    else this.vox.set(K(x, y, z), id);
  }
  private push(p: Placement, o: Opts) {
    if (!this.cur) throw new Error(`${this.title}: place before step`);
    if (o.walls) p.walls = true;
    if (o.facing) p.facing = o.facing;
    if (o.note) p.note = o.note;
    this.cur.place.push(p);
  }
  has(x: number, y: number, z: number) {
    return this.vox.has(K(x, y, z));
  }
  fill(id: string, a: P3, b: P3, o: Opts = {}) {
    const lo: P3 = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])];
    const hi: P3 = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
    this.push({ fill: this.key(id), from: this.rel(lo), to: this.rel(hi) }, o);
    for (let x = lo[0]; x <= hi[0]; x++)
      for (let z = lo[2]; z <= hi[2]; z++) {
        if (o.walls && x !== lo[0] && x !== hi[0] && z !== lo[2] && z !== hi[2]) continue;
        for (let y = lo[1]; y <= hi[1]; y++) this.put(id, x, y, z);
      }
  }
  walls(id: string, a: P3, b: P3, o: Opts = {}) {
    this.fill(id, a, b, { ...o, walls: true });
  }
  blocks(id: string, pts: P3[], o: Opts = {}) {
    if (!pts.length) return;
    const seen = new Set<string>();
    const uniq = pts.filter((p) => !seen.has(p.join()) && !!seen.add(p.join()));
    this.push({ block: this.key(id), at: uniq.length === 1 ? this.rel(uniq[0]) : uniq.map(this.rel) }, o);
    for (const [x, y, z] of uniq) this.put(id, x, y, z);
  }
  /** Several kinds of block at once: one placement for each kind, in a steady order. */
  groups(m: Map<string, P3[]>, o: Opts = {}) {
    for (const id of [...m.keys()].sort()) this.blocks(id, m.get(id)!, o);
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
const add = (m: Map<string, P3[]>, id: string, ...pts: P3[]) => {
  const list = m.get(id) ?? [];
  list.push(...pts);
  m.set(id, list);
};
const words = (id: string) => id.replace(/_/g, ' ');

// --- The map -------------------------------------------------------------------------
const RIM = 92;
/** Where tower blocks stand, the same six bands along X and along Z. */
const BANDS: [number, number][] = [[-87, -67], [-61, -41], [-35, -7], [7, 35], [41, 61], [67, 87]];
/** The streets between them (the avenue -6..6 is handled on its own). */
const STREETS: [number, number][] = [[-91, -88], [-66, -62], [-40, -36], [36, 40], [62, 66], [88, 91]];
const AVENUE: [number, number] = [-6, 6];
const COLS = 'ABCDEF';
const STREET = 'cobblestone';
const RIM_WALL = 'polished_deepslate';
const NEON = ['magenta_concrete', 'pink_concrete', 'cyan_concrete', 'lime_concrete', 'yellow_concrete', 'purple_concrete', 'light_blue_concrete', 'orange_concrete'];

type Rect = [number, number, number, number]; // x1, z1, x2, z2

/** Cobbled street over each rectangle. */
function pave(b: Build, rects: Rect[], name: string, about: string, tip?: string) {
  b.step(name, about, tip, 'Lay the long straight runs while the other builder fills the corners.');
  for (const [x1, z1, x2, z2] of rects) b.fill(STREET, [x1, 0, z1], [x2, 0, z2]);
}
/** Loose andesite, gravel and stone worked into the cobbles. */
function speckle(b: Build, r: Rand, rects: Rect[]) {
  const m = new Map<string, P3[]>();
  for (const [x1, z1, x2, z2] of rects)
    for (let x = x1; x <= x2; x++)
      for (let z = z1; z <= z2; z++) {
        const n = r();
        if (n < 0.17) add(m, 'andesite', [x, 0, z]);
        else if (n < 0.28) add(m, 'gravel', [x, 0, z]);
        else if (n < 0.36) add(m, 'stone', [x, 0, z]);
      }
  b.step(
    'Worn patches',
    'Swap about a third of the cobblestones for andesite, gravel and stone, scattered so the street looks worn and speckled.',
    'No pattern to follow: any mix works, as long as no patch is bigger than a few blocks.',
    'Carry the gravel and drop it wherever the street looks too even.'
  );
  b.groups(m);
}

/** A lamp: a blackstone wall post with a sea lantern on top. */
function lamps(b: Build, pts: [number, number][]) {
  for (const [x, z] of pts) b.fill('polished_blackstone_wall', [x, 1, z], [x, 3, z]);
  b.blocks('sea_lantern', pts.map(([x, z]) => [x, 4, z] as P3));
}

/** A checkered billboard on two posts; it runs along X or along Z. */
function billboard(b: Build, x: number, z: number, along: 'x' | 'z', colour: string) {
  const at = (i: number, y: number): P3 => (along === 'x' ? [x + i, y, z] : [x, y, z + i]);
  b.fill('polished_blackstone_wall', at(0, 1), at(0, 2));
  b.fill('polished_blackstone_wall', at(3, 1), at(3, 2));
  b.fill('black_concrete', at(0, 3), at(3, 5));
  const pts: P3[] = [];
  for (let i = 0; i < 4; i++) for (let y = 3; y <= 5; y++) if ((i + y) % 2 === 0) pts.push(at(i, y));
  b.blocks(colour, pts);
}

/** Small cars parked along the streets: a 3 × 2 body with a dark glass cab. */
function cars(b: Build, r: Rand, lanes: { x1: number; z1: number; x2: number; z2: number; along: 'x' | 'z' }[], count: number) {
  const bodies = new Map<string, P3[]>();
  const glass: P3[] = [];
  let made = 0;
  for (let tries = 0; tries < count * 40 && made < count; tries++) {
    const l = pick(r, lanes);
    const x = l.along === 'z' ? l.x1 : int(r, l.x1, l.x2 - 2);
    const z = l.along === 'z' ? int(r, l.z1, l.z2 - 2) : l.z1;
    const cells: P3[] = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) cells.push(l.along === 'z' ? [x + j, 1, z + i] : [x + i, 1, z + j]);
    // On this build's street, clear of the skyrail's pillars, and a block away from anything else.
    const ok = cells.every(([cx, , cz]) => {
      if (!b.has(cx, 0, cz) || Math.abs(cx) === 64 || Math.abs(cz) === 64) return false;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (b.has(cx + dx, 1, cz + dz)) return false;
      return true;
    });
    if (!ok) continue;
    const colour = pick(r, ['yellow_concrete', 'magenta_concrete', 'cyan_concrete', 'lime_concrete', 'orange_concrete', 'white_concrete', 'red_concrete']);
    add(bodies, colour, ...cells);
    for (const c of cells) b.vox.set(K(c[0], 1, c[2]), colour); // reserve the spot before the next car
    glass.push(l.along === 'z' ? [x, 2, z + 1] : [x + 1, 2, z], l.along === 'z' ? [x + 1, 2, z + 1] : [x + 1, 2, z + 1]);
    made++;
  }
  b.groups(bodies);
  b.blocks('black_stained_glass', glass);
}

// --- Pack 1: streets and canal ---------------------------------------------------------
/** One half of the city's streets: everything east (side 1) or west (side -1) of the middle avenue. */
function streetsHalf(side: -1 | 1): Build {
  const r = rng(side < 0 ? 11 : 12);
  const name = side < 0 ? 'West' : 'East';
  const b = new Build(
    `${name} streets`,
    `The ${name.toLowerCase()} half of the city floor: the rim wall, three long streets, the cross streets between the tower blocks and the ${name.toLowerCase()} avenue with its lamps, billboards and parked cars.`,
    'Cyberpunk city',
    [side * 49, 0, 0]
  );
  const sx = (a: number, c: number): [number, number] => (side > 0 ? [a, c] : [-c, -a]);
  const bands = BANDS.filter(([a]) => (side > 0 ? a > 0 : a < 0));
  const longs = STREETS.filter(([a]) => (side > 0 ? a > 0 : a < 0));

  b.phase('City floor');
  b.step(
    'Rim wall',
    `Build the city's rim: a ${words(RIM_WALL)} wall two blocks high along the ${name.toLowerCase()} edge and the ${name.toLowerCase()} half of the north and south edges.`,
    `The wall stands on X ${side * RIM} and on Z -${RIM} and ${RIM}; it stops 7 blocks short of the middle, where the avenues come in.`,
    'Walk the line first and mark each corner with one block.'
  );
  const [ex1, ex2] = sx(7, RIM);
  b.fill(RIM_WALL, [side * RIM, 0, -RIM], [side * RIM, 1, RIM]);
  b.fill(RIM_WALL, [ex1, 0, -RIM], [ex2, 1, -RIM]);
  b.fill(RIM_WALL, [ex1, 0, RIM], [ex2, 1, RIM]);

  const rects: Rect[] = [];
  for (const [a, c] of longs) rects.push([a, -91, c, 91]);
  pave(
    b,
    rects,
    'Long streets',
    'Lay the three long streets that run north to south, each from one rim wall to the other: two 5 wide between the tower blocks and one 4 wide just inside the wall.',
    `They run along Z at X ${longs.map(([a, c]) => `${a} to ${c}`).join(', ')}.`
  );
  const cross: Rect[] = [];
  for (const [z1, z2] of [...STREETS, AVENUE])
    for (const [a, c] of bands) {
      if (z1 === AVENUE[0] && Math.abs(a) < 36) continue; // the pyramid's plaza
      cross.push([a, z1, c, z2]);
    }
  pave(
    b,
    cross,
    'Cross streets',
    'Lay the cross streets between the long ones, and the 13-wide avenue through the middle. The squares left bare are the tower blocks; the big bare square in the middle is the pyramid’s plaza.',
    'Every bare square is 21 blocks deep; the ones beside the middle avenue are 29 wide.'
  );
  speckle(b, r, [...rects, ...cross]);

  b.phase('Street life');
  b.step(
    'Avenue lamps and billboards',
    `Run a smooth stone strip down the middle of the ${name.toLowerCase()} avenue, stand six lamps on it and put up two checkered billboards.`,
    'A lamp is three blackstone wall posts with a sea lantern on top. A billboard is 4 wide and 3 high on two posts.',
    'Build the lamps while the other builder checkers the billboards.'
  );
  const [m1, m2] = sx(41, 87);
  b.fill('smooth_stone', [m1, 0, 0], [m2, 0, 0], { note: 'Avenue median' });
  lamps(b, [43, 51, 59, 69, 77, 85].map((x) => [side * x, 0] as [number, number]));
  billboard(b, side > 0 ? 46 : -49, 0, 'x', 'lime_concrete');
  billboard(b, side > 0 ? 72 : -75, 0, 'x', 'magenta_concrete');

  b.step(
    'Parked cars',
    'Park small cars along the streets: each one is a 3 by 2 block of coloured concrete with two dark glass blocks on top for the cab.',
    'Keep them to the sides of the street, clear of the middle line under the skyrail.',
    'Pick the colours: no two cars next to each other should match.'
  );
  const lanes: Parameters<typeof cars>[2] = [];
  for (const [a, c] of longs) {
    lanes.push({ x1: a, z1: -86, x2: a + 1, z2: 86, along: 'z' });
    lanes.push({ x1: c - 1, z1: -86, x2: c, z2: 86, along: 'z' });
  }
  for (const [z1, z2] of STREETS)
    for (const [a, c] of bands) {
      lanes.push({ x1: a, z1, x2: c, z2: z1 + 1, along: 'x' });
      lanes.push({ x1: a, z1: z2 - 1, x2: c, z2, along: 'x' });
    }
  for (const z of [-5, 4]) lanes.push({ x1: m1, z1: z, x2: m2, z2: z + 1, along: 'x' });
  cars(b, r, lanes, 26);
  return b;
}

/** A monorail car: white, 3 wide and 7 long, with a teal roof line and blue windows. */
function trainCar(b: Build, x: number, y: number, z: number, along: 'x' | 'z') {
  const at = (i: number, j: number, h: number): P3 => (along === 'z' ? [x + j, y + h, z + i] : [x + i, y + h, z + j]);
  b.fill('white_concrete', at(0, -1, 0), at(6, 1, 2));
  b.fill('cyan_concrete', at(0, 0, 2), at(6, 0, 2));
  b.fill('light_blue_stained_glass', at(1, -1, 1), at(5, -1, 1));
  b.fill('light_blue_stained_glass', at(1, 1, 1), at(5, 1, 1));
  b.blocks('sea_lantern', [at(0, -1, 0), at(0, 1, 0), at(6, -1, 0), at(6, 1, 0)]);
}

function canalAvenue(): Build {
  const b = new Build(
    'Canal and Pyramid line',
    'The north avenue: a canal from the rim wall to the pyramid’s plaza, footbridges across it, and the white monorail viaduct down its middle with a two-car train heading for the pyramid’s gate.',
    'Cyberpunk city',
    [0, 0, -64]
  );
  const Z1 = -91;
  const Z2 = -36;
  b.phase('Canal');
  b.step(
    'Quays and rim',
    'Close the rim wall across the north end of the avenue, then lay a 2-wide smooth stone quay down each side of the canal.',
    'The quays run along X -6 to -5 and X 5 to 6, all the way from the wall to the plaza.',
    'Take one quay each and meet at the plaza end.'
  );
  b.fill(RIM_WALL, [-6, 0, -RIM], [6, 1, -RIM]);
  for (const s of [-1, 1]) b.fill('smooth_stone', [5 * s, 0, Z1], [6 * s, 0, Z2]);
  b.step(
    'Canal water',
    'Dig the canal one block down between the quays, 9 wide, and fill it with water.',
    'The water sits one block below street level, X -4 to 4.',
    'Follow behind with the water buckets.'
  );
  b.fill('water', [-4, -1, Z1], [4, -1, Z2], { note: 'Canal: one block deep' });
  b.step(
    'Street bridges',
    'Carry the three cross streets over the canal as flat cobblestone bridges, level with the street.',
    'They cross at the rim street, under the skyrail and at the plaza’s edge.',
    'Lay the bridge by the plaza.'
  );
  for (const [z1, z2] of STREETS.filter(([a]) => a < 0)) b.fill(STREET, [-4, 0, z1], [4, 0, z2]);
  b.step(
    'Footbridges and railings',
    'Add two white footbridges between the street bridges, each 3 wide with iron-bar railings, and run iron-bar railings along the canal edge of both quays.',
    'Leave the railings open where a bridge meets the quay.',
    'Run the quay railings.'
  );
  for (const z of [-77, -51]) {
    b.fill('smooth_quartz', [-4, 0, z - 1], [4, 0, z + 1], { note: 'Footbridge' });
    b.fill('iron_bars', [-4, 1, z - 1], [4, 1, z - 1]);
    b.fill('iron_bars', [-4, 1, z + 1], [4, 1, z + 1]);
  }
  const rail: P3[] = [];
  for (let z = Z1; z <= Z2; z++) {
    const open = STREETS.some(([a, c]) => z >= a && z <= c) || [-77, -51].some((f) => Math.abs(z - f) <= 1);
    if (!open) rail.push([-5, 1, z], [5, 1, z]);
  }
  b.blocks('iron_bars', rail);

  b.phase('Pyramid line');
  const piers = [-88, -80, -72, -64, -56, -48, -40];
  b.step(
    'Viaduct piers',
    'Stand seven deepslate piers down the middle of the canal, 8 blocks apart, each rising 7 blocks above the street.',
    'Each pier starts on the canal bed, so it is 9 blocks tall in all.',
    'Count 8 blocks between piers.'
  );
  for (const z of piers) b.fill('polished_deepslate', [0, -1, z], [0, 7, z]);
  b.step(
    'Viaduct deck',
    'Lay the white deck on the piers: smooth quartz, 5 wide, from the rim wall to the plaza, with a quartz slab kerb along each edge.',
    'The deck is 8 blocks above the street. It carries on into the pyramid’s gate in the pyramid pack.',
    'Lay the kerbs behind the deck builder.'
  );
  b.fill('smooth_quartz', [-2, 8, Z1], [2, 8, Z2]);
  for (const s of [-2, 2]) b.fill('smooth_quartz_slab', [s, 9, Z1], [s, 9, Z2]);
  b.step(
    'Rim station',
    'Build the end station over the rim street: widen the deck to 9, stand four quartz pillars on it and roof it with light grey concrete and a line of sea lanterns.',
    'Four deepslate legs under the platform’s corners carry the extra width.',
    'Build the four legs up from the canal.'
  );
  for (const s of [-4, 4]) for (const z of [-90, -85]) b.fill('polished_deepslate', [s, -1, z], [s, 7, z]);
  b.fill('smooth_quartz', [-4, 8, -91], [4, 8, -84]);
  for (const s of [-4, 4]) for (const z of [-91, -84]) b.fill('quartz_pillar', [s, 9, z], [s, 11, z]);
  b.fill('light_gray_concrete', [-4, 12, -91], [4, 12, -84]);
  b.fill('sea_lantern', [0, 12, -91], [0, 12, -84]);
  b.step(
    'Monorail train',
    'Park a two-car train on the viaduct, heading for the pyramid: white cars with a teal line along the roof, blue glass windows and lights on each end.',
    'Each car is 3 wide, 7 long and 3 high, with one block between the cars.',
    'Fit the windows.'
  );
  trainCar(b, 0, 9, -62, 'z');
  trainCar(b, 0, 9, -54, 'z');
  return b;
}

function southAvenue(): Build {
  const r = rng(13);
  const b = new Build(
    'South avenue',
    'The avenue behind the pyramid: a 13-wide cobbled street from the plaza to the south rim wall, with a lamp-lit median, billboards and parked cars.',
    'Cyberpunk city',
    [0, 0, 64]
  );
  b.phase('City floor');
  const rects: Rect[] = [[-6, 36, 6, 91]];
  b.step('Rim wall', 'Close the rim wall across the south end of the avenue.', 'It joins the west and east walls at X -7 and 7.');
  b.fill(RIM_WALL, [-6, 0, RIM], [6, 1, RIM]);
  pave(b, rects, 'Avenue', 'Lay the avenue, 13 wide, from the plaza’s south edge to the rim wall.', 'It runs along Z from 36 to 91.');
  speckle(b, r, rects);
  b.phase('Street life');
  b.step(
    'Median, lamps and billboards',
    'Run a smooth stone strip down the middle, stand six lamps on it and put up two checkered billboards.',
    'A lamp is three blackstone wall posts with a sea lantern on top.',
    'Checker the billboards.'
  );
  b.fill('smooth_stone', [0, 0, 41], [0, 0, 87], { note: 'Avenue median' });
  lamps(b, [43, 51, 59, 69, 77, 85].map((z) => [0, z] as [number, number]));
  billboard(b, 0, 46, 'z', 'yellow_concrete');
  billboard(b, 0, 72, 'z', 'cyan_concrete');
  b.step('Parked cars', 'Park a few small cars down each side: a 3 by 2 block of coloured concrete with two dark glass blocks on top.', 'Keep them clear of the skyrail’s middle line.');
  cars(
    b,
    r,
    [
      { x1: -5, z1: 38, x2: -4, z2: 88, along: 'z' },
      { x1: 4, z1: 38, x2: 5, z2: 88, along: 'z' },
    ],
    8
  );
  return b;
}

// --- Pack 2: the pyramid and the skyrail -------------------------------------------------
const TIERS = 15;
/** Each tier is 4 blocks high and steps in 2 blocks on every side. */
const TIER_H = 4;
const tierHalf = (k: number) => 30 - 2 * k;

function pyramid(): Build {
  const r = rng(21);
  const b = new Build(
    'The Neon Pyramid',
    'A black stepped pyramid 61 blocks square and 77 tall: fifteen tiers ribbed with white light up every face and corner, a lit gate where the monorail runs in, and a spire on top.',
    'Cyberpunk landmark',
    [0, 0, 0]
  );
  const BODY = 'black_concrete';
  const LIGHT = 'sea_lantern';

  b.phase('Plaza');
  const plaza: Rect[] = [[-35, -35, 35, 35]];
  pave(b, plaza, 'Plaza', 'Lay the pyramid’s plaza: a 71 by 71 square of cobblestone in the middle of the city.', 'It fills the bare square the streets leave, X and Z -35 to 35.');
  b.step(
    'Hall floor and foot lights',
    'Floor the pyramid’s footprint, 61 by 61, in grey concrete, and ring it with a dotted line of pink froglights set into the plaza.',
    'The floor runs X and Z -30 to 30. The lights sit one block outside it, every second block.',
    'Set the froglights: one, skip one, all the way round.'
  );
  b.fill('gray_concrete', [-30, 0, -30], [30, 0, 30]);
  const foot: P3[] = [];
  for (let t = -31; t <= 31; t += 2) foot.push([t, 0, -31], [t, 0, 31], [-31, 0, t], [31, 0, t]);
  b.blocks('pearlescent_froglight', foot);
  // Speckle only the plaza ring, not the hall floor.
  const m = new Map<string, P3[]>();
  for (let x = -35; x <= 35; x++)
    for (let z = -35; z <= 35; z++) {
      if (Math.max(Math.abs(x), Math.abs(z)) < 32) continue;
      const n = r();
      if (n < 0.17) add(m, 'andesite', [x, 0, z]);
      else if (n < 0.28) add(m, 'gravel', [x, 0, z]);
      else if (n < 0.36) add(m, 'stone', [x, 0, z]);
    }
  b.step('Worn patches', 'Swap about a third of the plaza’s cobblestones for andesite, gravel and stone, scattered like the streets.', 'Leave the froglights and the hall floor alone.');
  b.groups(m);

  const tier = (k: number) => {
    const h = tierHalf(k);
    const y = 1 + TIER_H * k;
    const yt = y + TIER_H - 1;
    b.step(
      `Tier ${k + 1}`,
      `Raise tier ${k + 1}: a ring of black concrete walls ${2 * h + 1} blocks square and ${TIER_H} high, then a ledge 2 blocks deep inside its top for the next tier to stand on. Set sea lanterns into the ribs and corners${k % 2 ? ' and a dotted line of them between the ribs' : ', and a few glowing windows, two blocks tall, between the ribs'}.`,
      `The walls stand on X and Z ${-h} and ${h}, from height ${y} to ${yt}. Each rib is one block wide and climbs the wall, then crosses the ledge.`,
      'Follow the wall builder and swap in the lights.'
    );
    b.walls(BODY, [-h, y, -h], [h, yt, h]);
    // The ledge: the top row, three blocks deep counting the wall.
    b.fill(BODY, [-h, yt, -h], [h, yt, -h + 2]);
    b.fill(BODY, [-h, yt, h - 2], [h, yt, h]);
    b.fill(BODY, [-h, yt, -h], [-h + 2, yt, h]);
    b.fill(BODY, [h - 2, yt, -h], [h, yt, h]);
    const a = Math.max(1, Math.round(h * 0.3));
    const c = Math.round(h * 0.56);
    const ribs = h >= 8 ? [a, c] : h >= 4 ? [a] : [];
    const lights: P3[] = [];
    const face = (t: number, d: number, yy: number): P3[] => [
      [t, yy, -h + d],
      [t, yy, h - d],
      [-h + d, yy, t],
      [h - d, yy, t],
    ];
    for (const rib of ribs)
      for (const t of [-rib, rib]) {
        for (let yy = y; yy <= yt; yy++) lights.push(...face(t, 0, yy));
        lights.push(...face(t, 1, yt), ...face(t, 2, yt));
      }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        for (let yy = y; yy <= yt; yy++) lights.push([sx * h, yy, sz * h]);
        lights.push([sx * (h - 1), yt, sz * (h - 1)], [sx * (h - 2), yt, sz * (h - 2)]);
      }
    const windows: P3[] = [];
    for (let t = -(h - 2); t <= h - 2; t++) {
      if (ribs.some((rib) => Math.abs(Math.abs(t) - rib) <= 1)) continue;
      if (k % 2) {
        if (t % 2 === 0) lights.push(...face(t, 0, y + 2));
      } else if (t % 3 === 0) {
        for (const p of face(t, 0, y + 1)) if (r() < 0.7) windows.push(p, [p[0], p[1] + 1, p[2]]);
      }
    }
    b.blocks(LIGHT, lights, { note: k === 0 ? 'Light ribs' : undefined });
    b.blocks('shroomlight', windows);
  };

  b.phase('Lower tiers');
  for (let k = 0; k < 3; k++) tier(k);

  b.phase('Gate');
  b.step(
    'Gatehouse',
    'Build the gatehouse on the north face: a black tunnel 13 wide and 13 high that runs from 3 blocks outside the pyramid back to tier 4, with its roof meeting tier 4’s wall.',
    'Side walls on X -6 and 6, front wall on Z -33, roof at height 13. Then clear everything inside the tunnel, so the lower tiers open into one tall hall.',
    'Clear the tier walls inside the tunnel.'
  );
  b.fill(BODY, [-6, 1, -33], [-6, 12, -25]);
  b.fill(BODY, [6, 1, -33], [6, 12, -25]);
  b.fill(BODY, [-6, 1, -33], [6, 12, -33]);
  b.fill(BODY, [-6, 13, -33], [6, 13, -25]);
  b.fill('air', [-5, 1, -32], [5, 12, -25]);
  b.step(
    'Gate lights',
    'Cut the two openings in the front wall and frame them in light: a warm doorway at street level, 5 wide and 5 high, and the monorail’s portal above it, framed in sea lanterns.',
    'The doorway’s frame is shroomlight; a column of ochre froglights runs up each front corner.',
    'Stack the two corner columns.'
  );
  b.fill('shroomlight', [-3, 1, -33], [3, 6, -33], { note: 'Street doorway' });
  b.fill('air', [-2, 1, -33], [2, 5, -33]);
  b.fill(LIGHT, [-3, 9, -33], [3, 13, -33], { note: 'Monorail portal' });
  b.fill('air', [-2, 9, -33], [2, 12, -33]);
  for (const s of [-6, 6]) b.fill('ochre_froglight', [s, 1, -33], [s, 12, -33]);
  b.step(
    'Monorail platform',
    'Bring the monorail’s deck in through the portal, 5 wide and 8 blocks above the floor, to a platform inside the hall on four blackstone pillars.',
    'The deck starts at the plaza’s north edge, where the canal’s viaduct ends, and the platform is 9 wide.',
    'Build the four pillars.'
  );
  b.fill('smooth_quartz', [-2, 8, -35], [2, 8, -24]);
  for (const s of [-2, 2]) b.fill('smooth_quartz_slab', [s, 9, -35], [s, 9, -34]);
  for (const s of [-4, 4]) for (const z of [-23, -15]) b.fill('polished_blackstone', [s, 1, z], [s, 7, z]);
  b.fill('smooth_quartz', [-4, 8, -23], [4, 8, -15]);
  b.blocks(LIGHT, [[-4, 8, -23], [4, 8, -23], [-4, 8, -15], [4, 8, -15]]);

  b.phase('Middle tiers');
  for (let k = 3; k < 9; k++) tier(k);
  b.phase('Upper tiers');
  for (let k = 9; k < TIERS; k++) tier(k);

  b.phase('Spire');
  const ys = 1 + TIER_H * TIERS;
  b.step(
    'Spire',
    'Finish with the spire: a black 3 by 3 shaft 8 blocks tall with a sea lantern column on each corner, then a single column of sea lanterns 6 tall, and three end rods on the very top.',
    `The shaft stands in the middle of the top tier, at height ${ys}.`,
    'Hand up the end rods.'
  );
  b.fill(BODY, [-1, ys, -1], [1, ys + 7, 1]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.fill(LIGHT, [sx, ys, sz], [sx, ys + 7, sz]);
  b.fill(LIGHT, [0, ys + 8, 0], [0, ys + 13, 0]);
  b.fill('end_rod', [0, ys + 14, 0], [0, ys + 16, 0]);
  return b;
}

/** One side of the skyrail ring. North and south sides take the corners. */
function skyrail(sideName: 'north' | 'south' | 'west' | 'east'): Build {
  const along: 'x' | 'z' = sideName === 'north' || sideName === 'south' ? 'x' : 'z';
  const line = sideName === 'north' || sideName === 'west' ? -64 : 64;
  const lo = along === 'x' ? -65 : -62;
  const hi = -lo;
  const at = (t: number, w: number, y: number): P3 => (along === 'x' ? [t, y, line + w] : [line + w, y, t]);
  const b = new Build(
    `Skyrail, ${sideName} side`,
    `The ${sideName} side of the skyrail ring: a light grey deck 15 blocks above the street on deepslate piers${sideName === 'north' ? ', crossing in front of the pyramid over the canal, with a train on it' : sideName === 'west' ? ', with a train on it' : ''}.`,
    'Cyberpunk city',
    along === 'x' ? [0, 0, line] : [line, 0, 0]
  );
  b.phase('Skyrail');
  const piers: number[] = [];
  for (let t = -64; t <= 64; t += 8) if (Math.abs(t) > 6 && t >= lo && t <= hi) piers.push(t);
  b.step(
    'Piers',
    `Stand ${piers.length} deepslate piers down the middle of the street, 8 blocks apart and 14 tall, leaving the avenue in the middle clear.`,
    `They stand on the street’s middle line, ${along === 'x' ? 'Z' : 'X'} ${line}.`,
    'Count 8 blocks between piers.'
  );
  for (const t of piers) b.fill('polished_deepslate', at(t, 0, 1), at(t, 0, 14));
  b.step(
    'Deck',
    `Lay the deck on the piers: light grey concrete, 3 wide, with a sea lantern under it at each pier.${along === 'z' ? ' Its ends join the north and south sides.' : ' It runs corner to corner.'}`,
    'The deck is at height 15.',
    'Set the lanterns under the deck.'
  );
  b.fill('light_gray_concrete', at(lo, -1, 15), at(hi, 1, 15));
  b.fill('smooth_stone', at(lo, 0, 15), at(hi, 0, 15));
  const lanterns: P3[] = [];
  for (const t of piers) lanterns.push(at(t, -1, 14), at(t, 1, 14));
  b.blocks('sea_lantern', lanterns);
  if (sideName === 'north' || sideName === 'west') {
    b.step('Train', 'Park a two-car train on the deck: white cars with a teal roof line, blue glass windows and lights on each end.', 'Each car is 3 wide, 7 long and 3 high, with one block between the cars.');
    const t0 = sideName === 'north' ? 12 : -34;
    if (along === 'x') {
      trainCar(b, t0, 16, line, 'x');
      trainCar(b, t0 + 8, 16, line, 'x');
    } else {
      trainCar(b, line, 16, t0, 'z');
      trainCar(b, line, 16, t0 + 8, 'z');
    }
  }
  return b;
}

// --- Packs 3 and 4: tower blocks -----------------------------------------------------------
const WALLS: [string, number][] = [
  ['polished_blackstone_bricks', 5],
  ['deepslate_bricks', 4],
  ['deepslate_tiles', 3],
  ['black_concrete', 4],
  ['polished_deepslate', 2],
  ['blackstone', 2],
  ['polished_blackstone', 2],
  ['gray_concrete', 1],
];
const LIT: [string, number][] = [['shroomlight', 55], ['sea_lantern', 20], ['ochre_froglight', 18], ['pearlescent_froglight', 7]];
const DARK: [string, number][] = [['gray_stained_glass', 45], ['black_stained_glass', 30], ['light_blue_stained_glass', 10], ['', 15]];

interface Lot {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}
interface Section {
  inset: number;
  f0: number;
  f1: number; // floors f0 .. f1 - 1
}

/** Cut a rectangle into lots with one-block alleys between them. */
function splitLots(r: Rand, lot: Lot, max: number, out: Lot[] = []): Lot[] {
  const w = lot.x2 - lot.x1 + 1;
  const d = lot.z2 - lot.z1 + 1;
  if (w <= max && d <= max) {
    out.push(lot);
    return out;
  }
  const alongX = w > max && (d <= max || w >= d);
  const len = alongX ? w : d;
  // Both sides at least 7 wide; odd sizes keep the windows even on both corners.
  const cuts: number[] = [];
  for (let c = 7; len - 1 - c >= 7; c++) cuts.push(c);
  const odd = cuts.filter((c) => c % 2 === 1 && (len - 1 - c) % 2 === 1);
  const c = pick(r, odd.length ? odd : cuts);
  if (alongX) {
    splitLots(r, { ...lot, x2: lot.x1 + c - 1 }, max, out);
    splitLots(r, { ...lot, x1: lot.x1 + c + 1 }, max, out);
  } else {
    splitLots(r, { ...lot, z2: lot.z1 + c - 1 }, max, out);
    splitLots(r, { ...lot, z1: lot.z1 + c + 1 }, max, out);
  }
  return out;
}

interface BlockSpec {
  ix: number;
  iz: number;
  inner: boolean;
  /** One tower in this block is a landmark spire with this many floors. */
  spire?: number;
  seed: number;
}

function towerBlock(s: BlockSpec): Build {
  const r = rng(s.seed);
  const [bx1, bx2] = BANDS[s.ix];
  const [bz1, bz2] = BANDS[s.iz];
  const id = `${COLS[s.ix]}${s.iz + 1}`;
  const cx = Math.round((bx1 + bx2) / 2);
  const cz = Math.round((bz1 + bz2) / 2);
  const b = new Build(`Block ${id}`, '', 'Cyberpunk towers', [cx, 0, cz]);
  const L = (x: number, z: number) => `X ${x - cx}, Z ${z - cz}`;
  const usable: Lot = { x1: bx1 + 1, z1: bz1 + 1, x2: bx2 - 1, z2: bz2 - 1 };
  const lots = splitLots(r, usable, pick(r, [11, 13, 13, 15])).sort((a, c) => a.z1 - c.z1 || a.x1 - c.x1);

  b.phase('Plot');
  b.step(
    'Paving',
    `Pave the block, ${bx2 - bx1 + 1} by ${bz2 - bz1 + 1}, in polished andesite. It fills one of the bare squares the streets leave.`,
    `This is block ${id}: column ${COLS[s.ix]} counted from the west, row ${s.iz + 1} counted from the north. The towers stand one block in from its edge, with one-block alleys between them.`,
    'Start from opposite corners and meet in the middle.'
  );
  b.fill('polished_andesite', [bx1, 0, bz1], [bx2, 0, bz2]);

  // Decide each tower before building, so the tallest can be the spire.
  const plans = lots.map((lot) => {
    const w = lot.x2 - lot.x1 + 1;
    const d = lot.z2 - lot.z1 + 1;
    const floors = s.inner ? weighted(r, [[int(r, 4, 6), 4], [int(r, 7, 9), 4], [int(r, 10, 12), 2]]) : weighted(r, [[int(r, 2, 3), 4], [int(r, 4, 5), 4], [int(r, 6, 7), 2]]);
    return { lot, w, d, floors };
  });
  if (s.spire) {
    const big = plans.reduce((a, c) => (Math.min(c.w, c.d) > Math.min(a.w, a.d) ? c : a));
    big.floors = s.spire;
  }

  let helipads = 0;
  let screens = 0;
  let tallest = 0;
  const neon = new Map<string, P3[]>();
  const signNotes: string[] = [];

  plans.forEach((p, n) => {
    const { lot, w, d } = p;
    const F = p.floors;
    tallest = Math.max(tallest, F);
    const mat = weighted(r, WALLS);
    const litRate = 0.35 + r() * 0.5;
    const colour = pick(r, NEON);
    const name = `Tower ${n + 1}`;

    // Sections: tall towers step in once or twice on the way up.
    const sections: Section[] = [];
    const small = Math.min(w, d);
    if (F >= 13 && small >= 11) {
      const a = Math.round(F * 0.5);
      const c = Math.round(F * 0.8);
      sections.push({ inset: 0, f0: 0, f1: a }, { inset: 1, f0: a, f1: c }, { inset: 3, f0: c, f1: F });
    } else if (F >= 8 && small >= 9 && r() < 0.6) {
      const a = Math.round(F * (0.55 + r() * 0.2));
      sections.push({ inset: 0, f0: 0, f1: a }, { inset: small >= 11 && r() < 0.5 ? 2 : 1, f0: a, f1: F });
    } else sections.push({ inset: 0, f0: 0, f1: F });
    const rect = (sec: Section) => ({ ax: lot.x1 + sec.inset, az: lot.z1 + sec.inset, bx: lot.x2 - sec.inset, bz: lot.z2 - sec.inset });
    const top = sections[sections.length - 1];
    const yTop = 3 * F;

    // Which walls face a street (the block's edge), for the door, the neon band and the screens.
    const street = { n: lot.z1 === usable.z1, s: lot.z2 === usable.z2, w: lot.x1 === usable.x1, e: lot.x2 === usable.x2 };
    const sides = (Object.keys(street) as (keyof typeof street)[]).filter((k) => street[k]);
    const doorSide = sides.length ? pick(r, sides) : 'n';

    b.phase(name);
    b.step(
      `${name}: walls`,
      `Raise ${name.toLowerCase()}: hollow ${words(mat)} walls ${w} by ${d}, ${F} floors (${yTop} blocks) high${sections.length > 1 ? `, stepping in at floor ${sections[1].f0}${sections.length > 2 ? ` and again at floor ${sections[2].f0}` : ''}` : ''}. Close each level with a grey concrete roof and set an iron door in the ${{ n: 'north', s: 'south', w: 'west', e: 'east' }[doorSide]} wall.`,
      `Its corners are at ${L(lot.x1, lot.z1)} and ${L(lot.x2, lot.z2)}, counted from the block’s middle. Every floor is 3 blocks: two of window, one of wall.`,
      'Build the opposite wall, so the two of you meet at the corners.'
    );
    for (const sec of sections) {
      const q = rect(sec);
      b.walls(mat, [q.ax, 3 * sec.f0 + 1, q.az], [q.bx, 3 * sec.f1, q.bz]);
      b.fill('gray_concrete', [q.ax + 1, 3 * sec.f1, q.az + 1], [q.bx - 1, 3 * sec.f1, q.bz - 1], sec === top ? { note: 'Roof' } : {});
    }
    // The door sits on a pier position (an even step from the corner), so no window lands on it.
    const even = (lo: number, hi: number) => lo + 2 * Math.round((hi - lo) / 4);
    const door: P3[] =
      doorSide === 'n' || doorSide === 's'
        ? [[even(lot.x1, lot.x2), 1, doorSide === 'n' ? lot.z1 : lot.z2], [even(lot.x1, lot.x2), 2, doorSide === 'n' ? lot.z1 : lot.z2]]
        : [[doorSide === 'w' ? lot.x1 : lot.x2, 1, even(lot.z1, lot.z2)], [doorSide === 'w' ? lot.x1 : lot.x2, 2, even(lot.z1, lot.z2)]];
    b.blocks('iron_door', door, { ...(doorSide === 'w' || doorSide === 'e' ? { facing: 'x' as const } : {}), note: 'Door' });

    // Windows: two tall, on every second block, most of them glowing.
    const win = new Map<string, P3[]>();
    let lit = 0;
    let all = 0;
    for (const sec of sections) {
      const q = rect(sec);
      for (let f = sec.f0; f < sec.f1; f++) {
        const y = 1 + 3 * f;
        const cells: [P3, P3][] = [];
        for (let x = q.ax + 1; x < q.bx; x += 2) for (const z of [q.az, q.bz]) cells.push([[x, y, z], [x, y + 1, z]]);
        for (let z = q.az + 1; z < q.bz; z += 2) for (const x of [q.ax, q.bx]) cells.push([[x, y, z], [x, y + 1, z]]);
        for (const cell of cells) {
          all++;
          const isLit = r() < (f === 0 ? Math.max(litRate, 0.7) : litRate);
          const m = isLit ? weighted(r, LIT) : weighted(r, DARK);
          if (isLit) lit++;
          if (m) add(win, m, ...cell);
        }
      }
    }

    // The roof: battlements round the edge, then a helipad, or roof units and maybe an antenna.
    const q = rect(top);
    const tw = q.bx - q.ax + 1;
    const td = q.bz - q.az + 1;
    const crenels: P3[] = [];
    for (const sec of sections) {
      const c = rect(sec);
      const y = 3 * sec.f1 + 1;
      for (let x = c.ax; x <= c.bx; x++) for (const z of [c.az, c.bz]) if ((x - c.ax + z - c.az) % 2 === 0) crenels.push([x, y, z]);
      for (let z = c.az + 1; z < c.bz; z++) for (const x of [c.ax, c.bx]) if ((x - c.ax + z - c.az) % 2 === 0) crenels.push([x, y, z]);
    }
    const roof = new Map<string, P3[]>();
    const mx = Math.floor((q.ax + q.bx) / 2);
    const mz = Math.floor((q.az + q.bz) / 2);
    const pad = tw >= 9 && td >= 9 && r() < (s.inner ? 0.4 : 0.45);
    let extras = '';
    if (pad) {
      helipads++;
      for (let dx = -3; dx <= 3; dx++)
        for (let dz = -3; dz <= 3; dz++) {
          const dist = Math.hypot(dx, dz);
          if (dist >= 2.5 && dist < 3.5) add(roof, 'yellow_concrete', [mx + dx, yTop, mz + dz]);
        }
      for (const dz of [-1, 0, 1]) add(roof, 'yellow_concrete', [mx - 1, yTop, mz + dz], [mx + 1, yTop, mz + dz]);
      add(roof, 'yellow_concrete', [mx, yTop, mz]);
      extras = ' Mark a helipad on the roof in yellow concrete: a ring 7 across with an H in the middle.';
    } else {
      const units = int(r, 2, 5);
      const taken = new Set<string>();
      const antenna = F >= (s.inner ? 8 : 5) && r() < 0.5;
      if (antenna) {
        taken.add(`${mx},${mz}`);
        for (let y = yTop + 1; y <= yTop + 3; y++) add(roof, 'polished_blackstone_wall', [mx, y, mz]);
        add(roof, 'end_rod', [mx, yTop + 4, mz], [mx, yTop + 5, mz]);
      }
      for (let u = 0; u < units; u++) {
        const x = int(r, q.ax + 1, q.bx - 1);
        const z = int(r, q.az + 1, q.bz - 1);
        if (taken.has(`${x},${z}`)) continue;
        taken.add(`${x},${z}`);
        add(roof, r() < 0.8 ? 'smooth_quartz' : 'lime_concrete', [x, yTop + 1, z]);
      }
      extras = ` Stand a few white and green roof units on top${antenna ? ' and an antenna in the middle: three blackstone wall posts and two end rods' : ''}.`;
    }
    b.step(
      `${name}: windows and roof`,
      `Set the windows into ${name.toLowerCase()}, two blocks tall on every second block of each wall: about ${Math.round((lit / all) * 10) * 10}% glow (shroomlight, froglight or sea lantern), the rest are dark glass. Then stand battlements round the roof edge, every second block.${extras}`,
      'Windows start one block in from each corner and one block above each floor line. Which ones glow is up to you.',
      'Take the glowing windows while the other builder does the dark glass.'
    );
    b.groups(win);
    b.blocks(mat, crenels, { note: 'Battlements' });
    b.groups(roof);

    // Neon for the block's last step.
    const q0 = rect(sections[0]);
    const y0Top = 3 * sections[0].f1;
    const faceCells = (side: 'n' | 's' | 'w' | 'e', a: number, c: number, y: number): P3[] => {
      const out: P3[] = [];
      for (let t = a; t <= c; t++) out.push(side === 'n' ? [t, y, q0.az] : side === 's' ? [t, y, q0.bz] : side === 'w' ? [q0.ax, y, t] : [q0.bx, y, t]);
      return out;
    };
    const span = (side: 'n' | 's' | 'w' | 'e'): [number, number] => (side === 'n' || side === 's' ? [q0.ax, q0.bx] : [q0.az, q0.bz]);
    if (sides.length && r() < 0.6) {
      for (const side of sides) add(neon, colour, ...faceCells(side, ...span(side), 3));
      signNotes.push(`a ${words(colour).replace(' concrete', '')} band above ${name.toLowerCase()}’s ground floor`);
    }
    if (F >= 4 && r() < 0.3) {
      const glow = pick(r, ['verdant_froglight', 'pearlescent_froglight', 'ochre_froglight', colour]);
      const cxn = street.w || !street.e ? q0.ax : q0.bx;
      const czn = street.n || !street.s ? q0.az : q0.bz;
      for (let y = 4; y < y0Top; y++) add(neon, glow, [cxn, y, czn]);
      signNotes.push(`a ${words(glow).replace(' concrete', '')} strip up one corner of ${name.toLowerCase()}`);
    }
    if (sides.length && sections[0].f1 >= 4 && r() < (s.inner ? 0.45 : 0.3)) {
      const side = pick(r, sides);
      const [a, c] = span(side);
      const len = c - a + 1;
      const W = len >= 13 ? 7 : 5;
      if (len >= W + 2) {
        screens++;
        const t0 = a + Math.floor((len - W) / 2);
        const fy = int(r, 1, Math.max(1, sections[0].f1 - 3));
        const y0 = 1 + 3 * fy;
        const [frame, back] = pick(r, [['purple_concrete', 'magenta_concrete'], ['cyan_concrete', 'blue_concrete'], ['magenta_concrete', 'black_concrete'], ['lime_concrete', 'black_concrete']] as [string, string][]);
        const dots = pick(r, ['pearlescent_froglight', 'sea_lantern', 'verdant_froglight', 'ochre_froglight']);
        for (let y = y0; y <= y0 + 4; y++)
          for (const p of faceCells(side, t0, t0 + W - 1, y)) {
            const t = side === 'n' || side === 's' ? p[0] : p[2];
            const edge = y === y0 || y === y0 + 4 || t === t0 || t === t0 + W - 1;
            add(neon, edge ? frame : r() < 0.42 ? dots : back, p);
          }
        signNotes.push(`a ${W} by 5 screen on ${name.toLowerCase()}’s ${{ n: 'north', s: 'south', w: 'west', e: 'east' }[side]} wall`);
      }
    }
  });

  b.phase('Neon');
  if (neon.size) {
    b.step(
      'Neon and screens',
      `Light the block up: ${signNotes.slice(0, 6).join('; ')}${signNotes.length > 6 ? `; and ${signNotes.length - 6} more` : ''}. Neon goes over the walls and windows already there.`,
      'A screen is a coloured frame with a darker back and glowing dots scattered inside it, flat in the wall.',
      'Scatter the glowing dots in the screens.'
    );
    b.groups(neon);
  }
  const bits = [`${plans.length} dark towers`, `the tallest ${tallest} floors`];
  if (helipads) bits.push(`${helipads} ${helipads === 1 ? 'helipad' : 'helipads'}`);
  if (screens) bits.push(`${screens} neon ${screens === 1 ? 'screen' : 'screens'}`);
  b.tagline = `Block ${id}${s.inner ? ', beside the pyramid’s plaza' : ', on the city’s edge'}: ${bits.join(', ')}, with glowing windows and battlement roofs.${s.spire ? ' Its spire is one of the tallest towers in the city.' : ''}`;
  return b;
}

function towerBlocks(innerRing: boolean): Build[] {
  /** Landmark spires, by block: floors. */
  const spires: Record<string, number> = { E2: 16, B5: 15, B6: 12, E6: 13, F1: 11, A3: 10 };
  const out: Build[] = [];
  for (let iz = 0; iz < 6; iz++)
    for (let ix = 0; ix < 6; ix++) {
      const mid = (i: number) => i === 2 || i === 3;
      if (mid(ix) && mid(iz)) continue; // the pyramid's plaza
      const inner = ix >= 1 && ix <= 4 && iz >= 1 && iz <= 4;
      if (inner !== innerRing) continue;
      const id = `${COLS[ix]}${iz + 1}`;
      out.push(towerBlock({ ix, iz, inner, spire: spires[id], seed: 1000 + iz * 10 + ix }));
    }
  return out;
}

// --- Packs ---------------------------------------------------------------------------
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '../../public/packs/neon-pyramid');

interface PackOut {
  file: string;
  title: string;
  tagline: string;
  builds: Build[];
}

const PACKS: PackOut[] = [
  {
    file: 'neon-pyramid-streets.cubelight.json',
    title: 'Neon Pyramid City: streets and canal',
    tagline: 'The city floor inside its rim wall: every street and avenue, the canal on the north avenue and the white monorail viaduct that runs down it to the pyramid. Build it first: every other Neon Pyramid City pack stands on it.',
    builds: [streetsHalf(-1), streetsHalf(1), canalAvenue(), southAvenue()],
  },
  {
    file: 'neon-pyramid-pyramid.cubelight.json',
    title: 'Neon Pyramid City: pyramid and skyrail',
    tagline: 'The Neon Pyramid on its plaza in the middle of the city, 77 blocks tall and ribbed with white light, and the four sides of the skyrail ring that runs over the streets around it. Build them on the “Neon Pyramid City: streets and canal” pack.',
    builds: [pyramid(), skyrail('north'), skyrail('south'), skyrail('west'), skyrail('east')],
  },
  {
    file: 'neon-pyramid-inner-towers.cubelight.json',
    title: 'Neon Pyramid City: inner towers',
    tagline: 'The twelve tower blocks round the pyramid’s plaza: the city’s tallest dark towers, with glowing windows, neon screens, helipads and two landmark spires. Build them on the “Neon Pyramid City: streets and canal” pack.',
    builds: towerBlocks(true),
  },
  {
    file: 'neon-pyramid-outer-towers.cubelight.json',
    title: 'Neon Pyramid City: outer towers',
    tagline: 'The twenty tower blocks along the rim wall: lower towers and shops with lit windows, neon bands and helipads, and four spires on the skyline. Build them on the “Neon Pyramid City: streets and canal” pack.',
    builds: towerBlocks(false),
  },
];

// No two builds share a block, and every block joins the ground through its neighbours.
const world = new Map<number, string>();
for (const p of PACKS)
  for (const b of p.builds)
    for (const k of b.vox.keys()) {
      if (world.has(k)) {
        const y = (k % 1024) - 64;
        const z = (Math.floor(k / 1024) % 1024) - 512;
        const x = Math.floor(k / 1048576) - 512;
        throw new Error(`${b.title} and ${world.get(k)} both place a block at ${x}, ${y}, ${z}`);
      }
      world.set(k, b.title);
    }
{
  const seen = new Set<number>();
  const queue: number[] = [];
  for (const k of world.keys())
    if ((k % 1024) - 64 <= 0) {
      seen.add(k);
      queue.push(k);
    }
  const steps = [1, -1, 1024, -1024, 1048576, -1048576];
  while (queue.length) {
    const k = queue.pop()!;
    for (const d of steps) {
      const n = k + d;
      if (world.has(n) && !seen.has(n)) {
        seen.add(n);
        queue.push(n);
      }
    }
  }
  const loose = [...world.keys()].filter((k) => !seen.has(k));
  if (loose.length) {
    const k = loose[0];
    throw new Error(`${loose.length} floating blocks, the first in ${world.get(k)} at ${Math.floor(k / 1048576) - 512}, ${(k % 1024) - 64}, ${(Math.floor(k / 1024) % 1024) - 512}`);
  }
}

mkdirSync(outDir, { recursive: true });
let failed = false;
let total = 0;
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
  total += read.blocks;
  console.log(`${p.file}: ${p.builds.length} builds, ${read.blocks.toLocaleString('en')} blocks, ${(text.length / 1024).toFixed(0)} KB`);
  if (process.argv.includes('--list')) for (const b of p.builds) console.log(`  ${b.title}: ${b.vox.size.toLocaleString('en')} blocks, ${b.steps.length} steps`);
}
console.log(`${total.toLocaleString('en')} blocks in all`);
if (failed) process.exit(1);
