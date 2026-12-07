import React, { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import {
  VANILLA_BLOCKS,
  formatStacks,
  getBlockSwatchUrl,
  type BlockCategory,
} from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import type { BuildProject } from '../types/project';

interface MaterialsViewProps {
  project: BuildProject;
  voxels: Voxel[];
  completedSteps: Set<number>;
  gatheredBlocks: Set<string>;
  onToggleGathered: (blockId: string) => void;
  onClearGathered: () => void;
}

const CATEGORIES: ('All' | BlockCategory)[] = [
  'All',
  'Structure',
  'Pastel Trim',
  'Glass',
  'Rainbow Wool',
  'Treasure & Light',
  'Garden',
];

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  project,
  voxels,
  completedSteps,
  gatheredBlocks,
  onToggleGathered,
  onClearGathered,
}) => {
  const [scope, setScope] = useState<'all' | 'remaining'>('all');
  const [category, setCategory] = useState<'All' | BlockCategory>('All');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const uniqueBuildBlocks = useMemo(() => {
    const s = new Set<string>();
    for (const v of voxels) s.add(v.blockId);
    return s;
  }, [voxels]);

  const checkedInBuildCount = useMemo(() => {
    let n = 0;
    for (const id of uniqueBuildBlocks) {
      if (gatheredBlocks.has(id)) n++;
    }
    return n;
  }, [uniqueBuildBlocks, gatheredBlocks]);

  const tally = useMemo(() => {
    const counts = new Map<string, number>();
    for (const v of voxels) {
      if (scope === 'remaining' && completedSteps.has(v.stepId)) continue;
      counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
    }

    const q = query.trim().toLowerCase();
    return Array.from(counts.entries())
      .map(([blockId, count]) => ({
        blockId,
        count,
        def: VANILLA_BLOCKS[blockId],
      }))
      .filter((row) => {
        if (!row.def) return false;
        if (category !== 'All' && row.def.category !== category) return false;
        if (q && !row.def.name.toLowerCase().includes(q) && !row.def.mcId.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.count - a.count);
  }, [voxels, scope, completedSteps, category, query]);

  const totalBlocks = useMemo(() => tally.reduce((acc, r) => acc + r.count, 0), [tally]);
  const totalStacks = Math.ceil(totalBlocks / 64);

  const handleCopyShoppingList = async () => {
    const header = `${project.title} — Vanilla Minecraft Shopping List (${scope === 'all' ? 'Full Build' : 'Remaining Steps'})`;
    const lines = tally.map(
      ({ def, count, blockId }) =>
        `[${gatheredBlocks.has(blockId) ? 'x' : ' '}] ${def.name} (${def.mcId}): ${count.toLocaleString()} (${formatStacks(count)})`
    );
    const text = [header, '='.repeat(header.length), ...lines].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe; silently ignore
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0D9488]">
            Project {project.projectNumber} · {project.title}
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] mt-0.5">
            Vanilla Minecraft Material List
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            Exact counts computed directly from the 3D voxel model — 100% Vanilla Java &amp; Bedrock {project.mcVersion} blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-[#64748B]">Shown Blocks</p>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
              {totalBlocks.toLocaleString()}
            </p>
          </div>
          <div className="h-8 w-px bg-[#DCE4EE]" />
          <div>
            <p className="text-xs text-[#64748B]">Total Stacks (×64)</p>
            <p className="font-mono text-lg font-semibold text-[#0D9488] tabular-nums">
              {totalStacks.toLocaleString()}
            </p>
          </div>
          <div className="h-8 w-px bg-[#DCE4EE]" />
          <div>
            <p className="text-xs text-[#64748B]">Checked Off</p>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
              {checkedInBuildCount} / {uniqueBuildBlocks.size}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyShoppingList}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE4EE] bg-white text-xs font-semibold text-[#0F172A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied List' : 'Copy List'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#DCE4EE] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-[#F6F8FB] text-[#475569] hover:text-[#0F172A] hover:bg-[#EFF4F9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {checkedInBuildCount > 0 && (
            <button
              type="button"
              onClick={onClearGathered}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DCE4EE] text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F6F8FB] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Checked</span>
            </button>
          )}

          <div className="flex items-center p-0.5 rounded-lg bg-[#EFF4F9] border border-[#DCE4EE]">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'all' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Full Build
            </button>
            <button
              type="button"
              onClick={() => setScope('remaining')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'remaining' ? 'bg-white text-[#0F172A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Remaining Steps
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter block name..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#F6F8FB] border border-[#DCE4EE] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0D9488] w-48"
            />
          </div>
        </div>
      </div>

      {/* Materials Table */}
      <div className="bg-white border border-[#DCE4EE] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                <th className="py-3 px-4 w-12">Got</th>
                <th className="py-3 px-4">Vanilla Block</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Count</th>
                <th className="py-3 px-4 text-right">Stacks (×64)</th>
                <th className="py-3 px-4">Vanilla Crafting / Survival Tip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2F7] text-sm">
              {tally.map(({ blockId, count, def }) => {
                const checked = gatheredBlocks.has(blockId);
                return (
                  <tr
                    key={blockId}
                    onClick={() => onToggleGathered(blockId)}
                    className={`cursor-pointer transition-colors ${
                      checked ? 'bg-[#F8FAFC] opacity-60' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded border ${
                          checked
                            ? 'bg-[#059669] border-[#059669] text-white'
                            : 'bg-white border-[#CBD5E1]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={getBlockSwatchUrl(blockId)}
                          alt={def.name}
                          className="w-8 h-8 rounded-xs border border-black/10 shrink-0"
                        />
                        <div>
                          <p
                            className={`font-medium text-[#0F172A] ${
                              checked ? 'line-through text-[#64748B]' : ''
                            }`}
                          >
                            {def.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#64748B]">{def.mcId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569]">{def.category}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                      {count.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#0D9488] tabular-nums whitespace-nowrap">
                      {formatStacks(count)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569] max-w-md">{def.obtainTip}</td>
                  </tr>
                );
              })}

              {tally.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#64748B]">
                    No blocks match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vanilla Audit Section — Shown for projects with corrected draft notes */}
      {project.vanillaCorrections.length > 0 && (
        <section className="bg-white border border-[#DCE4EE] rounded-xl p-6">
          <div className="flex items-start gap-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Draft Notes Audit — Non-Vanilla Blocks Fixed
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Draft reference notes for this build listed block variants that do not exist in Vanilla Minecraft. Every step has been corrected to 100% buildable Vanilla blocks:
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#475569]">
                  <th className="py-2.5 pr-4 font-semibold">Draft Reference Mentioned</th>
                  <th className="py-2.5 pr-4 font-semibold">Why It Fails in Vanilla</th>
                  <th className="py-2.5 pr-4 font-semibold">Verified Vanilla Replacement</th>
                  <th className="py-2.5 font-semibold">Where Used</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F7]">
                {project.vanillaCorrections.map((fix) => (
                  <tr key={fix.draftText}>
                    <td className="py-3 pr-4 font-medium text-[#B91C1C] line-through whitespace-nowrap">
                      {fix.draftText}
                    </td>
                    <td className="py-3 pr-4 text-[#475569]">{fix.issue}</td>
                    <td className="py-3 pr-4 font-semibold text-[#0F766E]">{fix.vanillaFix}</td>
                    <td className="py-3 text-[#64748B]">{fix.whereUsed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
