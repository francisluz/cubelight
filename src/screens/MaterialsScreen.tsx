import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button, Eyebrow, ProgressBar, Segmented, Swatch } from '../components/ui';
import { VANILLA_BLOCKS, getBlockSwatchUrl, type BlockCategory } from '../data/blocks';
import type { CubelightStore } from '../state/useCubelight';
import type { BuildContext } from './BuildScreen';
import { stackLabel } from './BuildScreen';

type Scope = 'step' | 'left' | 'all';
type Unit = 'blocks' | 'stacks' | 'shulkers';

const KINDS = ['Structure', 'Trim & colour', 'Glass', 'Light & detail', 'Garden', 'Redstone & tools'] as const;
type Kind = (typeof KINDS)[number];

const KIND_OF: Record<BlockCategory, Kind> = {
  Structure: 'Structure',
  'Pastel Trim': 'Trim & colour',
  'Rainbow Wool': 'Trim & colour',
  Glass: 'Glass',
  'Treasure & Light': 'Light & detail',
  Garden: 'Garden',
  'Redstone & Tools': 'Redstone & tools',
  Technical: 'Redstone & tools',
};

const SHULKER = 27 * 64;

function shulkerLabel(count: number) {
  const boxes = count / SHULKER;
  return boxes < 0.1 ? '< 0.1 box' : `${boxes.toFixed(1)} box${boxes >= 1.05 ? 'es' : ''}`;
}

