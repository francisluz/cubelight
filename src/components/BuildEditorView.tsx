import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eraser,
  FolderPlus,
  Layers,
  Minus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { VANILLA_BLOCKS, getBlockSwatchUrl } from '../data/blocks';
import type { Voxel } from '../data/cathedralVoxels';
import { generateStarterTemplate, type CustomTemplateId } from '../data/projects';
import type { ProjectDifficulty, SerializedCustomProject } from '../types/project';

interface BuildEditorViewProps {
  customProjects: SerializedCustomProject[];
  onSaveCustomProject: (project: SerializedCustomProject, openAfterSave: boolean) => void;
}

const EDITOR_PALETTE = [
  'stone_bricks',
  'smooth_quartz',
  'oak_planks',
  'spruce_planks',
  'oak_log',
  'white_concrete',
  'black_concrete',
  'clear_glass',
  'gold_block',
  'oxidized_copper',
  'cherry_planks',
  'pink_terracotta',
  'grass_block',
  'water',
  'lantern',
  'spruce_door',
];

function createBlankProject(): SerializedCustomProject {
  const voxels: Voxel[] = [];
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      voxels.push({ x, y: 0, z, blockId: 'grass_block', stepId: 1, label: 'Plot' });
    }
  }
  return {
    id: `custom-${Date.now()}`,
    title: 'Untitled Custom Build',
    tagline: 'Custom step-by-step Vanilla Minecraft construction manual.',
    difficulty: 'Starter',
    estimatedTime: '20–30 min · Custom Build',
    steps: [
      {
        id: 1,
        phase: 1,
        stageNumber: 1,
        shortLabel: 'Foundation',
        title: 'Base Foundation Layer',
        subtitle: 'Place the base blocks on Y = 0 and Y = 1.',
        kidJob: 'Fill the center floor pattern.',
        symmetryTip: 'Start from center (0, 0).',
        instructions: [
          { title: 'Lay foundation blocks', detail: 'Build the initial footprint.', coords: 'X -4..+4, Z -4..+4' },
        ],
      },
      {
        id: 2,
        phase: 2,
        stageNumber: 2,
        shortLabel: 'Structure',
        title: 'Walls & Details',
        subtitle: 'Raise walls and add decorative accents.',
        kidJob: 'Place windows and lanterns.',
        symmetryTip: 'Keep all corners aligned.',
        instructions: [
          { title: 'Raise main structure', detail: 'Stack blocks layer by layer.', coords: 'Y 1–6' },
        ],
      },
    ],
    voxels,
  };
}

