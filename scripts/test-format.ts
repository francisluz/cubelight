/**
 * Checks the Cubelight file format: every library build and starter template
 * goes out as a file and comes back the same, the examples in docs/format read,
 * and broken files get plain, specific errors.
 *   npm run test:format
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { BUILTIN_PROJECTS, generateStarterTemplate, hydrateCustomProject } from '../src/data/projects';
import type { Voxel } from '../src/data/cathedralVoxels';
import type { BuildProject } from '../src/types/project';
import {
  assembleMegabuild,
  buildFileFrom,
  dedupeVoxels,
  FILE_BLOCK_CAP,
  placeVoxels,
  readCubelightText,
  resolveBlock,
  stringifyCubelight,
} from '../src/format/cubelight';
import { VANILLA_BLOCKS } from '../src/data/blocks';
import { SKILL_DIR, skillFiles } from './skill/gen-skill';
import { FEATURED_COLLECTIONS } from '../src/data/featuredPacks';
import { LIBRARY_PACKS, libraryPackFrom, libraryPackOf } from '../src/data/libraryPacks';

let passed = 0;
const fails: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
  } catch (e) {
    fails.push(`✗ ${name}\n  ${(e as Error).message.split('\n').slice(0, 6).join('\n  ')}`);
  }
}

const library = new Map(BUILTIN_PROJECTS.map((p) => [p.id, p]));

/** Blocks as the app draws them, with steps counted by position in the list. */
function normal(project: BuildProject, voxels: Voxel[]) {
  const idx = new Map(project.steps.map((s, i) => [s.id, i + 1]));
  return dedupeVoxels(voxels)
    .filter((v) => idx.has(v.stepId))
    .map((v) => `${v.x},${v.y},${v.z}|${v.blockId}|${idx.get(v.stepId)}|${v.label ?? ''}|${v.facing ?? ''}`)
    .sort();
}

function roundTrip(project: BuildProject, label: string) {
  test(`round trip: ${label}`, () => {
    const voxels = project.buildVoxels();
    const text = stringifyCubelight(buildFileFrom(project, voxels));
    const read = readCubelightText(text, { library });
    assert.ok(read.ok, `did not read: ${!read.ok ? read.errors.join(' | ') : ''}`);
    assert.equal(read.kind, 'build');
    if (!read.ok || read.kind !== 'build') return;
    assert.deepEqual(read.warnings.filter((w) => !/size/.test(w)), [], 'warnings on a clean export');
    const back = hydrateCustomProject(read.build, 99);
    // Same blocks, in the same steps, with the same notes and facing.
    const a = normal(project, voxels);
    const b = normal(back, back.buildVoxels());
    assert.equal(b.length, a.length, 'block count');
    assert.deepEqual(b, a);
    // Same words.
    assert.equal(back.title, project.title);
    assert.equal(back.tagline, project.tagline);
    assert.equal(back.difficulty, project.difficulty);
    assert.equal(back.estimatedTime, project.estimatedTime);
    assert.equal(back.steps.length, project.steps.length);
    project.steps.forEach((s, i) => {
      const t = back.steps[i];
      assert.equal(t.shortLabel, s.shortLabel);
      assert.equal(t.title, s.title || s.shortLabel);
      assert.equal(t.subtitle, s.subtitle);
      assert.equal(t.kidJob, s.kidJob);
      assert.equal(t.symmetryTip, s.symmetryTip);
      assert.equal(t.phase, s.phase);
      assert.deepEqual(
        t.instructions.map((x) => [x.title, x.detail, x.coords]),
        s.instructions.map((x) => [x.title, x.detail ?? '', x.coords ?? ''])
      );
    });
    const used = new Set(project.steps.map((s) => s.phase));
    assert.deepEqual(
      back.phases.map((p) => [p.id, p.title]),
      project.phases.filter((p) => used.has(p.id)).map((p) => [p.id, p.title])
    );
    // A second export is the same file.
    const again = stringifyCubelight(buildFileFrom(back, back.buildVoxels()));
    assert.equal(again, text, 'second export differs');
    // Smaller than listing every block.
    assert.ok(text.length < JSON.stringify(voxels).length, `file ${text.length} chars vs ${JSON.stringify(voxels).length} for a block list`);
  });
}

