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

  // Build quick coordinate lookup map for voxels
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

  // Compute grid rows based on active project blueprint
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

    // Top-down layer slice
    const [xMin, xMax] = activeBp.xRange;
    const [zMin, zMax] = activeBp.zRange;
    const gridRows: GridCell[][] = [];
    const rLabels: string[] = [];
    const cLabels: string[] = [];

    for (let x = xMin; x <= xMax; x++) {
      cLabels.push(`${x}`);
    }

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

  // Tally blocks visible on this exact 2D blueprint layer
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
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Blueprint Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0D9488]">
            Project {project.projectNumber} · {project.title}
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A] mt-0.5">
            2D Block-by-Block Blueprints
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            Click individual grid squares as you place them in Minecraft to track your exact block position.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFF4F9] border border-[#DCE4EE] rounded-lg">
          {project.blueprints.map((bp) => (
            <button
              key={bp.id}
              type="button"
              onClick={() => onSelectBlueprint(bp.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeBp?.id === bp.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {bp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Zone Blueprint Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        {/* Left: Interactive Pixel Grid */}
        <div className="bg-white border border-[#DCE4EE] rounded-xl p-5 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F172A]">{title}</h2>
              <p className="text-xs text-[#475569] mt-0.5">{subtitle}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[#475569] tabular-nums">
                {layerLegend.done} / {layerLegend.total} placed
              </span>
              {layerLegend.done > 0 && (
                <button
                  type="button"
                  onClick={() => setPlacedCells(new Set())}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#DCE4EE] text-[#475569] hover:text-[#0F172A] hover:bg-[#F6F8FB]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear Checks</span>
                </button>
              )}
            </div>
          </div>

          {/* Layer Slider when viewing a multi-layer top-down blueprint */}
          {activeBp && activeBp.mode === 'top-down' && activeBp.yRange[1] > activeBp.yRange[0] && (
            <div className="mt-4 mb-2 bg-[#F6F8FB] border border-[#E2E8F0] rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-4">
              <label htmlFor="bp-layer-y" className="text-xs font-semibold text-[#0F172A] whitespace-nowrap">
                Layer Y: <span className="font-mono text-[#0D9488] tabular-nums">{currentY}</span>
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
              <span className="text-xs text-[#64748B]">{layerDesc}</span>
            </div>
          )}

          {/* Grid Matrix Canvas */}
          <div className="mt-4 overflow-x-auto pb-2 flex justify-center">
            <div className="inline-block">
              {/* Column X header */}
              <div className="flex items-center mb-1 pl-9 gap-0.5">
                {colLabels.map((lbl, idx) => (
                  <div
                    key={idx}
                    className={`${cellSizeClass} flex items-center justify-center font-mono text-[10px] text-[#64748B] tabular-nums shrink-0`}
                  >
                    {sparseColLabels && idx % 2 !== 0 ? '' : lbl}
                  </div>
                ))}
              </div>

              {/* Rows */}
              <div className="space-y-0.5">
                {rows.map((row, rIdx) => (
                  <div key={rIdx} className="flex items-center gap-0.5">
                    <div className="w-8 pr-1.5 text-right font-mono text-[10px] text-[#64748B] tabular-nums shrink-0">
                      {rowLabels[rIdx]}
                    </div>
                    {row.map((cell) => {
                      const isPlaced = placedCells.has(cell.key);
                      if (!cell.blockId) {
                        return (
                          <div
                            key={cell.key}
                            className={`${cellSizeClass} rounded-[2px] bg-[#F8FAFC] border border-[#EDF2F7] shrink-0`}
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
                              ? 'border-[#059669] opacity-45'
                              : 'border-black/15 hover:border-[#0F172A]'
                          }`}
                        >
                          <img
                            src={getBlockSwatchUrl(cell.blockId)}
                            alt={def?.name ?? cell.blockId}
                            className="w-full h-full object-cover block"
                          />
                          {isPlaced && (
                            <span className="absolute inset-0 bg-[#059669]/35 flex items-center justify-center">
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

        {/* Right: Inspector, Kid Rose Window Customizer & Layer Block Key */}
        <div className="space-y-4">
          {/* Live Hovered Coordinate Readout */}
          <div className="bg-white border border-[#DCE4EE] rounded-xl p-4">
            <h3 className="text-xs font-semibold text-[#0F172A] mb-2">Block Inspector</h3>
            {hovered && hovered.blockId && VANILLA_BLOCKS[hovered.blockId] ? (
              <div className="flex items-center gap-3">
                <img
                  src={getBlockSwatchUrl(hovered.blockId)}
                  alt={VANILLA_BLOCKS[hovered.blockId].name}
                  className="w-10 h-10 rounded-sm border border-[#DCE4EE] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0F172A] truncate">
                    {VANILLA_BLOCKS[hovered.blockId].name}
                  </p>
                  <p className="font-mono text-xs text-[#0D9488] tabular-nums">
                    X: {hovered.x} · Y: {hovered.y} · Z: {hovered.z}
                  </p>
                  {hovered.label && (
                    <p className="text-[11px] text-[#64748B] truncate">{hovered.label}</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">
                Hover over any grid square to see its Vanilla block name and exact Minecraft coordinates. Click to check it off.
              </p>
            )}
          </div>

          {/* Kid-Friendly Rainbow Rose Window Customizer (only for projects that support it) */}
          {project.supportsRoseCustomizer && activeBp?.mode === 'vertical-rose' && (
            <div className="bg-white border border-[#DCE4EE] rounded-xl p-4">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-[#0D9488]" />
                  <h3 className="text-xs font-semibold text-[#0F172A]">Kid Rainbow Ring Customizer</h3>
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
                  className="text-[11px] font-medium text-[#0D9488] hover:underline"
                >
                  Reset Default
                </button>
              </div>
              <p className="text-xs text-[#475569] mb-3">
                Let your 6-year-old pick the stained glass ring colors—changes update the 3D model automatically!
              </p>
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
                    <span className="text-xs font-medium text-[#334155]">{label}</span>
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
                              active ? 'border-[#0F172A] scale-110' : 'border-transparent hover:scale-105'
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

          {/* Layer Block Key */}
          <div className="bg-white border border-[#DCE4EE] rounded-xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-semibold text-[#0F172A]">Blocks in This View</h3>
              <button
                type="button"
                onClick={() => onJumpToStep(linkedStepId)}
                className="text-xs font-medium text-[#0D9488] hover:underline whitespace-nowrap"
              >
                Open Step {linkedStepId} in 3D →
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
                          className="w-6 h-6 rounded-xs border border-black/10 shrink-0"
                        />
                        <span className="font-medium text-[#0F172A] truncate">{def.name}</span>
                      </div>
                      <span className="font-mono text-[#475569] tabular-nums shrink-0">×{count}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-[#64748B]">
                No blocks on layer Y = {currentY}. Slide the Y layer control to inspect another height.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
