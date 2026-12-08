import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Box,
  Check,
  Download,
  FileCode2,
  Layers,
  Loader2,
  Maximize2,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { getBlockSwatchUrl } from '../data/blocks';
import type { SerializedCustomProject } from '../types/project';
import {
  buildProjectFromAiManual,
  parseSchematicBuffer,
  sliceSchematicIntoSteps,
  type AiGeneratedManualPayload,
  type ParsedSchematic,
} from '../utils/schematicParser';

interface SchematicImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportReady: (project: SerializedCustomProject, launchFocus: boolean) => void;
}

type ManualStyle = 'survival' | 'beginner-coop' | 'technical';

const SAMPLE_SCHEMATICS = [
  {
    id: 'blacksmith',
    title: 'Medieval Blacksmith Forge',
    fileName: 'medieval_blacksmith.litematic',
    url: '/samples/medieval_blacksmith.litematic',
    formatBadge: '.litematic',
    specs: '15 × 15 × 13 · 773 blocks',
    summary: 'Timber-framed workshop, lava forge hearth, stone chimney, anvil & deepslate roof.',
  },
  {
    id: 'wizard-tower',
    title: 'Arcane Wizard Tower',
    fileName: 'arcane_wizard_tower.schem',
    url: '/samples/arcane_wizard_tower.schem',
    formatBadge: '.schem',
    specs: '13 × 13 × 22 · 742 blocks',
    summary: 'Stone shaft, stained glass lancets, library study, amethyst crystal & oxidized copper spire.',
  },
] as const;

