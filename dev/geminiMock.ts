/**
 * Fake Gemini answers for working on the UI without credit or network
 * (GEMINI_MOCK=1). Shaped from the request's own schema and digest, so the
 * same code paths run as with the real model.
 */
type Body = {
  contents: { parts: { text: string }[] }[];
  generationConfig: { responseSchema: { properties: Record<string, { items?: { properties?: Record<string, unknown> } }> } };
};

function payload(body: Body): Record<string, unknown> {
  const text = body.contents[0]?.parts[0]?.text ?? '';
  const json = text.slice(text.indexOf('{'));
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

function wrap(obj: unknown) {
  return { candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] };
}

export function mockGemini(body: Body) {
  const props = body.generationConfig.responseSchema.properties;
  const p = payload(body) as {
    title?: string;
    idea?: string;
    steps?: { id: number; yMin: number; yMax: number; xMin?: number; xMax?: number; zMin?: number; zMax?: number; topBlocks?: { name: string; count: number }[]; name?: string }[];
    plan?: unknown;
    request?: string;
  };
  const steps = p.steps ?? [];
  const names = ['Stone footing', 'Floor and frame', 'Walls and windows', 'Upper walls', 'Roof slope', 'Roof ridge', 'Lanterns and trim', 'Garden'];
  const phases = [
    { id: 1, title: 'Phase 1 · Base and walls', stageRange: 'First half' },
    { id: 2, title: 'Phase 2 · Roof and finishing', stageRange: 'Second half' },
  ];
  const phaseOf = (i: number) => (i < steps.length / 2 ? 1 : 2);
  const text = (s: (typeof steps)[number], i: number) => {
    const top = s.topBlocks?.[0];
    return {
      id: s.id,
      phase: phaseOf(i),
      shortLabel: s.name ?? names[i % names.length],
      title: `${s.name ?? names[i % names.length]}`,
      subtitle: `Build layers Y ${s.yMin} to ${s.yMax}${top ? `, mostly ${top.name.toLowerCase()}` : ''}. (Mock text from the dev server.)`,
      symmetryTip: `Start at the corner X ${s.xMin ?? 0}, Z ${s.zMin ?? 0} and count along the edge.`,
      kidJob: 'Hand over each block and count the corners.',
      instructions: (s.topBlocks ?? []).slice(0, 2).map((b) => ({
        title: `Place ${b.count} ${b.name.toLowerCase()}`,
        detail: `${b.count} blocks of ${b.name.toLowerCase()} on this step.`,
        coords: `X ${s.xMin ?? 0}..${s.xMax ?? 0} · Z ${s.zMin ?? 0}..${s.zMax ?? 0} · Y ${s.yMin}–${s.yMax}`,
      })),
    };
  };

  const raw = body.contents[0]?.parts[0]?.text ?? '';
  if (props.layout) {
    // Describe it, call 1: the outline.
    const plan = mockPlan(raw);
    return wrap({
      title: plan.title,
      tagline: plan.tagline,
      layout: { ...plan.size, notes: 'Floor at Y 1, walls Y 2–5, roof from Y 6, door on the -Z side.' },
      phases: [
        { id: 1, title: 'Phase 1 · Base and walls' },
        { id: 2, title: 'Phase 2 · Roof and details' },
      ],
      steps: plan.steps.map((s) => ({ ...s, phase: s.step <= 2 ? 1 : 2, parts: `Shapes for ${s.name.toLowerCase()}.` })),
      suggestions: plan.suggestions,
    });
  }
  if (props.shapes) {
    // Describe it, calls 2…n: one step's shapes.
    const step = Number(/shapes for step (\d+)/.exec(raw)?.[1] ?? 1);
    return wrap({ shapes: mockPlan(raw).shapes.filter((s) => s.step === step).map(({ step: _s, ...rest }) => rest) });
  }
  if (props.title && props.steps?.items?.properties?.instructions)
    return wrap({ title: p.title ?? 'Mock build', tagline: 'A build written by the mock AI.', difficulty: 'Starter', estimatedTime: '30–45 min', phases, steps: steps.map(text) });
  if (props.title)
    return wrap({
      title: p.title ?? 'Mock build',
      tagline: 'A build outlined by the mock AI.',
      difficulty: 'Intermediate',
      estimatedTime: '1–1.5 hrs',
      phases,
      steps: steps.map((s, i) => ({ id: s.id, phase: phaseOf(i), shortLabel: s.name ?? names[i % names.length] })),
    });
  return wrap({ steps: steps.map(text) });
}

function mockPlan(prompt: string) {
  const change = /Change it: (.*)/.exec(prompt)?.[1] ?? '';
  const idea = /Idea: (.*)/.exec(prompt)?.[1] ?? prompt;
  const big = /bigger|larger|wider/i.test(change);
  const w = big ? 11 : 9;
  return {
    title: /tea/i.test(idea) ? 'Cherry Tea House' : 'Little Cottage',
    tagline: 'A small house on a stone base with a pitched roof.',
    size: { width: w + 4, length: w + 4, height: 12 },
    shapes: [
      { kind: 'fill', block: 'grass_block', step: 1, x: -(w >> 1) - 2, y: 0, z: -(w >> 1) - 2, width: w + 4, height: 1, length: w + 4, note: 'Grass plot' },
      { kind: 'box', block: 'stone_bricks', step: 1, x: -(w >> 1), y: 1, z: -(w >> 1), width: w, height: 1, length: w, hollow: false, note: 'Stone floor' },
      { kind: 'box', block: 'cherry_planks', step: 2, x: -(w >> 1), y: 2, z: -(w >> 1), width: w, height: 4, length: w, hollow: true, note: 'Walls' },
      { kind: 'box', block: 'pink_glass', step: 2, x: -1, y: 3, z: -(w >> 1), width: 3, height: 2, length: 1, note: 'Front window' },
      { kind: 'roof', block: 'spruce_planks', step: 3, x: -(w >> 1) - 1, y: 6, z: -(w >> 1) - 1, width: w + 2, height: 4, length: w + 2, note: 'Roof' },
      { kind: 'cylinder', block: 'lantern', step: 4, x: -(w >> 1) - 1, y: 1, z: -(w >> 1) - 1, width: 1, height: 1, length: 1, note: 'Corner lantern' },
      { kind: 'stairs', block: 'oak_planks', step: 4, x: 0, y: 1, z: -(w >> 1) - 3, width: 1, height: 1, length: 2, note: 'Front step' },
    ],
    steps: [
      { step: 1, name: 'Plot and floor' },
      { step: 2, name: 'Walls and window' },
      { step: 3, name: 'Roof' },
      { step: 4, name: 'Lanterns and step' },
    ],
    suggestions: ['Make it bigger', 'Spruce, not cherry', 'Add a chimney', 'Fewer steps'],
  };
}
