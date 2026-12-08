import React, { useEffect, useMemo, useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { VANILLA_BLOCKS, getBlockSwatchUrl } from '../data/blocks';
import { ROSE_LEGEND, ROSE_WINDOW_GRID, type Voxel } from '../data/cathedralVoxels';
import type { BuildProject, RoseOverrides } from '../types/project';

interface BlueprintsViewProps {
  project: BuildProject;
  voxels: Voxel[];
  activeBlueprintId: string;
  onSelectBlueprint: (id: string) => void;
  roseOverrides: RoseOverrides;
  onUpdateRoseOverrides: (next: RoseOverrides) => void;
  onJumpToStep: (stepId: number) => void;
}

const GLASS_CHOICES = [
  'pink_glass',
  'light_blue_glass',
  'lime_glass',
  'orange_glass',
  'yellow_glass',
  'purple_glass',
];

interface GridCell {
  key: string;
  blockId: string | null;
  x: number;
  y: number;
  z: number;
  label?: string;
}

export const BlueprintsView: React.FC<BlueprintsViewProps> = ({
  project,
  voxels,
  activeBlueprintId,
  onSelectBlueprint,
  roseOverrides,
  onUpdateRoseOverrides,
  onJumpToStep,
}) => {
  const [placedCells, setPlacedCells] = useState<Set<string>>(() => new Set());
  const [hovered, setHovered] = useState<GridCell | null>(null);
  const [layerByBp, setLayerByBp] = useState<Record<string, number>>({});

  const activeBp = useMemo(
    () => project.blueprints.find((b) => b.id === activeBlueprintId) ?? project.blueprints[0],
    [project.blueprints, activeBlueprintId]
  );

  useEffect(() => {
    setHovered(null);
  }, [project.id, activeBp?.id]);

  const currentY = useMemo(() => {
    if (!activeBp) return 1;
    const key = `${project.id}:${activeBp.id}`;
    const stored = layerByBp[key];
    if (stored !== undefined) {
      return Math.min(activeBp.yRange[1], Math.max(activeBp.yRange[0], stored));
    }
    return activeBp.defaultY;
  }, [project.id, activeBp, layerByBp]);

  const setCurrentY = (y: number) => {
    if (!activeBp) return;
    const key = `${project.id}:${activeBp.id}`;
    setLayerByBp((prev) => ({ ...prev, [key]: y }));
  };

  const voxelMap = useMemo(() => {
    const m = new Map<string, Voxel>();
    for (const v of voxels) {
      m.set(`${v.x},${v.y},${v.z}`, v);
    }
    return m;
  }, [voxels]);

  const togglePlaced = (cellKey: string) => {
    setPlacedCells((prev) => {
      const next = new Set(prev);
      if (next.has(cellKey)) next.delete(cellKey);
      else next.add(cellKey);
      return next;
    });
  };

  const { rows, colLabels, rowLabels, title, subtitle, linkedStepId } = useMemo(() => {
    if (!activeBp) {
      return {
        rows: [] as GridCell[][],
        colLabels: [] as string[],
        rowLabels: [] as string[],
        title: 'No Blueprints',
        subtitle: '',
        linkedStepId: 1,
      };
    }

    if (activeBp.mode === 'vertical-rose') {
      const mapChar: Record<string, string> = {
        ...ROSE_LEGEND,
        P: roseOverrides.inner,
        B: roseOverrides.mid,
        L: roseOverrides.outer,
        O: roseOverrides.rim,
      };
      const gridRows: GridCell[][] = [];
      const rLabels: string[] = [];
      for (let r = 0; r < 13; r++) {
        const y = 24 - r;
        rLabels.push(`Y${y}`);
        const row: GridCell[] = [];
        for (let c = 0; c < 13; c++) {
          const ch = ROSE_WINDOW_GRID[r][c];
          const x = c - 6;
          const blockId = ch === '.' ? null : mapChar[ch] ?? 'smooth_quartz';
          row.push({
            key: `${project.id}-rose-${r}-${c}`,
            blockId,
            x,
            y,
            z: ch === 'Q' ? 1 : 2,
            label: ch === 'G' ? 'Gold Spoke' : ch === 'Q' ? 'Smooth Quartz Frame' : 'Rainbow Glass',
          });
        }
        gridRows.push(row);
      }
      return {
        rows: gridRows,
        colLabels: Array.from({ length: 13 }, (_, i) => `${i - 6}`),
        rowLabels: rLabels,
        title: activeBp.title,
        subtitle: activeBp.subtitle,
        linkedStepId: activeBp.linkedStepId,
      };
    }

    const [xMin, xMax] = activeBp.xRange;
    const [zMin, zMax] = activeBp.zRange;
    const gridRows: GridCell[][] = [];
    const rLabels: string[] = [];
    const cLabels: string[] = [];

    for (let x = xMin; x <= xMax; x++) cLabels.push(`${x}`);

    for (let z = zMin; z <= zMax; z++) {
      rLabels.push(`Z${z}`);
      const row: GridCell[] = [];
      for (let x = xMin; x <= xMax; x++) {
        const v = voxelMap.get(`${x},${currentY},${z}`);
        const visible =
          v && (activeBp.stepFilter === undefined || v.stepId === activeBp.stepFilter);
        row.push({
          key: `${project.id}-${activeBp.id}-${currentY}-${x}-${z}`,
          blockId: visible ? v.blockId : null,
          x,
          y: currentY,
          z,
          label: visible ? v.label : undefined,
        });
      }
      gridRows.push(row);
    }

    return {
      rows: gridRows,
      colLabels: cLabels,
      rowLabels: rLabels,
      title: `${activeBp.title} — Layer Y = ${currentY}`,
      subtitle: activeBp.subtitle,
      linkedStepId: activeBp.linkedStepId,
    };
  }, [project.id, activeBp, roseOverrides, voxelMap, currentY]);

  const layerLegend = useMemo(() => {
    const counts = new Map<string, number>();
    let total = 0;
    let done = 0;
    for (const row of rows) {
      for (const cell of row) {
        if (!cell.blockId) continue;
        total++;
        if (placedCells.has(cell.key)) done++;
        counts.set(cell.blockId, (counts.get(cell.blockId) ?? 0) + 1);
      }
    }
    return {
      total,
      done,
      items: Array.from(counts.entries())
        .map(([blockId, count]) => ({ blockId, count }))
        .sort((a, b) => b.count - a.count),
    };
  }, [rows, placedCells]);

  const colCount = colLabels.length;
  const cellSizeClass =
    colCount >= 22
      ? 'w-5 h-5 sm:w-6 sm:h-6'
      : colCount >= 12
      ? 'w-7 h-7 sm:w-8 sm:h-8'
      : 'w-9 h-9 sm:w-11 sm:h-11';

  const sparseColLabels = colCount >= 18;
  const layerDesc = activeBp?.layerDescription ? activeBp.layerDescription(currentY) : `Layer Y = ${currentY}`;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Blueprint Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Project {project.projectNumber} · {project.title}
          </div>
          <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5] mt-0.5">
            2D Layer Blueprints
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
            Click grid squares as you place blocks in Minecraft to track exact X/Y/Z coordinates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EBEBED] dark:bg-[#111113] border border-[#D4D4D8] dark:border-[#333338] rounded-lg">
          {project.blueprints.map((bp) => (
            <button
              key={bp.id}
              type="button"
              onClick={() => onSelectBlueprint(bp.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeBp?.id === bp.id
                  ? 'bg-amber-600 text-white'
                  : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5]'
              }`}
            >
              {bp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Zone Blueprint Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] gap-6 items-start">
        <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-5 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5E7EB] dark:border-[#2B2B30]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-[#F4F4F5]">
                {title}
              </h2>
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">{subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[#4B5563] dark:text-[#9CA3AF] tabular-nums">
                {layerLegend.done} / {layerLegend.total} placed
              </span>
              {layerLegend.done > 0 && (
                <button
                  type="button"
                  onClick={() => setPlacedCells(new Set())}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#D4D4D8] dark:border-[#38383E] text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {activeBp && activeBp.mode === 'top-down' && activeBp.yRange[1] > activeBp.yRange[0] && (
            <div className="mt-4 mb-2 bg-[#F4F4F5] dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#2B2B30] rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-4">
              <label
                htmlFor="bp-layer-y"
                className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] whitespace-nowrap"
              >
                Layer Y: <span className="font-mono text-amber-600 dark:text-amber-400 tabular-nums">{currentY}</span>
              </label>
              <input
                id="bp-layer-y"
                type="range"
                min={activeBp.yRange[0]}
                max={activeBp.yRange[1]}
                value={currentY}
                onChange={(e) => setCurrentY(Number(e.target.value))}
                className="manual-slider flex-1 min-w-[160px]"
              />
              <span className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">{layerDesc}</span>
            </div>
          )}

          <div className="mt-4 overflow-x-auto pb-2 flex justify-center">
            <div className="inline-block">
              <div className="flex items-center mb-1 pl-9 gap-0.5">
                {colLabels.map((lbl, idx) => (
                  <div
                    key={idx}
                    className={`${cellSizeClass} flex items-center justify-center font-mono text-[10px] text-[#6B7280] dark:text-[#A1A1AA] tabular-nums shrink-0`}
                  >
                    {sparseColLabels && idx % 2 !== 0 ? '' : lbl}
                  </div>
                ))}
              </div>

              <div className="space-y-0.5">
                {rows.map((row, rIdx) => (
                  <div key={rIdx} className="flex items-center gap-0.5">
                    <div className="w-8 pr-1.5 text-right font-mono text-[10px] text-[#6B7280] dark:text-[#A1A1AA] tabular-nums shrink-0">
                      {rowLabels[rIdx]}
                    </div>
                    {row.map((cell) => {
                      const isPlaced = placedCells.has(cell.key);
                      if (!cell.blockId) {
                        return (
                          <div
                            key={cell.key}
                            className={`${cellSizeClass} rounded-[2px] bg-[#F4F4F5] dark:bg-[#111113] border border-[#E5E7EB] dark:border-[#27272A] shrink-0`}
                          />
                        );
                      }
                      const def = VANILLA_BLOCKS[cell.blockId];
                      return (
                        <button
                          key={cell.key}
                          type="button"
                          onClick={() => togglePlaced(cell.key)}
                          onMouseEnter={() => setHovered(cell)}
                          onFocus={() => setHovered(cell)}
                          title={`${def?.name ?? cell.blockId} (X:${cell.x}, Y:${cell.y}, Z:${cell.z})`}
                          className={`relative ${cellSizeClass} rounded-[3px] overflow-hidden border transition-transform hover:scale-105 hover:z-10 shrink-0 ${
                            isPlaced
                              ? 'border-emerald-500 opacity-45'
                              : 'border-black/20 hover:border-amber-500'
                          }`}
                        >
                          <img
                            src={getBlockSwatchUrl(cell.blockId)}
                            alt={def?.name ?? cell.blockId}
                            className="w-full h-full object-cover block"
                            style={{ imageRendering: 'pixelated' }}
                          />
                          {isPlaced && (
                            <span className="absolute inset-0 bg-emerald-500/35 flex items-center justify-center">
                              <Check className="w-3.5 h-3.5 text-white drop-shadow-xs" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Inspector */}
        <div className="space-y-4">
          <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-4">
            <h3 className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-2">
              Block Inspector
            </h3>
            {hovered && hovered.blockId && VANILLA_BLOCKS[hovered.blockId] ? (
              <div className="flex items-center gap-3">
                <img
                  src={getBlockSwatchUrl(hovered.blockId)}
                  alt={VANILLA_BLOCKS[hovered.blockId].name}
                  className="w-10 h-10 rounded border border-black/15 shrink-0"
                  style={{ imageRendering: 'pixelated' }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                    {VANILLA_BLOCKS[hovered.blockId].name}
                  </p>
                  <p className="font-mono text-xs text-amber-600 dark:text-amber-400 tabular-nums">
                    X: {hovered.x} · Y: {hovered.y} · Z: {hovered.z}
                  </p>
                  {hovered.label && (
                    <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] truncate">
                      {hovered.label}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                Hover over any grid square to see its Vanilla block name and coordinates.
              </p>
            )}
          </div>

          {project.supportsRoseCustomizer && activeBp?.mode === 'vertical-rose' && (
            <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    Rose Window Ring Customizer
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateRoseOverrides({
                      inner: 'pink_glass',
                      mid: 'light_blue_glass',
                      outer: 'lime_glass',
                      rim: 'orange_glass',
                    })
                  }
                  className="text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
                >
                  Reset
                </button>
              </div>
              <div className="space-y-2.5">
                {(
                  [
                    { key: 'inner', label: 'Inner Petals' },
                    { key: 'mid', label: 'Middle Ring' },
                    { key: 'outer', label: 'Outer Petals' },
                    { key: 'rim', label: 'Outer Rim' },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#374151] dark:text-[#D4D4D8]">
                      {label}
                    </span>
                    <div className="flex items-center gap-1">
                      {GLASS_CHOICES.map((gId) => {
                        const active = roseOverrides[key] === gId;
                        return (
                          <button
                            key={gId}
                            type="button"
                            onClick={() => onUpdateRoseOverrides({ ...roseOverrides, [key]: gId })}
                            title={VANILLA_BLOCKS[gId].name}
                            className={`w-6 h-6 rounded-xs overflow-hidden border-2 transition-transform ${
                              active ? 'border-amber-500 scale-110' : 'border-transparent hover:scale-105'
                            }`}
                          >
                            <img
                              src={getBlockSwatchUrl(gId)}
                              alt={VANILLA_BLOCKS[gId].name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="frosted-panel bg-white/76 dark:bg-[#161618]/74 border border-black/10 dark:border-white/[0.09] rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                Blocks in This Layer
              </h3>
              <button
                type="button"
                onClick={() => onJumpToStep(linkedStepId)}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap"
              >
                Open Step {linkedStepId} →
              </button>
            </div>
            {layerLegend.items.length > 0 ? (
              <ul className="space-y-2">
                {layerLegend.items.map(({ blockId, count }) => {
                  const def = VANILLA_BLOCKS[blockId];
                  if (!def) return null;
                  return (
                    <li key={blockId} className="flex items-center justify-between gap-2.5 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={getBlockSwatchUrl(blockId)}
                          alt={def.name}
                          className="w-6 h-6 rounded-xs border border-black/15 shrink-0"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <span className="font-medium text-[#18181B] dark:text-[#F4F4F5] truncate">
                          {def.name}
                        </span>
                      </div>
                      <span className="font-mono text-[#4B5563] dark:text-[#9CA3AF] tabular-nums shrink-0">
                        ×{count}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                No blocks on layer Y = {currentY}.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