export const SchematicImportModal: React.FC<SchematicImportModalProps> = ({
  isOpen,
  onClose,
  onImportReady,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [parsed, setParsed] = useState<ParsedSchematic | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [targetSteps, setTargetSteps] = useState<number>(8);
  const [manualStyle, setManualStyle] = useState<ManualStyle>('survival');

  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiManual, setAiManual] = useState<AiGeneratedManualPayload | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const slicedPlan = useMemo(() => {
    if (!parsed) return null;
    return sliceSchematicIntoSteps(parsed, targetSteps);
  }, [parsed, targetSteps]);

  if (!isOpen) return null;

  const resetAll = () => {
    setParsed(null);
    setAiManual(null);
    setError(null);
    setAiError(null);
    setCustomTitle('');
  };

  const handleBuffer = async (buffer: ArrayBuffer, fileName: string) => {
    setError(null);
    setAiError(null);
    setAiManual(null);
    setParsing(true);
    try {
      const result = await parseSchematicBuffer(buffer, fileName);
      setParsed(result);
      setCustomTitle(result.name);
      // Choose sensible default step count based on height
      const idealSteps = Math.max(5, Math.min(12, Math.round(result.dimensions.height * 0.45) + 2));
      setTargetSteps(idealSteps);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode this schematic file.');
    } finally {
      setParsing(false);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.json')) {
      setError('For Cubelight .json files, use the "Import JSON" option or upload a Minecraft .litematic / .schem / .nbt / .schematic file here.');
      return;
    }
    const buf = await file.arrayBuffer();
    await handleBuffer(buf, file.name);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLoadSample = async (sample: (typeof SAMPLE_SCHEMATICS)[number]) => {
    setLoadingSampleId(sample.id);
    setError(null);
    try {
      const resp = await fetch(sample.url);
      if (!resp.ok) throw new Error(`Could not fetch sample file (${resp.status}).`);
      const buf = await resp.arrayBuffer();
      await handleBuffer(buf, sample.fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample schematic.');
    } finally {
      setLoadingSampleId(null);
    }
  };

  const handleGenerateAiManual = async () => {
    if (!parsed || !slicedPlan) return;
    setGeneratingAi(true);
    setAiError(null);
    try {
      const response = await fetch('/api/ai/generate-manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: parsed.fileName,
          format: parsed.formatLabel,
          author: parsed.author,
          customTitle: customTitle.trim() || parsed.name,
          dimensions: parsed.dimensions,
          totalBlocks: parsed.blocks.length,
          paletteSummary: parsed.paletteSummary.map((p) => ({
            name: p.name,
            mcId: p.mcId,
            count: p.count,
          })),
          manualStyle,
          steps: slicedPlan.stepDigests,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Server error (${response.status})`);
      }
      if (!data?.manual || !Array.isArray(data.manual.steps)) {
        throw new Error('Unexpected response format from AI manual generator.');
      }
      setAiManual(data.manual as AiGeneratedManualPayload);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to generate AI instructions right now.'
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleOpenProject = (launchFocus: boolean, useAi: boolean) => {
    if (!parsed || !slicedPlan) return;
    const payload: AiGeneratedManualPayload =
      useAi && aiManual
        ? aiManual
        : {
            title: customTitle.trim() || parsed.name,
            tagline: `Imported from ${parsed.fileName} (${parsed.formatLabel}) — ${parsed.dimensions.width}×${parsed.dimensions.length}×${parsed.dimensions.height} blocks.`,
            difficulty:
              parsed.blocks.length > 3500
                ? 'Masterpiece'
                : parsed.blocks.length > 900
                ? 'Intermediate'
                : 'Starter',
            estimatedTime: `${Math.max(20, Math.round(parsed.blocks.length / 22))} min · Survival`,
            phases: [
              { id: 1, title: 'Phase 1 · Foundation', stageRange: 'Step 1' },
              { id: 2, title: 'Phase 2 · Main Structure', stageRange: 'Lower & Mid Layers' },
              { id: 3, title: 'Phase 3 · Upper Structure & Roof', stageRange: 'Upper Layers' },
              { id: 4, title: 'Phase 4 · Finishing & Lighting', stageRange: 'Final Accents' },
            ],
            steps: slicedPlan.stepDigests.map((d) => ({
              id: d.id,
              phase: d.suggestedPhase,
              shortLabel: `Y ${d.yMin}–${d.yMax}`,
              title: `Layer Band Y ${d.yMin} to Y ${d.yMax}`,
              subtitle: `Place ${d.blockCount} blocks (${d.topBlocks
                .slice(0, 3)
                .map((b) => `${b.count}× ${b.name}`)
                .join(', ')}).`,
              symmetryTip: `Footprint bounds: X ${d.xMin}..${d.xMax}, Z ${d.zMin}..${d.zMax}.`,
              kidJob: 'Help place accent blocks and verify the outer edges.',
              instructions: d.topBlocks.slice(0, 3).map((b) => ({
                title: `Place ${b.count}× ${b.name}`,
                detail: `${b.mcId} across Y ${d.yMin}–${d.yMax}`,
                coords: `X ${d.xMin}..${d.xMax}, Z ${d.zMin}..${d.zMax}, Y ${d.yMin}–${d.yMax}`,
              })),
            })),
          };

    const project = buildProjectFromAiManual(parsed, slicedPlan, payload);
    onImportReady(project, launchFocus);
    resetAll();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="frosted-glass w-full max-w-4xl max-h-[92dvh] rounded-2xl bg-white/86 dark:bg-[#161618]/86 border border-black/12 dark:border-white/12 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-500" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#18181B] dark:text-[#F4F4F5] truncate">
                Import Minecraft Schematic &amp; AI Manual Studio
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] truncate">
                Convert real .litematic, .schem, .nbt &amp; .schematic files into step-by-step 3D manuals
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5] hover:bg-black/5 dark:hover:bg-white/[0.06]"
            aria-label="Close schematic importer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!parsed ? (
            <>
              {/* Drag & Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
                  isDragging
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'border-black/15 dark:border-white/15 bg-black/[0.025] dark:bg-white/[0.03] hover:border-amber-500/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".litematic,.schem,.schematic,.nbt"
                  onChange={(e) => void handleFileSelected(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="mx-auto w-11 h-11 rounded-xl bg-amber-500/12 border border-amber-500/35 flex items-center justify-center mb-3">
                  {parsing ? (
                    <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5 text-amber-500" />
                  )}
                </div>
                <p className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
                  {parsing ? 'Decoding binary NBT schematic...' : 'Drop a Minecraft schematic file here'}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-1">
                  Supports <strong>Litematica (.litematic)</strong>, <strong>Sponge v2/v3 (.schem)</strong>,{' '}
                  <strong>Structure Block (.nbt)</strong>, and <strong>MCEdit (.schematic)</strong>
                </p>
                <button
                  type="button"
                  disabled={parsing}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Browse Schematic File</span>
                </button>
              </div>

              {/* Free Real Sample Schematics */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                    Or Test With a Free Community Sample File
                  </h3>
                  <span className="text-[11px] font-mono text-[#6B7280] dark:text-[#8A8A93]">
                    Real GZIP NBT binaries
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SAMPLE_SCHEMATICS.map((sample) => {
                    const isLoading = loadingSampleId === sample.id;
                    return (
                      <div
                        key={sample.id}
                        className="rounded-xl p-4 bg-white/60 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5]">
                              {sample.title}
                            </span>
                            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              {sample.formatBadge}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA] mt-1">
                            {sample.specs}
                          </p>
                          <p className="text-xs text-[#4B5563] dark:text-[#B4B4BC] mt-1.5 leading-relaxed">
                            {sample.summary}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-black/8 dark:border-white/8">
                          <button
                            type="button"
                            disabled={isLoading || parsing}
                            onClick={() => void handleLoadSample(sample)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {isLoading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Box className="w-3.5 h-3.5" />
                            )}
                            <span>Load Sample</span>
                          </button>
                          <a
                            href={sample.url}
                            download={sample.fileName}
                            title={`Download raw ${sample.fileName} file`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-black/12 dark:border-white/12 bg-white/65 dark:bg-white/[0.05] text-xs font-medium text-[#374151] dark:text-[#D4D4D8] hover:border-amber-500 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">File</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* PARSED SCHEMATIC CONFIGURATION + AI MANUAL GENERATION */
            <div className="space-y-5">
              {/* Top Parsed Summary Banner */}
              <div className="rounded-xl p-4 bg-white/60 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      Decoded · {parsed.formatLabel}
                    </span>
                    <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                      {parsed.fileName}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-[#374151] dark:text-[#D4D4D8]">
                    <span>
                      Size: <strong>{parsed.dimensions.width} × {parsed.dimensions.length} × {parsed.dimensions.height}</strong>
                    </span>
                    <span>
                      Blocks: <strong>{parsed.blocks.length.toLocaleString()}</strong>
                      {parsed.wasCapped && (
                        <span className="text-amber-500 ml-1">
                          (capped from {parsed.totalBlocksOriginal.toLocaleString()})
                        </span>
                      )}
                    </span>
                    <span>
                      Materials: <strong>{parsed.paletteSummary.length} types</strong>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/12 bg-white/60 dark:bg-white/[0.05] text-xs font-medium text-[#4B5563] dark:text-[#D4D4D8] hover:border-amber-500 transition-colors"
                >
                  Choose Another File
                </button>
              </div>

              {/* Detected Block Palette Preview */}
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-2">
                  Detected Minecraft Block Palette
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {parsed.paletteSummary.slice(0, 12).map((item) => (
                    <div
                      key={item.mcId}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/60 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-[11px]"
                    >
                      <img
                        src={getBlockSwatchUrl(item.blockId)}
                        alt={item.name}
                        className="w-4 h-4 rounded-xs border border-black/15 shrink-0"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <span className="text-[#18181B] dark:text-[#F4F4F5] font-medium">{item.name}</span>
                      <span className="font-mono text-[#6B7280] dark:text-[#A1A1AA]">×{item.count}</span>
                    </div>
                  ))}
                  {parsed.paletteSummary.length > 12 && (
                    <span className="inline-flex items-center px-2 py-1 text-[11px] font-mono text-[#6B7280] dark:text-[#A1A1AA]">
                      +{parsed.paletteSummary.length - 12} more
                    </span>
                  )}
                </div>
              </div>

              {/* Slicing & AI Manual Configuration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl p-4 bg-white/60 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 space-y-3">
                  <div>
                    <label
                      htmlFor="schematic-title-input"
                      className="block text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5] mb-1"
                    >
                      Build Title
                    </label>
                    <input
                      id="schematic-title-input"
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      maxLength={70}
                      className="w-full px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/12 bg-white/75 dark:bg-[#1E1E21] text-sm text-[#18181B] dark:text-[#F4F4F5] focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                        Construction Steps
                      </span>
                      <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {slicedPlan?.stepDigests.length ?? targetSteps} steps
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={14}
                      value={targetSteps}
                      onChange={(e) => {
                        setTargetSteps(Number(e.target.value));
                        setAiManual(null);
                      }}
                      className="manual-slider w-full"
                    />
                    <div className="flex justify-between text-[10px] font-mono text-[#6B7280] dark:text-[#8A8A93] mt-1">
                      <span>4 (Compact)</span>
                      <span>8 (Balanced)</span>
                      <span>14 (Detailed)</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl p-4 bg-white/60 dark:bg-white/[0.04] border border-black/10 dark:border-white/10 space-y-2.5">
                  <span className="block text-xs font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                    AI Instruction Style
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        {
                          id: 'survival',
                          label: 'Survival manual',
                          desc: 'Balanced build phases, exact block callouts & alignment tips.',
                        },
                        {
                          id: 'beginner-coop',
                          label: 'Beginner & Co-op Guide',
                          desc: 'Friendly visual landmarks and two-player co-op tasks.',
                        },
                        {
                          id: 'technical',
                          label: 'Technical CAD Spec',
                          desc: 'Concise structural notes, coordinate bands & scaffolding.',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setManualStyle(opt.id)}
                        className={`text-left px-3 py-2 rounded-lg border transition-colors ${
                          manualStyle === opt.id
                            ? 'bg-amber-500/15 border-amber-500 text-[#18181B] dark:text-[#F4F4F5]'
                            : 'bg-white/50 dark:bg-white/[0.03] border-black/10 dark:border-white/10 text-[#4B5563] dark:text-[#B4B4BC] hover:border-amber-500/50'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.label}</div>
                        <div className="text-[11px] opacity-80">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* AI Manual Generation Action / Preview */}
              {!aiManual ? (
                <div className="rounded-xl p-4 bg-amber-500/[0.07] border border-amber-500/30 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>Generate Step-by-Step Text Instructions with AI</span>
                    </p>
                    <p className="text-xs text-[#4B5563] dark:text-[#B4B4BC] mt-1 leading-relaxed">
                      Analyzes each sliced Y-band, exact X/Y/Z coordinate bounds, and material quantities to write instruction-manual style build phases, checklists, and alignment tips.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={generatingAi}
                    onClick={() => void handleGenerateAiManual()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {generatingAi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Writing Build Manual...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Generate AI Build Manual</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                /* Generated AI Manual Preview */
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.06] overflow-hidden">
                  <div className="px-4 py-3 border-b border-emerald-500/20 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-display text-sm font-bold text-[#18181B] dark:text-[#F4F4F5] truncate">
                          {aiManual.title}
                        </p>
                        <p className="text-[11px] text-[#4B5563] dark:text-[#B4B4BC] truncate">
                          {aiManual.difficulty} · {aiManual.estimatedTime} · {aiManual.phases.length} phases ·{' '}
                          {aiManual.steps.length} AI-written steps
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={generatingAi}
                      onClick={() => void handleGenerateAiManual()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.06] text-xs font-medium text-[#374151] dark:text-[#D4D4D8] hover:border-amber-500 transition-colors"
                    >
                      <RefreshCw className={`w-3 h-3 ${generatingAi ? 'animate-spin' : ''}`} />
                      <span>Regenerate</span>
                    </button>
                  </div>

                  <div className="p-4 space-y-3">
                    <p className="text-xs text-[#374151] dark:text-[#D4D4D8] leading-relaxed">
                      {aiManual.tagline}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                      {aiManual.steps.map((s) => (
                        <div
                          key={s.id}
                          className="p-2.5 rounded-lg bg-white/70 dark:bg-[#141416]/80 border border-black/10 dark:border-white/10"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#18181B] dark:text-[#F4F4F5] truncate">
                              <span className="font-mono text-amber-600 dark:text-amber-400 mr-1">
                                {s.id}.
                              </span>
                              {s.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#4B5563] dark:text-[#A1A1AA] mt-1 line-clamp-2">
                            {s.subtitle}
                          </p>
                          {s.instructions[0] && (
                            <p className="font-mono text-[10px] text-amber-700 dark:text-amber-400 mt-1 truncate">
                              {s.instructions[0].coords}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Sliced Steps Preview when AI hasn't run yet */}
              {!aiManual && slicedPlan && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-2">
                    Auto-Sliced Spatial Preview ({slicedPlan.stepDigests.length} Steps)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {slicedPlan.stepDigests.map((d) => (
                      <div
                        key={d.id}
                        className="p-2.5 rounded-lg bg-white/55 dark:bg-white/[0.03] border border-black/10 dark:border-white/10 text-[11px]"
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-bold text-amber-600 dark:text-amber-400">Step {d.id}</span>
                          <span className="text-[#6B7280] dark:text-[#A1A1AA]">{d.blockCount} blk</span>
                        </div>
                        <p className="font-mono text-[10px] text-[#4B5563] dark:text-[#B4B4BC] mt-0.5">
                          Y {d.yMin}–{d.yMax}
                        </p>
                        <p className="text-[10px] text-[#6B7280] dark:text-[#8A8A93] truncate mt-0.5">
                          {d.topBlocks[0]?.name ?? 'Structure'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(error || aiError) && (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="flex-1">{error || aiError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-black/12 dark:border-white/12 text-xs font-semibold text-[#4B5563] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#F4F4F5]"
          >
            Cancel
          </button>

          {parsed && (
            <div className="flex flex-wrap items-center gap-2">
              {!aiManual && (
                <button
                  type="button"
                  onClick={() => handleOpenProject(false, false)}
                  className="px-3.5 py-2 rounded-lg border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.06] text-xs font-semibold text-[#18181B] dark:text-[#E5E7EB] hover:border-amber-500 transition-colors"
                >
                  Skip AI · Open Layer Steps
                </button>
              )}
              <button
                type="button"
                disabled={!aiManual}
                onClick={() => handleOpenProject(false, true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Open in Workspace</span>
              </button>
              <button
                type="button"
                disabled={!aiManual}
                onClick={() => handleOpenProject(true, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-500/60 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-semibold disabled:opacity-40 transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Launch Focus Mode</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