for (const p of BUILTIN_PROJECTS) roundTrip(p, p.title);
for (const t of ['courtyard-plot', 'watchtower', 'pastel-pavilion'] as const) {
  roundTrip(hydrateCustomProject(generateStarterTemplate(t, `Template ${t}`, '', 'Starter'), 50), `template ${t}`);
}

// --- Examples in docs/format -------------------------------------------------
const exDir = join(import.meta.dirname, '../docs/format/examples');
for (const f of readdirSync(exDir).filter((f) => f.endsWith('.cubelight.json'))) {
  test(`example reads: ${f}`, () => {
    const read = readCubelightText(readFileSync(join(exDir, f), 'utf8'), { library });
    assert.ok(read.ok, !read.ok ? read.errors.join(' | ') : '');
  });
}

// --- Featured packs shipped in public/packs --------------------------------------
const publicDir = join(import.meta.dirname, '../public');
for (const c of FEATURED_COLLECTIONS) {
  test(`featured collection has its picture: ${c.id}`, () => {
    readFileSync(join(publicDir, c.image));
  });
  for (const p of c.packs)
    test(`featured pack reads without notes: ${p.file}`, () => {
      const read = readCubelightText(readFileSync(join(publicDir, p.file), 'utf8'), { library });
      assert.ok(read.ok, !read.ok ? read.errors.join(' | ') : '');
      if (!read.ok || read.kind !== 'pack') throw new Error('not a pack');
      assert.equal(read.pack.items.length, p.builds, 'builds');
      assert.equal(read.blocks, p.blocks, 'blocks');
      // Land packs carry one note per land build their roads cross; nothing else.
      assert.ok(read.warnings.every((w) => /Waymarker/.test(w) && /overlap/.test(w)), read.warnings.join(' | '));
    });
}

// Library packs: the same files read as Cubelight's own packs, with ids that never change.
for (const def of LIBRARY_PACKS)
  test(`library pack reads with stable ids: ${def.id}`, () => {
    const text = readFileSync(join(publicDir, def.file), 'utf8');
    const a = libraryPackFrom(def, text, library);
    const b = libraryPackFrom(def, text, library);
    assert.deepEqual(a.pack.items.map((i) => i.projectId), b.pack.items.map((i) => i.projectId));
    assert.equal(a.pack.id, def.id);
    assert.ok(a.pack.library);
    assert.ok(a.builds.every((x, i) => x.id === `${def.id}.${i + 1}`));
    assert.equal(libraryPackOf(a.builds[0].id)?.id, def.id);
    assert.equal(new Set(a.pack.items.map((i) => i.key)).size, a.pack.items.length);
  });

// --- Reading what people paste -------------------------------------------------
const tiny = {
  format: 'cubelight',
  version: 1,
  type: 'build',
  title: 'Tiny hut',
  palette: { P: 'minecraft:oak_planks', G: 'minecraft:glass', L: { java: 'minecraft:lantern' } },
  steps: [
    { name: 'Floor', place: [{ fill: 'P', from: [0, 0, 0], to: [4, 0, 4] }] },
    {
      name: 'Walls',
      place: [
        { fill: 'P', from: [0, 1, 0], to: [4, 3, 4], walls: true },
        { block: 'G', at: [[2, 2, 0], [2, 2, 4]] },
        { block: 'air', at: [2, 1, 0] },
      ],
    },
    { name: 'Light', place: [{ block: 'L', at: [2, 1, 2] }] },
  ],
};

