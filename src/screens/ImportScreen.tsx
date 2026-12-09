import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Sparkles, Upload, X } from 'lucide-react';
import { TopBar } from '../components/shell/TopBar';
import { LoadingScreen } from '../components/brand/LoadingScreen';
import { VoxelStage3D } from '../components/VoxelStage3D';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Button, Eyebrow } from '../components/ui';
import { BUILTIN_PROJECTS, hydrateCustomProject } from '../data/projects';
import { SAMPLE_SCHEMATICS, sampleBuffer } from '../data/sampleSchematics';
import { writeManual, type ManualStyle } from '../lib/ai';
import { AllowanceError, withAllowance } from '../lib/allowance';
import { AllowanceNote, OutOfAllowance } from '../components/AiKey';
import type { Route } from '../state/router';
import type { SavedPack, SerializedCustomProject } from '../types/project';
import { readCubelightText, type ReadResult } from '../format/cubelight';
import { ASSISTANT_PROMPT } from '../format/appFiles';
import { CopyButton, FileErrors, FileReview } from './FileReview';

const LIBRARY = new Map(BUILTIN_PROJECTS.map((p) => [p.id, p]));
import { fallbackManual, stepNameFromDigest } from '../utils/importManual';
import {
  buildProjectFromAiManual,
  parseSchematicBuffer,
  sliceSchematicIntoSteps,
  type ParsedSchematic,
} from '../utils/schematicParser';

type Stage = 'file' | 'steps' | 'instructions';

const STYLES: [ManualStyle, string, string][] = [
  ['survival', 'Survival', 'Plain steps with block counts and where to stand.'],
  ['beginner-coop', 'With a kid', 'Short, friendly steps with a job for a second builder.'],
  ['technical', 'Technical', 'Exact offsets and coordinates, few words.'],
];

interface ImportScreenProps {
  go: (r: Route) => void;
  initialFile: File | null;
  onConsumedFile: () => void;
  onCreate: (raw: SerializedCustomProject) => void;
  /** A pack file: its own builds, and the pack that places them. */
  onCreatePack: (builds: SerializedCustomProject[], pack: SavedPack) => void;
  phone: boolean;
  /** Shown above the file picker, e.g. the New manual choices. */
  header?: React.ReactNode;
}