export const BuildEditorView: React.FC<BuildEditorViewProps> = ({
  customProjects,
  onSaveCustomProject,
}) => {
  const [draft, setDraft] = useState<SerializedCustomProject>(() =>
    customProjects[0] ? structuredClone(customProjects[0]) : createBlankProject()
  );
  const [activeStepId, setActiveStepId] = useState<number>(draft.steps[0]?.id ?? 1);
  const [layerY, setLayerY] = useState<number>(1);
  const [brushBlockId, setBrushBlockId] = useState<string>('stone_bricks');
  const [eraseMode, setEraseMode] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const gridExtent = 6; // 13×13 interactive editor canvas (-6..+6)

  const activeStep = useMemo(
    () => draft.steps.find((s) => s.id === activeStepId) ?? draft.steps[0],
    [draft.steps, activeStepId]
  );

  // Fast map of voxels at current Y layer
  const layerMap = useMemo(() => {
    const m = new Map<string, Voxel>();
    for (const v of draft.voxels) {
      if (v.y === layerY) {
        m.set(`${v.x},${v.z}`, v);
      }
    }
    return m;
  }, [draft.voxels, layerY]);

  // Ghost map of layer immediately below (Y - 1) for easy architectural alignment
  const belowMap = useMemo(() => {
    const m = new Map<string, Voxel>();
    if (layerY <= 0) return m;
    for (const v of draft.voxels) {
      if (v.y === layerY - 1) {
        m.set(`${v.x},${v.z}`, v);
      }
    }
    return m;
  }, [draft.voxels, layerY]);

  const handleLoadTemplate = (tplId: CustomTemplateId | 'blank') => {
    const next =
      tplId === 'blank'
        ? createBlankProject()
        : generateStarterTemplate(
            tplId,
            tplId === 'watchtower'
              ? 'Custom Stone Watchtower'
              : tplId === 'pastel-pavilion'
              ? 'Custom Garden Pavilion'
              : 'Custom Courtyard Plot',
            'Created in Blockplan Build Editor.',
            'Starter'
          );
    setDraft(next);
    setActiveStepId(next.steps[0]?.id ?? 1);
    setLayerY(1);
    setSavedNotice(false);
  };

  const handleCellAction = (x: number, z: number) => {
    setDraft((prev) => {
      const filtered = prev.voxels.filter((v) => !(v.x === x && v.y === layerY && v.z === z));
      if (eraseMode) {
        return { ...prev, voxels: filtered };
      }
      const nextVoxel: Voxel = {
        x,
        y: layerY,
        z,
        blockId: brushBlockId,
        stepId: activeStep.id,
        label: activeStep.shortLabel,
      };
      return { ...prev, voxels: [...filtered, nextVoxel] };
    });
    setSavedNotice(false);
  };

  const handleAddStep = () => {
    const nextId = Math.max(0, ...draft.steps.map((s) => s.id)) + 1;
    const newStep = {
      id: nextId,
      phase: (nextId > 2 ? 2 : 1) as 1 | 2,
      stageNumber: nextId,
      shortLabel: `Step ${nextId}`,
      title: `Construction Step ${nextId}`,
      subtitle: 'Describe what blocks to place on this step.',
      kidJob: 'Help place the highlight blocks.',
      symmetryTip: 'Align with the layer underneath.',
      instructions: [
        { title: 'Place blocks for this step', detail: 'Follow the highlighted blocks in 3D.', coords: `Layer Y ${layerY}` },
      ],
    };
    setDraft((prev) => ({ ...prev, steps: [...prev.steps, newStep] }));
    setActiveStepId(nextId);
  };

  const handleDeleteStep = (stepId: number) => {
    if (draft.steps.length <= 1) return;
    setDraft((prev) => {
      const remainingSteps = prev.steps.filter((s) => s.id !== stepId);
      const fallbackStepId = remainingSteps[0].id;
      return {
        ...prev,
        steps: remainingSteps,
        voxels: prev.voxels.map((v) => (v.stepId === stepId ? { ...v, stepId: fallbackStepId } : v)),
      };
    });
    if (activeStepId === stepId) {
      const next = draft.steps.find((s) => s.id !== stepId);
      if (next) setActiveStepId(next.id);
    }
  };

  const handleUpdateActiveStep = (patch: Partial<SerializedCustomProject['steps'][number]>) => {
    setDraft((prev) => ({
      ...prev,
      steps: prev.steps.map((s) => (s.id === activeStep.id ? { ...s, ...patch } : s)),
    }));
  };

  const handleExportDraftJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'custom-build'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSave = (openInWorkspace: boolean) => {
    const clean: SerializedCustomProject = {
      ...draft,
      title: draft.title.trim() || 'Untitled Custom Build',
    };
    onSaveCustomProject(clean, openInWorkspace);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const coordsRange = Array.from({ length: gridExtent * 2 + 1 }, (_, i) => i - gridExtent);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Editor Header */}
      <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            Blockplan Studio
          </div>
          <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#F4F4F5] mt-0.5">
            Build Manual Editor
          </h1>
          <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            Paint blocks layer-by-layer, organize construction steps, and publish custom manuals straight into your 3D workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {customProjects.length > 0 && (
            <select
              aria-label="Load existing custom project"
              value={customProjects.some((c) => c.id === draft.id) ? draft.id : ''}
              onChange={(e) => {
                const found = customProjects.find((c) => c.id === e.target.value);
                if (found) {
                  setDraft(structuredClone(found));
                  setActiveStepId(found.steps[0]?.id ?? 1);
                }
              }}
              className="px-2.5 py-2 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-[#18181B] dark:text-[#F4F4F5]"
            >
              <option value="">Load saved custom build…</option>
              {customProjects.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => handleLoadTemplate('blank')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] text-xs font-semibold text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>New Blank</span>
          </button>

          <button
            type="button"
            onClick={handleExportDraftJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] text-xs font-semibold text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/25 transition-colors"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'Saved' : 'Save Draft'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Publish &amp; Open 3D</span>
          </button>
        </div>
      </div>

      {/* 3-Column Studio Grid: Metadata & Steps | Interactive Layer Painter | Block Palette & Step Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_300px] gap-5 items-start">
        {/* Left: Project Info & Steps Organizer */}
        <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-4 space-y-4">
          <div className="space-y-2.5">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Manual Title
              </span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                className="mt-1 w-full px-2.5 py-1.5 rounded-md text-xs bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-amber-500"
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Difficulty
              </span>
              <select
                value={draft.difficulty}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, difficulty: e.target.value as ProjectDifficulty }))
                }
                className="mt-1 w-full px-2.5 py-1.5 rounded-md text-xs bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-[#18181B] dark:text-[#F4F4F5]"
              >
                <option value="Starter">Starter</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Masterpiece">Masterpiece</option>
              </select>
            </label>

            <div className="pt-1 flex items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase text-[#6B7280] dark:text-[#A1A1AA]">
                Starter:
              </span>
              <button
                type="button"
                onClick={() => handleLoadTemplate('watchtower')}
                className="text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
              >
                Watchtower
              </button>
              <span className="text-[#9CA3AF]">·</span>
              <button
                type="button"
                onClick={() => handleLoadTemplate('pastel-pavilion')}
                className="text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
              >
                Pavilion
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#2B2B30]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Steps ({draft.steps.length})
              </span>
              <button
                type="button"
                onClick={handleAddStep}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold hover:bg-amber-500/25"
              >
                <Plus className="w-3 h-3" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="space-y-1 max-h-[300px] overflow-y-auto">
              {draft.steps.map((step) => {
                const count = draft.voxels.filter((v) => v.stepId === step.id).length;
                const active = step.id === activeStep.id;
                return (
                  <div
                    key={step.id}
                    className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1.5 transition-colors ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/60 text-[#18181B] dark:text-amber-100'
                        : 'bg-[#F9FAFB] dark:bg-[#111113] border-[#E5E7EB] dark:border-[#2B2B30] text-[#374151] dark:text-[#D4D4D8]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveStepId(step.id)}
                      className="flex-1 text-left min-w-0"
                    >
                      <p className="text-xs font-semibold truncate">
                        {step.id}. {step.shortLabel}
                      </p>
                      <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#A1A1AA]">
                        Phase {step.phase} · {count} blocks
                      </p>
                    </button>
                    {draft.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.id)}
                        title="Remove step"
                        className="p-1 text-[#9CA3AF] hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Interactive 2D Layer Voxel Painter */}
        <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E5E7EB] dark:border-[#2B2B30]">
            <div>
              <h2 className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
                Layer Y = {layerY} Canvas · Painting into Step {activeStep.id}
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                Click cells to place the selected block. Faint ghosts show Layer Y = {Math.max(0, layerY - 1)} below.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-md border border-[#D4D4D8] dark:border-[#38383E] bg-[#F4F4F5] dark:bg-[#222226] px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setLayerY((y) => Math.max(0, y - 1))}
                  className="p-0.5 hover:text-amber-500"
                  aria-label="Lower layer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-xs font-semibold tabular-nums px-1.5">
                  Y {layerY}
                </span>
                <button
                  type="button"
                  onClick={() => setLayerY((y) => Math.min(18, y + 1))}
                  className="p-0.5 hover:text-amber-500"
                  aria-label="Higher layer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setEraseMode((e) => !e)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  eraseMode
                    ? 'bg-red-500/15 border-red-500 text-red-600 dark:text-red-400'
                    : 'bg-[#F4F4F5] dark:bg-[#222226] border-[#D4D4D8] dark:border-[#38383E] text-[#374151] dark:text-[#D4D4D8]'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>{eraseMode ? 'Eraser On' : 'Erase'}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto flex justify-center pb-2">
            <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${coordsRange.length}, minmax(0, 1fr))` }}>
              {coordsRange.map((z) =>
                coordsRange.map((x) => {
                  const key = `${x},${z}`;
                  const v = layerMap.get(key);
                  const below = belowMap.get(key);
                  const isOrigin = x === 0 && z === 0;
                  const belongsToActiveStep = v?.stepId === activeStep.id;

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCellAction(x, z)}
                      title={`X:${x} Y:${layerY} Z:${z}${v ? ` (${VANILLA_BLOCKS[v.blockId]?.name ?? v.blockId}, Step ${v.stepId})` : ''}`}
                      className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-[3px] border transition-transform hover:scale-105 ${
                        v
                          ? belongsToActiveStep
                            ? 'border-amber-500 ring-1 ring-amber-500/40'
                            : 'border-black/25 dark:border-white/20 opacity-80'
                          : isOrigin
                          ? 'border-amber-500/50 bg-[#F4F4F5] dark:bg-[#202023]'
                          : 'border-[#E5E7EB] dark:border-[#2B2B30] bg-[#F9FAFB] dark:bg-[#111113] hover:border-amber-500/50'
                      }`}
                    >
                      {v ? (
                        <img
                          src={getBlockSwatchUrl(v.blockId)}
                          alt={v.blockId}
                          className="w-full h-full object-cover rounded-[2px]"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      ) : below ? (
                        <img
                          src={getBlockSwatchUrl(below.blockId)}
                          alt=""
                          className="w-full h-full object-cover rounded-[2px] opacity-20"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      ) : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#E5E7EB] dark:border-[#2B2B30] flex items-center justify-between text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA]">
            <span>Total voxels: {draft.voxels.length.toLocaleString()}</span>
            <span>Center cell (0, 0) marked in amber</span>
          </div>
        </div>

        {/* Right: Block Palette & Step Instructions */}
        <div className="rounded-xl frosted-panel border border-black/10 dark:border-white/[0.09] bg-white/76 dark:bg-[#161618]/74 p-4 space-y-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-2">
              Block Brush Palette
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {EDITOR_PALETTE.map((blockId) => {
                const def = VANILLA_BLOCKS[blockId];
                if (!def) return null;
                const active = !eraseMode && brushBlockId === blockId;
                return (
                  <button
                    key={blockId}
                    type="button"
                    onClick={() => {
                      setEraseMode(false);
                      setBrushBlockId(blockId);
                    }}
                    title={def.name}
                    className={`p-1 rounded-md border flex flex-col items-center gap-1 transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500/15'
                        : 'border-[#E5E7EB] dark:border-[#2B2B30] bg-[#F9FAFB] dark:bg-[#111113] hover:border-amber-500/50'
                    }`}
                  >
                    <img
                      src={getBlockSwatchUrl(blockId)}
                      alt={def.name}
                      className="w-7 h-7 rounded-xs border border-black/15"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs font-medium text-[#18181B] dark:text-[#F4F4F5]">
              Active brush:{' '}
              <span className="text-amber-600 dark:text-amber-400">
                {eraseMode ? 'Eraser' : VANILLA_BLOCKS[brushBlockId]?.name ?? brushBlockId}
              </span>
            </p>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#2B2B30] space-y-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Step {activeStep.id} Metadata
            </p>
            <label className="block">
              <span className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">Short Label</span>
              <input
                type="text"
                value={activeStep.shortLabel}
                onChange={(e) => handleUpdateActiveStep({ shortLabel: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded-md text-xs bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-[#18181B] dark:text-[#F4F4F5]"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">Instruction Text</span>
              <textarea
                rows={3}
                value={activeStep.subtitle}
                onChange={(e) => handleUpdateActiveStep({ subtitle: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 rounded-md text-xs bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-[#18181B] dark:text-[#F4F4F5] resize-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">Build Phase</span>
              <select
                value={activeStep.phase}
                onChange={(e) =>
                  handleUpdateActiveStep({ phase: Number(e.target.value) === 2 ? 2 : 1 })
                }
                className="mt-1 w-full px-2.5 py-1.5 rounded-md text-xs bg-[#F4F4F5] dark:bg-[#222226] border border-[#D4D4D8] dark:border-[#38383E] text-[#18181B] dark:text-[#F4F4F5]"
              >
                <option value={1}>Phase 1 · Foundation &amp; Structure</option>
                <option value={2}>Phase 2 · Roof &amp; Finishing</option>
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
