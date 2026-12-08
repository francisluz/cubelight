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
    const header = `${project.title} — Vanilla Minecraft Materials Checklist (${scope === 'all' ? 'Full Build' : 'Remaining Steps'})`;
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
      // Clipboard restricted
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Project {project.projectNumber} · {project.title}
          </div>
          <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5] mt-0.5">
            Materials Checklist
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
            Gather exact survival stacks before construction — 100% Vanilla Java &amp; Bedrock {project.mcVersion}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">Shown Blocks</p>
            <p className="font-mono text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
              {totalBlocks.toLocaleString()}
            </p>
          </div>
          <div className="h-8 w-px bg-[#DCDCE0] dark:bg-[#2B2B30]" />
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">Total Stacks (×64)</p>
            <p className="font-mono text-lg font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
              {totalStacks.toLocaleString()}
            </p>
          </div>
          <div className="h-8 w-px bg-[#DCDCE0] dark:bg-[#2B2B30]" />
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">Gathered</p>
            <p className="font-mono text-lg font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
              {checkedInBuildCount} / {uniqueBuildBlocks.size}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyShoppingList}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-white dark:bg-[#222226] text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] hover:border-amber-500 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied List' : 'Copy List'}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-amber-600 text-white'
                  : 'bg-[#F4F4F5] dark:bg-[#222226] text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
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
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D4D4D8] dark:border-[#38383E] text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5] whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Checked</span>
            </button>
          )}

          <div className="flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#111113] border border-[#D4D4D8] dark:border-[#333338]">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-white dark:bg-[#222226] text-[#18181B] dark:text-[#F4F4F5] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#A1A1AA]'
              }`}
            >
              Full Build
            </button>
            <button
              type="button"
              onClick={() => setScope('remaining')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                scope === 'remaining'
                  ? 'bg-white dark:bg-[#222226] text-[#18181B] dark:text-[#F4F4F5] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#A1A1AA]'
              }`}
            >
              Remaining Steps
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B7280] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter block name..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] rounded-lg text-[#18181B] dark:text-[#F4F4F5] placeholder:text-[#9CA3AF] focus:outline-none focus:border-amber-500 w-48"
            />
          </div>
        </div>
      </div>

      {/* Materials Table */}
      <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] dark:border-[#2B2B30] bg-[#F9FAFB] dark:bg-[#111113] text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                <th className="py-3 px-4 w-12">Got</th>
                <th className="py-3 px-4">Vanilla Block</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Count</th>
                <th className="py-3 px-4 text-right">Stacks (×64)</th>
                <th className="py-3 px-4">Survival Gathering Tip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#28282C] text-sm">
              {tally.map(({ blockId, count, def }) => {
                const checked = gatheredBlocks.has(blockId);
                return (
                  <tr
                    key={blockId}
                    onClick={() => onToggleGathered(blockId)}
                    className={`cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#F9FAFB] dark:bg-[#111113] opacity-60'
                        : 'hover:bg-[#F9FAFB] dark:hover:bg-[#1E1E21]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center justify-center w-5 h-5 rounded border ${
                          checked
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'bg-white dark:bg-[#222226] border-[#D4D4D8] dark:border-[#424248]'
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
                          className="w-8 h-8 rounded border border-black/15 shrink-0"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <div>
                          <p
                            className={`font-medium text-[#18181B] dark:text-[#F4F4F5] ${
                              checked ? 'line-through text-[#6B7280]' : ''
                            }`}
                          >
                            {def.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                            {def.mcId}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                      {def.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
                      {count.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-amber-600 dark:text-amber-400 tabular-nums whitespace-nowrap">
                      {formatStacks(count)}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4B5563] dark:text-[#9CA3AF] max-w-md">
                      {def.obtainTip}
                    </td>
                  </tr>
                );
              })}

              {tally.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#6B7280] dark:text-[#A1A1AA]">
                    No blocks match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vanilla Audit Section */}
      {project.vanillaCorrections.length > 0 && (
        <section className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-6">
          <div className="flex items-start gap-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5]">
                Vanilla Audit — Verified Block Substitutions
              </h2>
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
                Every non-Vanilla draft material was replaced with buildable Vanilla Minecraft blocks:
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#2B2B30] text-[#4B5563] dark:text-[#9CA3AF]">
                  <th className="py-2.5 pr-4 font-semibold">Draft Reference</th>
                  <th className="py-2.5 pr-4 font-semibold">Issue</th>
                  <th className="py-2.5 pr-4 font-semibold">Verified Vanilla Block</th>
                  <th className="py-2.5 font-semibold">Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#28282C]">
                {project.vanillaCorrections.map((fix) => (
                  <tr key={fix.draftText}>
                    <td className="py-3 pr-4 font-medium text-red-600 dark:text-red-400 line-through whitespace-nowrap">
                      {fix.draftText}
                    </td>
                    <td className="py-3 pr-4 text-[#4B5563] dark:text-[#9CA3AF]">{fix.issue}</td>
                    <td className="py-3 pr-4 font-semibold text-amber-700 dark:text-amber-400">
                      {fix.vanillaFix}
                    </td>
                    <td className="py-3 text-[#6B7280] dark:text-[#A1A1AA]">{fix.whereUsed}</td>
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