export const ImportScreen: React.FC<ImportScreenProps> = ({ go, initialFile, onConsumedFile, onCreate, onCreatePack, phone, header }) => {
  const [stage, setStage] = useState<Stage>('file');
  const [parsed, setParsed] = useState<ParsedSchematic | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [stepCount, setStepCount] = useState(6);
  const [style, setStyle] = useState<ManualStyle>('survival');
  const [hover, setHover] = useState<number | null>(null);
  const [writing, setWriting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [outOfAllowance, setOutOfAllowance] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  // Cubelight files (from Cubelight or an AI assistant): read, then review.
  const [fileRead, setFileRead] = useState<{ read: Extract<ReadResult, { ok: true }>; source: string } | null>(null);
  const [fileErrors, setFileErrors] = useState<string[] | null>(null);
  const [paste, setPaste] = useState('');

  const readText = (text: string, source: string) => {
    setError(null);
    const r = readCubelightText(text, { library: LIBRARY });
    if (r.ok) {
      setFileErrors(null);
      setFileRead({ read: r, source });
    } else setFileErrors(r.errors);
  };

  const readBuffer = async (buf: ArrayBuffer, fileName: string) => {
    setError(null);
    setBusy(`Reading ${fileName}…`);
    try {
      const result = await parseSchematicBuffer(buf, fileName);
      setParsed(result);
      setName(result.name);
      setStepCount(Math.max(4, Math.min(12, Math.round(result.dimensions.height / 3))));
      setStage('steps');
    } catch (err) {
      setError(err instanceof Error ? err.message : "This file couldn't be read.");
    } finally {
      setBusy(null);
    }
  };

  const readFile = async (file: File) => {
    if (/\.(json|txt)$/i.test(file.name)) {
      // A Cubelight file: exported from Cubelight or written by an assistant.
      setPaste('');
      readText(await file.text(), file.name);
      return;
    }
    if (!/\.(litematic|schem|schematic|nbt)$/i.test(file.name)) {
      setError('Cubelight reads Cubelight files (.cubelight.json) and .litematic, .schem, .nbt and .schematic files.');
      return;
    }
    setFileErrors(null);
    await readBuffer(await file.arrayBuffer(), file.name);
  };

  useEffect(() => {
    if (initialFile) {
      onConsumedFile();
      void readFile(initialFile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  const plan = useMemo(() => (parsed ? sliceSchematicIntoSteps(parsed, stepCount) : null), [parsed, stepCount]);
  const names = useMemo(
    () => plan?.stepDigests.map((d, i) => stepNameFromDigest(d, i, plan.stepDigests.length)) ?? [],
    [plan]
  );
  const preview = useMemo(() => {
    if (!parsed || !plan) return null;
    return hydrateCustomProject(buildProjectFromAiManual(parsed, plan, fallbackManual(parsed, plan, name || parsed.name, names)), 99);
  }, [parsed, plan, name, names]);

  const blockTypes = useMemo(() => new Set(parsed?.blocks.map((b) => b.blockId)).size, [parsed]);
  const layersEach = parsed && plan ? Math.max(1, Math.round(parsed.dimensions.height / plan.stepDigests.length)) : 1;

  const finish = (raw: SerializedCustomProject) => {
    onCreate({ ...raw, sourceFile: parsed?.fileName });
  };

  const skipAi = () => {
    if (!parsed || !plan) return;
    finish(buildProjectFromAiManual(parsed, plan, fallbackManual(parsed, plan, name.trim() || parsed.name, names)));
  };

  const writeWithAi = async () => {
    if (!parsed || !plan) return;
    setStage('instructions');
    setWriting(true);
    setAiError(null);
    setOutOfAllowance(false);
    try {
      const manual = await withAllowance(() => writeManual({
        fileName: parsed.fileName,
        format: parsed.formatLabel,
        author: parsed.author,
        customTitle: name.trim() || parsed.name,
        dimensions: parsed.dimensions,
        totalBlocks: parsed.blocks.length,
        paletteSummary: parsed.paletteSummary.map((p) => ({ name: p.name, mcId: p.mcId, count: p.count })),
        manualStyle: style,
        steps: plan.stepDigests,
      }));
      // Steps whose text the AI couldn't write keep its step name and the layer-by-layer text.
      const failed = new Set(manual.failedSteps ?? []);
      const plain = fallbackManual(parsed, plan, name.trim() || parsed.name, names);
      const steps = manual.steps.map((s) => {
        if (!failed.has(s.id)) return s;
        const fb = plain.steps.find((p) => p.id === s.id);
        return fb ? { ...fb, phase: s.phase, shortLabel: s.shortLabel || fb.shortLabel } : s;
      });
      finish(buildProjectFromAiManual(parsed, plan, { ...manual, steps, title: name.trim() || manual.title }));
    } catch (err) {
      setOutOfAllowance(err instanceof AllowanceError);
      setAiError(err instanceof Error ? err.message : "The instructions couldn't be written.");
    } finally {
      setWriting(false);
    }
  };

  // Cmd/Ctrl+V anywhere on the file stage reads what was copied from an assistant.
  useEffect(() => {
    if (stage !== 'file' || fileRead) return;
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) return;
      const text = e.clipboardData?.getData('text') ?? '';
      if (!/[{[]/.test(text)) return;
      e.preventDefault();
      setPaste(text);
      readText(text, 'Pasted text');
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, fileRead]);

  // Escape leaves the import.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) go({ name: 'library' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (fileRead) {
    return (
      <FileReview
        read={fileRead.read}
        source={fileRead.source}
        library={LIBRARY}
        phone={phone}
        onBack={() => setFileRead(null)}
        onClose={() => go({ name: 'library' })}
        onAddBuild={onCreate}
        onAddPack={onCreatePack}
      />
    );
  }

  const stages: [Stage, string][] = [
    ['file', 'File'],
    ['steps', 'Steps'],
    ['instructions', 'Instructions'],
  ];
  const stageIdx = stages.findIndex(([s]) => s === stage);

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink md:h-dvh md:overflow-hidden">
      <TopBar
        onHome={() => go({ name: 'library' })}
        crumbs={phone ? [] : [{ label: 'Library', onClick: () => go({ name: 'library' }) }, { label: 'New manual' }]}
        center={
          <ol className="mx-auto hidden list-none items-center gap-3 p-0 text-[14px] md:flex" aria-label="Import steps">
            {stages.map(([id, label], i) => (
              <li key={id} className="flex items-center gap-3">
                {i > 0 && <span className="h-px w-8 bg-line" aria-hidden="true" />}
                <span className={`flex items-center gap-2 ${i === stageIdx ? 'font-semibold text-now-light' : i < stageIdx ? 'text-placed' : 'text-muted'}`} aria-current={i === stageIdx ? 'step' : undefined}>
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-[6px] font-mono text-[12px] ${
                      i === stageIdx ? 'bg-now text-[#1A1206]' : i < stageIdx ? 'bg-placed/15 text-placed' : 'border border-line text-muted'
                    }`}
                  >
                    {i < stageIdx ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  {label}
                </span>
              </li>
            ))}
          </ol>
        }
        right={
          <button type="button" onClick={() => go({ name: 'library' })} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-[9px] border border-line text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        }
      />

      {stage === 'file' && (
        <main className="cl-scroll flex-1 overflow-y-auto px-4 py-8 md:px-14">
          {header}
          <div className="mx-auto max-w-[880px]">
            <h1 className="m-0 font-display text-[34px] font-bold tracking-[-0.03em] md:text-[40px]">Import a file</h1>
            <p className="m-0 mt-2 max-w-[640px] text-[16px] leading-[1.55] text-muted">
              A Cubelight file from a friend or an AI assistant opens as a finished manual. A schematic from any site gets split into
              steps you choose, and the AI can write the instructions.
            </p>
            <DropZone busy={busy} onFile={readFile} fileRef={fileRef} />
            <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  readText(paste, 'Pasted text');
                }}
              >
                <label htmlFor="paste-file" className="text-[14px] text-muted">
                  Or paste what an assistant wrote
                </label>
                <textarea
                  id="paste-file"
                  value={paste}
                  onChange={(e) => {
                    setPaste(e.target.value);
                    if (fileErrors) setFileErrors(null);
                  }}
                  onPaste={(e) => {
                    const text = e.clipboardData.getData('text');
                    if (!paste.trim() && /[{[]/.test(text)) {
                      e.preventDefault();
                      setPaste(text);
                      readText(text, 'Pasted text');
                    }
                  }}
                  spellCheck={false}
                  placeholder={'{\n  "format": "cubelight",\n  "version": 1,\n  …'}
                  className={`h-[180px] resize-y rounded-[10px] border bg-[#0A0A0B] px-3.5 py-3 font-mono text-[12.5px] leading-[1.6] text-ink placeholder:text-faint focus:outline-none ${
                    fileErrors ? 'border-[#F87171]' : 'border-line focus:border-now'
                  }`}
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm" disabled={!paste.trim()}>
                    Read it
                  </Button>
                </div>
              </form>
              <div className="flex flex-col justify-center gap-2.5 rounded-[12px] border border-line bg-panel p-4">
                <span className="flex items-center gap-2 font-display text-[16px] font-bold">
                  <Sparkles className="h-4 w-4 text-now" />
                  No file yet?
                </span>
                <span className="text-[13px] leading-[1.5] text-muted">
                  Copy the Cubelight prompt into ChatGPT, Claude or Gemini, describe your build, then paste the answer here.
                </span>
                <CopyButton size="sm" label="Copy the prompt" text={() => ASSISTANT_PROMPT} />
              </div>
            </div>
            {fileErrors && (
              <div className="mt-4">
                <FileErrors errors={fileErrors} onRetry={paste.trim() ? () => readText(paste, 'Pasted text') : undefined} />
              </div>
            )}
            {error && (
              <p role="alert" className="m-0 mt-4 flex items-start gap-2 rounded-[10px] border border-[#F87171]/40 bg-[#F87171]/10 px-4 py-3 text-[14px] text-[#FCA5A5]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
            <div className="mt-8">
              <Eyebrow>No file? Try a sample</Eyebrow>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {SAMPLE_SCHEMATICS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => readBuffer(sampleBuffer(s.base64), s.fileName)}
                    className="flex flex-col gap-1 rounded-[12px] border border-line bg-panel px-4 py-3.5 text-left hover:border-[#3F3F46]"
                  >
                    <span className="font-display text-[17px] font-bold">{s.title}</span>
                    <span className="font-mono text-[12px] text-faint">
                      {s.fileName} · {s.specs}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <p className="m-0 mt-8 text-[13px] leading-[1.55] text-faint">
              Only import builds you made or have the right to share. Files stay in your browser; only block counts and coordinates go
              to the AI when you ask it to write.
            </p>
          </div>
        </main>
      )}

      {stage !== 'file' && parsed && plan && preview && (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <main className="flex min-w-0 flex-1 flex-col">
            <div className="m-4 flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-panel px-4 py-3">
              <span className="rounded-[6px] border border-placed/40 bg-placed/10 px-2 py-0.5 font-mono text-[12px] text-placed">
                .{parsed.fileName.split('.').pop()} · read OK
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[14px]">{parsed.fileName}</span>
              <span className="font-mono text-[12px] text-faint">
                {parsed.dimensions.width} × {parsed.dimensions.length} × {parsed.dimensions.height} · {parsed.blocks.length.toLocaleString()} blocks ·{' '}
                {blockTypes} block types
              </span>
              <Button size="sm" onClick={() => setStage('file')} disabled={writing}>
                Choose another file
              </Button>
            </div>
            {parsed.wasCapped && (
              <p className="m-0 mx-4 -mt-1 mb-3 text-[13px] text-now-light">
                This build is large, so Cubelight kept the first {parsed.blocks.length.toLocaleString()} of {parsed.totalBlocksOriginal.toLocaleString()} blocks.
              </p>
            )}
            <div className="relative min-h-[300px] flex-1">
              <ErrorBoundary fallbackTitle="The 3D preview couldn't start">
                <VoxelStage3D
                  bare
                  project={preview}
                  voxels={preview.buildVoxels()}
                  currentStep={preview.steps.find((s) => s.id === hover) ?? preview.steps[0]}
                  currentStepBlocks={[]}
                  completedSteps={new Set()}
                  checkedSubSteps={new Set()}
                  highlightedBlockId={null}
                  theme="dark"
                  viewMode="ghost"
                  onChangeViewMode={() => undefined}
                  showPreviousSteps
                  onToggleShowPrevious={() => undefined}
                  isFocusMode={false}
                  onToggleFocusMode={() => undefined}
                  uiHidden={false}
                  onToggleUiHidden={() => undefined}
                  onToggleStepComplete={() => undefined}
                  onToggleSubStep={() => undefined}
                  onToggleHighlightBlock={() => undefined}
                  onClearHighlightedBlock={() => undefined}
                  onSelectStep={(id) => setHover(id)}
                />
              </ErrorBoundary>
              <span className="pointer-events-none absolute bottom-4 left-4 rounded-[8px] border border-line bg-panel/90 px-3 py-2 text-[13px] text-muted">
                Hover a step on the right to light it up here
              </span>
            </div>
          </main>

          <aside className={`flex shrink-0 flex-col border-line bg-panel ${phone ? 'border-t' : 'w-[460px] border-l'}`}>
            {stage === 'instructions' ? (
              <div className="flex flex-1 flex-col">
                {writing ? (
                  <LoadingScreen status="Writing the instructions…" />
                ) : (
                  <div className="flex flex-col gap-4 p-6">
                    <h2 className="m-0 font-display text-[26px] font-bold tracking-[-0.03em]">
                      {outOfAllowance ? 'No free AI builds left today' : 'The AI couldn’t write this one'}
                    </h2>
                    {outOfAllowance ? (
                      <OutOfAllowance />
                    ) : (
                      <p role="alert" className="m-0 text-[14px] leading-[1.55] text-muted">
                        {aiError}
                      </p>
                    )}
                    <div className="flex gap-2.5">
                      <Button variant="primary" onClick={writeWithAi}>
                        Try again
                      </Button>
                      <Button onClick={skipAi}>Use layer-by-layer steps</Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="cl-scroll flex-1 overflow-y-auto">
                  <div className="flex flex-col gap-4 border-b border-line px-[22px] pb-5 pt-6">
                    <h2 className="m-0 font-display text-[28px] font-bold tracking-[-0.03em]">Split it into steps</h2>
                    <label className="flex flex-col gap-1.5 text-[13px] text-muted">
                      Name
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-11 rounded-[10px] border border-line bg-bedrock px-3.5 text-[15px] text-ink focus:border-now focus:outline-none"
                      />
                    </label>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[13px]">
                        <label htmlFor="step-count" className="text-muted">
                          Steps
                        </label>
                        <span className="font-mono text-[12px] text-now-light">
                          {plan.stepDigests.length} steps · about {layersEach} layer{layersEach === 1 ? '' : 's'} each
                        </span>
                      </div>
                      <input
                        id="step-count"
                        type="range"
                        min={3}
                        max={Math.max(4, Math.min(24, parsed.dimensions.height))}
                        value={stepCount}
                        onChange={(e) => setStepCount(Number(e.target.value))}
                        className="cl-slider w-full"
                        style={{ '--fill': `${((stepCount - 3) / Math.max(1, Math.min(24, parsed.dimensions.height) - 3)) * 100}%` } as React.CSSProperties}
                      />
                      <div className="flex justify-between text-[12px] text-faint">
                        <span>Fewer, bigger steps</span>
                        <span>More, smaller steps</span>
                      </div>
                    </div>
                  </div>
                  <ol className="m-0 list-none px-3 py-3" onMouseLeave={() => setHover(null)}>
                    {plan.stepDigests.map((d, i) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setHover(d.id)}
                          onFocus={() => setHover(d.id)}
                          className={`flex w-full items-center gap-4 rounded-[8px] px-3 py-2.5 text-left ${hover === d.id ? 'bg-now/15' : 'hover:bg-raised'}`}
                        >
                          <span className={`w-4 font-mono text-[12px] ${hover === d.id ? 'text-now-light' : 'text-faint'}`}>{i + 1}</span>
                          <span className={`min-w-0 flex-1 truncate text-[15px] ${hover === d.id ? 'font-semibold text-now-light' : ''}`}>{names[i]}</span>
                          <span className={`font-mono text-[12px] ${hover === d.id ? 'text-now-light' : 'text-faint'}`}>
                            Y {d.yMin === d.yMax ? d.yMin : `${d.yMin}–${d.yMax}`} · {d.blockCount}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ol>
                  <div className="mx-3 mb-4 rounded-[12px] border border-line p-4">
                    <h3 className="m-0 font-display text-[17px] font-bold">Next: write the instructions</h3>
                    <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Writing style">
                      {STYLES.map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={style === id}
                          onClick={() => setStyle(id)}
                          className={`h-9 rounded-[8px] border text-[13px] font-medium ${
                            style === id ? 'border-now bg-now/15 text-now-light' : 'border-line text-ink hover:border-[#3F3F46]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="m-0 mt-3 text-[13px] leading-[1.55] text-muted">
                      AI writes a title, tips and a checklist for each step from the real block counts and coordinates (
                      {STYLES.find(([id]) => id === style)?.[2].toLowerCase()}) Skip it and you still get layer-by-layer steps.
                    </p>
                    <AllowanceNote className="mt-2.5" />
                  </div>
                </div>
                <div className="flex gap-2.5 border-t border-line p-[22px]">
                  <Button size="lg" onClick={skipAi}>
                    Skip AI
                  </Button>
                  <Button size="lg" variant="primary" className="flex-1" onClick={writeWithAi}>
                    Write the manual
                  </Button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};

const DropZone: React.FC<{ busy: string | null; onFile: (f: File) => void; fileRef: React.RefObject<HTMLInputElement | null> }> = ({
  busy,
  onFile,
  fileRef,
}) => {
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onFile(f);
      }}
      className={`mt-7 flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[16px] border border-dashed p-8 text-center ${
        over ? 'border-now bg-now/10' : 'border-[#3F3F46] bg-panel'
      }`}
    >
      {busy ? (
        <span role="status" className="font-mono text-[14px] text-muted">
          {busy}
        </span>
      ) : (
        <>
          <Upload className="h-7 w-7 text-now" />
          <span className="font-display text-[20px] font-bold">Drop a file here</span>
          <span className="text-[14px] text-muted">A Cubelight file (.cubelight.json), or a .litematic, .schem, .nbt or .schematic</span>
          <Button variant="primary" className="mt-2" onClick={() => fileRef.current?.click()}>
            Choose a file
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.litematic,.schem,.schematic,.nbt,.txt"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = '';
            }}
          />
        </>
      )}
    </div>
  );
};