export const MaterialsScreen: React.FC<{
  store: CubelightStore;
  ctx: BuildContext;
  topBar: (right: React.ReactNode) => React.ReactNode;
  phone: boolean;
}> = ({ store, ctx, topBar, phone }) => {
  const { project, voxels, step, completed, progress } = ctx;
  const [scope, setScope] = useState<Scope>('left');
  const [kinds, setKinds] = useState<Set<Kind>>(() => new Set(KINDS));
  const [unit, setUnit] = useState<Unit>('stacks');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const gathered = useMemo(() => new Set(progress.gatheredBlocks), [progress.gatheredBlocks]);

  const stepNo = step.stageNumber;

  const inScope = useMemo(() => {
    const test =
      scope === 'step' ? (s: number) => s === step.id : scope === 'left' ? (s: number) => !completed.has(s) : () => true;
    const counts = new Map<string, number>();
    for (const v of voxels) if (test(v.stepId)) counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
    return counts;
  }, [voxels, scope, step.id, completed]);

  const scopeTotals = useMemo(() => {
    let s = 0;
    let l = 0;
    for (const v of voxels) {
      if (v.stepId === step.id) s++;
      if (!completed.has(v.stepId)) l++;
    }
    return { step: s, left: l, all: voxels.length };
  }, [voxels, step.id, completed]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Array.from(inScope.entries())
      .map(([blockId, count]) => ({ blockId, count, def: VANILLA_BLOCKS[blockId] }))
      .filter((r) => r.def && kinds.has(KIND_OF[r.def.category]))
      .filter((r) => !q || r.def.name.toLowerCase().includes(q) || r.def.mcId.toLowerCase().includes(q))
      .sort((a, b) => Number(gathered.has(a.blockId)) - Number(gathered.has(b.blockId)) || b.count - a.count);
  }, [inScope, kinds, query, gathered]);

  const total = rows.reduce((a, r) => a + r.count, 0);
  const typesInScope = inScope.size;
  const gotInScope = Array.from(inScope.keys()).filter((id) => gathered.has(id)).length;
  const toGather = rows.filter((r) => !gathered.has(r.blockId)).reduce((a, r) => a + r.count, 0);

  const leftSteps = project.steps.filter((s) => !completed.has(s.id));
  const leftRange = leftSteps.length
    ? leftSteps.length === 1
      ? `${leftSteps[0].stageNumber}`
      : `${leftSteps[0].stageNumber}–${leftSteps[leftSteps.length - 1].stageNumber}`
    : '';
  const scopeLabel =
    scope === 'step'
      ? `for step ${stepNo}`
      : scope === 'left'
        ? leftSteps.length === 0
          ? 'nothing left: every step is done'
          : `for step${leftSteps.length === 1 ? '' : 's'} ${leftRange}`
        : 'for the whole build';

  const copyList = async () => {
    const lines = rows.map(
      (r) => `[${gathered.has(r.blockId) ? 'x' : ' '}] ${r.def.name}: ${r.count.toLocaleString()} (${stackLabel(r.count)})`
    );
    const text = [`${project.title}: what to gather ${scopeLabel}`, '', ...lines].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard refused */
    }
  };

  const scopes: [Scope, string, number][] = [
    ['step', 'This step', scopeTotals.step],
    ['left', leftRange ? `Steps left (${leftRange})` : 'Steps left', scopeTotals.left],
    ['all', 'Whole build', scopeTotals.all],
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink md:h-dvh md:overflow-hidden">
      {topBar(<span className="hidden font-mono text-[13px] text-faint md:inline">Step {stepNo} of {project.steps.length}</span>)}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className={`no-print flex shrink-0 flex-col gap-6 border-line bg-panel px-3.5 py-5 ${phone ? 'border-b' : 'w-[256px] border-r'}`}>
          <div className="flex flex-col gap-1">
            <Eyebrow className="mb-1.5 px-2.5">Count blocks for</Eyebrow>
            {scopes.map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                aria-pressed={scope === id}
                onClick={() => setScope(id)}
                className={`flex items-center justify-between rounded-[8px] px-2.5 py-2 text-[15px] ${
                  scope === id ? 'bg-now/15 font-semibold text-now-light' : 'text-ink hover:bg-raised'
                }`}
              >
                <span>{label}</span>
                <span className={`font-mono text-[12px] ${scope === id ? 'text-now-light' : 'text-faint'}`}>{n.toLocaleString()}</span>
              </button>
            ))}
          </div>
          {!phone && (
            <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0 px-2.5">
              <legend className="mb-2.5 p-0">
                <Eyebrow>Kind</Eyebrow>
              </legend>
              {KINDS.map((k) => (
                <label key={k} className="flex cursor-pointer items-center gap-2.5 text-[14px]">
                  <input
                    type="checkbox"
                    className="cl-check"
                    checked={kinds.has(k)}
                    onChange={() =>
                      setKinds((prev) => {
                        const next = new Set(prev);
                        if (next.has(k)) next.delete(k);
                        else next.add(k);
                        return next;
                      })
                    }
                  />
                  {k}
                </label>
              ))}
            </fieldset>
          )}
          <div className="flex flex-col gap-2.5 px-2.5">
            <Eyebrow>Count in</Eyebrow>
            <Segmented
              size="sm"
              label="Count in"
              value={unit}
              onChange={setUnit}
              options={[
                ['blocks', 'Blocks'],
                ['stacks', 'Stacks'],
                ['shulkers', 'Shulkers'],
              ]}
            />
          </div>
        </aside>

        <main className="cl-scroll min-w-0 flex-1 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-5">
            <div className="flex items-baseline gap-3">
              <h1 className="m-0 font-display text-[28px] font-bold tracking-[-0.03em]">What to gather</h1>
              <span className="text-[14px] text-muted">{scopeLabel}</span>
            </div>
            <label className="no-print relative w-full max-w-[266px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a block"
                aria-label="Find a block"
                className="h-9 w-full rounded-[9px] border border-line bg-panel pl-9 pr-3 text-[14px] placeholder:text-faint focus:border-now focus:outline-none"
              />
            </label>
          </div>
          <div className="px-3 pb-8 md:px-3">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line">
                  {['Got', 'Block', ...(phone ? [] : ['Kind']), 'Count', ...(unit === 'blocks' || phone ? [] : [unit === 'stacks' ? 'Stacks' : 'Shulkers']), ...(phone ? [] : ['How to get it'])].map(
                    (h) => (
                      <th key={h} scope="col" className={`px-3 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-faint ${h === 'Count' || h === 'Stacks' || h === 'Shulkers' ? 'text-right' : ''}`}>
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ blockId, count, def }) => {
                  const got = gathered.has(blockId);
                  return (
                    <tr key={blockId} className={`border-b border-line/70 ${got ? 'opacity-55' : ''}`}>
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          className="cl-check cl-placed"
                          aria-label={`Got ${def.name}`}
                          checked={got}
                          onChange={() => store.actions.toggleGathered(project.id, blockId)}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <Swatch src={getBlockSwatchUrl(blockId)} size={26} />
                          <div className="flex min-w-0 flex-col">
                            <span className={`text-[14px] font-semibold ${got ? 'line-through' : ''}`}>{def.name}</span>
                            <span className="truncate font-mono text-[11px] text-faint">{def.mcId}</span>
                          </div>
                        </div>
                      </td>
                      {!phone && <td className="px-3 py-2.5 text-[13px] text-muted">{KIND_OF[def.category]}</td>}
                      <td className="px-3 py-2.5 text-right font-mono text-[14px] font-semibold tabular-nums">
                        {count.toLocaleString()}
                        {phone && unit !== 'blocks' && (
                          <span className="block text-[11px] font-normal text-now-light">{unit === 'stacks' ? stackLabel(count) : shulkerLabel(count)}</span>
                        )}
                      </td>
                      {unit !== 'blocks' && !phone && (
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[13px] text-now-light">
                          {unit === 'stacks' ? stackLabel(count) : shulkerLabel(count)}
                        </td>
                      )}
                      {!phone && <td className="max-w-[360px] px-3 py-2.5 text-[13px] leading-[1.45] text-muted">{def.obtainTip}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && <p className="px-3 py-6 text-[14px] text-muted">No blocks match.</p>}
          </div>
        </main>

        <aside className={`no-print flex shrink-0 flex-col gap-4 border-line bg-panel px-[18px] py-6 ${phone ? 'border-t' : 'w-[300px] border-l'}`}>
          <Eyebrow>Gathered</Eyebrow>
          <div className="-mt-2 flex items-baseline gap-2">
            <span className="font-display text-[32px] font-bold leading-none">{gotInScope}</span>
            <span className="text-[15px] text-muted">of {typesInScope} block types</span>
          </div>
          <ProgressBar value={(gotInScope / Math.max(1, typesInScope)) * 100} />
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[10px] bg-raised px-3.5 py-3">
              <div className="font-display text-[22px] font-bold">{Math.ceil(toGather / 64).toLocaleString()}</div>
              <div className="text-[13px] text-muted">stacks to go</div>
            </div>
            <div className="rounded-[10px] bg-raised px-3.5 py-3">
              <div className="font-display text-[22px] font-bold">{Math.ceil(toGather / SHULKER).toLocaleString()}</div>
              <div className="text-[13px] text-muted">shulker boxes</div>
            </div>
          </div>
          <p className="m-0 text-[13px] leading-[1.55] text-muted">
            {total.toLocaleString()} blocks {scopeLabel}. Ticking a block here ticks it on every device you’re signed in on, so a
            phone at the chest and a laptop at the desk stay in step.
          </p>
          <div className="mt-auto flex flex-col gap-2.5 pt-4">
            <Button onClick={copyList}>{copied ? 'Copied' : 'Copy shopping list'}</Button>
            <Button onClick={() => window.print()}>Print checklist</Button>
          </div>
        </aside>
      </div>
    </div>
  );
};