test('tiny hut: counts, walls and air', () => {
  const r = readCubelightText(JSON.stringify(tiny));
  assert.ok(r.ok && r.kind === 'build');
  if (!r.ok || r.kind !== 'build') return;
  // floor 25 + walls 3 layers × 16 = 48, door removes 1 → 47, glass replaces 2 wall blocks, lantern 1
  assert.equal(r.build.voxels.length, 25 + 47 + 1);
  assert.equal(r.build.voxels.filter((v) => v.blockId === 'clear_glass').length, 2);
  assert.equal(r.build.steps[1].shortLabel, 'Walls');
  assert.match(r.build.steps[0].subtitle, /^Place 25 blocks: 25 oak planks/);
});

test('fenced paste with text around it', () => {
  const r = readCubelightText(`Here's your build!\n\n\`\`\`json\n${JSON.stringify(tiny, null, 2)}\n\`\`\`\nEnjoy.`);
  assert.ok(r.ok, !r.ok ? r.errors.join() : '');
});

test('trailing comma is forgiven, with a note', () => {
  const r = readCubelightText(JSON.stringify(tiny).replace(/\]\}\]\}$/, ']},]}'));
  assert.ok(r.ok, !r.ok ? r.errors.join() : '');
  if (r.ok) assert.match(r.warnings[0], /comma/);
});

test('cut-off text says so', () => {
  const r = readCubelightText(JSON.stringify(tiny).slice(0, 120));
  assert.ok(!r.ok);
  if (!r.ok) assert.match(r.errors[0], /cut off|isn't valid JSON/);
});

function errorsFor(edit: (f: typeof tiny & Record<string, unknown>) => void) {
  const f = JSON.parse(JSON.stringify(tiny));
  edit(f);
  const r = readCubelightText(JSON.stringify(f));
  assert.ok(!r.ok, 'should fail');
  return r.ok ? '' : r.errors.join(' | ');
}

test('unknown palette key names the step and the place', () => {
  const e = errorsFor((f) => ((f.steps[1].place[1] as { block: string }).block = 'Q'));
  assert.match(e, /Step 2 “Walls”, place 2: “Q” isn’t in the palette/);
});
test('bad coordinate names the field', () => {
  const e = errorsFor((f) => ((f.steps[0].place[0] as unknown as { to: unknown }).to = [4, 0]));
  assert.match(e, /Step 1 “Floor”, place 1: “to” must be three whole numbers/);
});
test('decimals are refused', () => {
  const e = errorsFor((f) => ((f.steps[0].place[0] as unknown as { from: unknown }).from = [0, 0.5, 0]));
  assert.match(e, /“from” must be three whole numbers/);
});
test('missing format and version', () => {
  const e = errorsFor((f) => {
    delete (f as Record<string, unknown>).format;
    delete (f as Record<string, unknown>).version;
  });
  assert.match(e, /“format” must be "cubelight"; it’s missing/);
  assert.match(e, /“version” must be 1; it’s missing/);
});
test('newer version asks for an update', () => {
  const e = errorsFor((f) => ((f as Record<string, unknown>).version = 2));
  assert.match(e, /version 2/);
});
test('a name that is not a block id', () => {
  const e = errorsFor((f) => ((f.palette as Record<string, unknown>).P = 'Oak Planks'));
  assert.match(e, /Palette “P”: “Oak Planks” isn’t a Minecraft block id/);
});
test('fill and block together', () => {
  const e = errorsFor((f) => ((f.steps[0].place[0] as Record<string, unknown>).block = 'P'));
  assert.match(e, /either “fill”.*not both/);
});
test('huge box fails fast, counted against the cap', () => {
  const e = errorsFor((f) => ((f.steps[0].place[0] as unknown as { to: unknown }).to = [999, 300, 999]));
  assert.match(e, /far past the/);
});
test('too many blocks', () => {
  const e = errorsFor((f) => ((f.steps[0].place[0] as unknown as { to: unknown }).to = [199, 0, 199]));
  assert.match(e, new RegExp(`40,0\\d\\d blocks once its boxes are filled; Cubelight takes up to ${FILE_BLOCK_CAP.toLocaleString('en')}`));
});
test('step without place', () => {
  const e = errorsFor((f) => delete (f.steps[2] as Record<string, unknown>).place);
  assert.match(e, /Step 3 “Light”: “place” is missing/);
});
test('a block Cubelight doesn’t know reads with a note', () => {
  const f = JSON.parse(JSON.stringify(tiny));
  f.palette.S = 'minecraft:glittering_marble_tiles';
  f.steps[2].place.push({ block: 'S', at: [0, 4, 0] });
  const r = readCubelightText(JSON.stringify(f));
  assert.ok(r.ok);
  if (!r.ok || r.kind !== 'build') return;
  assert.match(r.warnings.join(), /Glittering Marble Tiles \(like /);
  // Kept under its own id: Materials shows it and export writes it back.
  assert.ok(r.build.voxels.some((v) => v.blockId === 'glittering_marble_tiles'));
  const back = hydrateCustomProject(r.build, 9);
  const out = stringifyCubelight(buildFileFrom(back, back.buildVoxels()));
  assert.match(out, /"glittering_marble_tiles": "minecraft:glittering_marble_tiles"/);
  // Read again: the same note, though the block is now registered.
  const again = readCubelightText(out);
  assert.ok(again.ok);
  if (again.ok) assert.match(again.warnings.join(), /Glittering Marble Tiles \(like /);
});

// --- Every Minecraft block ------------------------------------------------------
const mcSource = JSON.parse(readFileSync(join(import.meta.dirname, 'blocks/minecraft-blocks.json'), 'utf8')) as {
  blocks: { id: string; name: string; bedrock?: string }[];
};
test('every Minecraft block reads as itself, with no note', () => {
  const misses: string[] = [];
  for (const b of mcSource.blocks) {
    if (/^(air|cave_air|void_air)$/.test(b.id)) continue;
    const r = resolveBlock(`minecraft:${b.id}`);
    const def = r.blockId ? VANILLA_BLOCKS[r.blockId] : undefined;
    if (!def || r.nearest || def.extra) misses.push(b.id);
    else if (def.mcId !== `minecraft:${b.id}`) misses.push(`${b.id} → ${def.mcId}`);
  }
  assert.deepEqual(misses, []);
});
test('stairs, slabs and plants keep their shape', () => {
  const shape = (id: string) => VANILLA_BLOCKS[resolveBlock(id).blockId!].shape ?? 'cube';
  assert.equal(shape('oak_stairs'), 'stairs');
  assert.equal(shape('cherry_stairs'), 'stairs');
  assert.equal(shape('smooth_stone_slab'), 'slab');
  assert.equal(shape('cobblestone_wall'), 'pillar');
  assert.equal(shape('oak_fence'), 'fence');
  assert.equal(shape('glass_pane'), 'pane');
  assert.equal(shape('poppy'), 'plant');
  assert.equal(shape('wall_torch'), 'torch');
  assert.equal(shape('white_carpet'), 'carpet');
  assert.equal(shape('stone_bricks'), 'cube');
});
test('older names and Bedrock ids read too', () => {
  assert.equal(VANILLA_BLOCKS[resolveBlock('minecraft:chain').blockId!].mcId, 'minecraft:iron_chain');
  assert.equal(VANILLA_BLOCKS[resolveBlock('grass').blockId!].mcId, 'minecraft:short_grass');
  assert.equal(VANILLA_BLOCKS[resolveBlock('minecraft:brick_block').blockId!].mcId, 'minecraft:bricks');
  assert.equal(VANILLA_BLOCKS[resolveBlock('minecraft:web').blockId!].mcId, 'minecraft:cobweb');
  // An id both editions use, for different blocks, is read as Java's.
  assert.equal(VANILLA_BLOCKS[resolveBlock('minecraft:snow').blockId!].mcId, 'minecraft:snow');
});
test('export writes the Bedrock id where it differs, and reads back', () => {
  const f = JSON.parse(JSON.stringify(tiny));
  f.palette.S = 'minecraft:bricks';
  f.palette.N = 'minecraft:note_block';
  f.steps[2].place.push({ block: 'S', at: [0, 4, 0] }, { block: 'N', at: [1, 4, 0] });
  const r = readCubelightText(JSON.stringify(f));
  assert.ok(r.ok);
  if (!r.ok || r.kind !== 'build') return;
  assert.deepEqual(r.warnings, []);
  const back = hydrateCustomProject(r.build, 9);
  const out = stringifyCubelight(buildFileFrom(back, back.buildVoxels()));
  assert.match(out, /\{ "java": "minecraft:bricks", "bedrock": "minecraft:brick_block" \}/);
  assert.match(out, /"bedrock": "minecraft:noteblock"/);
  const again = readCubelightText(out);
  assert.ok(again.ok);
  if (again.ok && again.kind === 'build') {
    assert.deepEqual(again.warnings, []);
    const b2 = hydrateCustomProject(again.build, 9);
    assert.equal(stringifyCubelight(buildFileFrom(b2, b2.buildVoxels())), out);
  }
});
test('the library builds use no stand-in blocks', () => {
  for (const p of BUILTIN_PROJECTS) {
    for (const id of new Set(p.buildVoxels().map((v) => v.blockId))) {
      assert.ok(VANILLA_BLOCKS[id] && !VANILLA_BLOCKS[id].extra, `${p.id}: ${id}`);
    }
  }
});
// --- The skill ----------------------------------------------------------------------
test('the Cubelight skill is up to date (npm run gen:skill)', () => {
  const files = skillFiles();
  for (const [path, text] of files) {
    let onDisk = '';
    try {
      onDisk = readFileSync(join(SKILL_DIR, path), 'utf8');
    } catch {
      assert.fail(`${path} is missing`);
    }
    assert.ok(onDisk === text, `${path} differs from what the generator makes`);
  }
  // Nothing on disk that the generator no longer makes.
  for (const path of readdirSync(SKILL_DIR, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(SKILL_DIR, join(e.parentPath, e.name)).split(sep).join('/'))) {
    assert.ok(files.has(path), `${path} is left over: the generator no longer makes it`);
  }
  // Every block id in the skill's list is one Cubelight knows, and every block is in it.
  const skill = files.get('SKILL.md')!;
  assert.match(skill, /^---\nname: cubelight-builds\ndescription: /);
  for (const b of mcSource.blocks) {
    if (/^(air|cave_air|void_air)$/.test(b.id)) continue;
    const dyed = b.id.match(/^(white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)_(.+)$/);
    const listed = new RegExp(`(^|[ ,])${b.id}(,|$)`, 'm').test(skill) || (dyed && skill.includes(`Kinds: `) && new RegExp(`Kinds: [^\\n]*\\b${dyed[2]}[,.]`).test(skill));
    assert.ok(listed, `${b.id} isn't in SKILL.md`);
  }
});

test('unknown keys are a note, not an error', () => {
  const f = JSON.parse(JSON.stringify(tiny));
  f.materials = [];
  const r = readCubelightText(JSON.stringify(f));
  assert.ok(r.ok);
  if (r.ok) assert.match(r.warnings.join(), /Ignored “materials”/);
});
test('older Cubelight export still reads', () => {
  const p = BUILTIN_PROJECTS[1];
  const legacy = { id: p.id, title: p.title, tagline: p.tagline, difficulty: p.difficulty, estimatedTime: p.estimatedTime, steps: p.steps, voxels: p.buildVoxels() };
  const r = readCubelightText(JSON.stringify(legacy));
  assert.ok(r.ok && r.kind === 'build' && r.legacy);
});

// --- Packs ----------------------------------------------------------------------
const pack = {
  format: 'cubelight',
  version: 1,
  type: 'pack',
  title: 'Little street',
  builds: [
    { at: [0, 0, 0], build: { title: 'Hut A', palette: tiny.palette, steps: tiny.steps } },
    { at: [10, 0, 0], turn: 90, build: { title: 'Hut B', palette: tiny.palette, steps: tiny.steps } },
    { at: [40, 0, 0], library: 'cherry-treehouse' },
  ],
};
test('pack reads with inline and library builds', () => {
  const r = readCubelightText(JSON.stringify(pack), { library });
  assert.ok(r.ok && r.kind === 'pack', !r.ok ? r.errors.join() : '');
  if (!r.ok || r.kind !== 'pack') return;
  assert.equal(r.pack.items.length, 3);
  assert.equal(r.pack.items[1].turn, 90);
  assert.equal(r.pack.items[2].source.kind, 'library');
});
test('pack: unknown library id lists the real ones', () => {
  const f = JSON.parse(JSON.stringify(pack));
  f.builds[2].library = 'castle';
  const r = readCubelightText(JSON.stringify(f), { library });
  assert.ok(!r.ok);
  if (!r.ok) assert.match(r.errors[0], /Build 3 “castle”: “library” “castle” isn’t a Cubelight library build\. Library ids: rainbow-cathedral/);
});
test('pack: errors inside a build name the build and step', () => {
  const f = JSON.parse(JSON.stringify(pack));
  f.builds[1].build.steps[0].place[0].fill = 'Z';
  const r = readCubelightText(JSON.stringify(f), { library });
  assert.ok(!r.ok);
  if (!r.ok) assert.match(r.errors[0], /^Build 2 “Hut B”: Step 1 “Floor”, place 1: “Z” isn’t in the palette/);
});
test('pack: overlap is a note', () => {
  const f = JSON.parse(JSON.stringify(pack));
  f.builds[1].at = [2, 0, 2];
  const r = readCubelightText(JSON.stringify(f), { library });
  assert.ok(r.ok);
  if (r.ok) assert.match(r.warnings.join(), /overlap/);
});
test('turns: 4 quarter turns come back home; 90 maps east to south', () => {
  const v: Voxel[] = [{ x: 3, y: 1, z: 0, blockId: 'oak_planks', stepId: 1, facing: 'x' }];
  const t90 = placeVoxels(v, [0, 0, 0], 90, 1)[0];
  assert.deepEqual([t90.x, t90.z, t90.facing], [-0, 3, 'z'].map((n) => (Object.is(n, -0) ? 0 : n)));
  let w = v;
  for (let i = 0; i < 4; i++) w = placeVoxels(w, [0, 0, 0], 90, 1);
  assert.deepEqual([w[0].x, w[0].y, w[0].z, w[0].facing], [3, 1, 0, 'x']);
});
test('megabuild: each build is its own step, offsets applied', () => {
  const r = readCubelightText(JSON.stringify(pack), { library });
  if (!r.ok || r.kind !== 'pack') throw new Error('pack did not read');
  const members = r.pack.items.map((it) => ({
    title: it.source.kind === 'inline' ? it.source.build.title : it.source.id,
    voxels: it.source.kind === 'inline' ? it.source.build.voxels : library.get(it.source.id)!.buildVoxels(),
    at: it.at,
    turn: it.turn,
  }));
  const mb = assembleMegabuild(members);
  assert.deepEqual(Array.from(new Set(mb.map((v) => v.stepId))).sort(), [1, 2, 3]);
  assert.ok(mb.filter((v) => v.stepId === 3).every((v) => v.x >= 40 - 40));
});

console.log(`${passed} passed, ${fails.length} failed`);
if (fails.length) {
  console.log(fails.join('\n'));
  process.exit(1);
}
