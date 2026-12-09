import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, Copy, Info, X } from 'lucide-react';
import { TopBar } from '../components/shell/TopBar';
import { VoxelStage3D } from '../components/VoxelStage3D';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { Button, DifficultyPill, Eyebrow } from '../components/ui';
import { VANILLA_BLOCKS } from '../data/blocks';
import { hydrateCustomProject } from '../data/projects';
import type { Voxel } from '../data/cathedralVoxels';
import type { BuildProject, SavedPack, SerializedCustomProject } from '../types/project';
import { bounds, type ReadResult } from '../format/cubelight';
import { megabuildProject, packFromFile } from '../format/appFiles';

type ReadOk = Extract<ReadResult, { ok: true }>;

/** Copies text, with a fallback for frames where the Clipboard API is refused. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export const CopyButton: React.FC<{ text: () => string; label: string; className?: string; size?: 'sm' | 'md' }> = ({ text, label, className = '', size = 'md' }) => {
  const [done, setDone] = useState<null | boolean>(null);
  return (
    <Button
      size={size}
      className={className}
      onClick={async () => {
        setDone(await copyText(text()));
        window.setTimeout(() => setDone(null), 2200);
      }}
    >
      {done ? <Check className="h-4 w-4 text-placed" /> : <Copy className="h-4 w-4" />}
      {done === null ? label : done ? 'Copied' : 'Couldn’t copy'}
    </Button>
  );
};

/** "Step 2 “Walls”, place 3: “Q” isn’t…" → where, what. */
function splitError(e: string): [string, string] {
  const m = e.match(/^((?:Build \d+[^:]*: )?(?:Step \d+[^:]*|Palette [^:]*|Phase \d+|Build \d+[^:]*)): (.*)$/s);
  return m ? [m[1].replace(/, place /, ' · place '), m[2]] : ['', e];
}

export const FileErrors: React.FC<{ errors: string[]; onRetry?: () => void }> = ({ errors, onRetry }) => (
  <div role="alert" className="flex flex-col gap-2.5 rounded-[12px] border border-[#F87171]/40 bg-[#F87171]/[0.06] p-3.5">
    <p className="m-0 flex items-start gap-2 text-[15px] font-semibold text-[#FCA5A5]">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      {errors.length === 1 ? 'One thing to fix before this file reads' : `${errors.length} things to fix before this file reads`}
    </p>
    <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
      {errors.map((e, i) => {
        const [where, what] = splitError(e);
        return (
          <li key={i} className="flex flex-col gap-1 rounded-[8px] bg-[#F87171]/[0.08] px-3 py-2.5">
            {where && <span className="font-mono text-[12px] text-[#FCA5A5]">{where}</span>}
            <span className="text-[14px] leading-[1.45] text-ink">{what}</span>
          </li>
        );
      })}
    </ol>
    <div className="flex flex-wrap items-center gap-2">
      <CopyButton
        size="sm"
        label="Copy the errors for your assistant"
        text={() => `Cubelight couldn't read the file:\n${errors.map((e) => `- ${e}`).join('\n')}\n\nFix these and send the whole corrected file as JSON.`}
      />
      <span className="min-w-[180px] flex-1 text-[12px] text-faint">Paste them back into the chat and ask it to fix the file.</span>
      {onRetry && (
        <Button size="sm" variant="primary" onClick={onRetry}>
          Read it again
        </Button>
      )}
    </div>
  </div>
);

export const FileNotes: React.FC<{ notes: string[] }> = ({ notes }) =>
  notes.length ? (
    <div role="note" className="flex flex-col gap-1.5 rounded-[10px] border border-now/35 bg-now/[0.08] px-3 py-2.5 text-[13px] leading-[1.5] text-[#FDE68A]">
      {notes.slice(0, 4).map((n, i) => (
        <p key={i} className="m-0 flex gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{n}</span>
        </p>
      ))}
      {notes.length > 4 && <p className="m-0 pl-6 text-[12px] text-faint">and {notes.length - 4} more notes</p>}
    </div>
  ) : null;

function materialsOf(voxels: Voxel[]) {
  const c = new Map<string, number>();
  for (const v of voxels) c.set(v.blockId, (c.get(v.blockId) ?? 0) + 1);
  const all = Array.from(c.entries()).sort((a, b) => b[1] - a[1]);
  const top = all.slice(0, 5).map(([id, n]) => `${n} ${(VANILLA_BLOCKS[id]?.name ?? id).split(' / ')[0].toLowerCase()}`);
  const rest = all.slice(5);
  if (rest.length) top.push(`${rest.reduce((s, [, n]) => s + n, 0)} more of ${rest.length} kinds`);
  return top;
}

const sizeOf = (vs: Voxel[]) => {
  const b = bounds(vs);
  return `${b.x2 - b.x1 + 1} × ${b.z2 - b.z1 + 1} × ${b.y2 - b.y1 + 1}`;
};

const Chip: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="rounded-full border border-line px-2.5 py-0.5 font-mono text-[12px] text-ink">{children}</span>
);

interface FileReviewProps {
  read: ReadOk;
  source: string;
  library: Map<string, BuildProject>;
  phone: boolean;
  onBack: () => void;
  onClose: () => void;
  onAddBuild: (raw: SerializedCustomProject) => void;
  onAddPack: (builds: SerializedCustomProject[], pack: SavedPack) => void;
}

/** A Cubelight file that read: what's in it, before it goes into the library. */
export const FileReview: React.FC<FileReviewProps> = ({ read, source, library, phone, onBack, onClose, onAddBuild, onAddPack }) => {
  const [hover, setHover] = useState<number | null>(null);

  const view = useMemo(() => {
    if (read.kind === 'build') {
      const project = hydrateCustomProject(read.build, 99);
      return { project, voxels: project.buildVoxels(), rows: project.steps.map((s) => ({ id: s.id, label: s.shortLabel, voxels: read.build.voxels.filter((v) => v.stepId === s.id), sub: '' })) };
    }
    const members = read.pack.items.map((it) => {
      const lib = it.source.kind === 'library' ? library.get(it.source.id) : undefined;
      const voxels = it.source.kind === 'inline' ? it.source.build.voxels : lib!.buildVoxels();
      const title = it.source.kind === 'inline' ? it.source.build.title : lib!.title;
      const steps = it.source.kind === 'inline' ? it.source.build.steps.length : lib!.steps.length;
      return { title, voxels, at: it.at, turn: it.turn, steps, library: it.source.kind === 'library' };
    });
    const project = megabuildProject('preview', read.pack.title, members);
    return {
      project,
      voxels: project.buildVoxels(),
      rows: members.map((m, i) => ({
        id: i + 1,
        label: m.title,
        voxels: m.voxels,
        sub: `${m.at.join(', ')}${m.turn ? ` · ${m.turn}°` : ''} · ${m.steps} steps${m.library ? ' · library' : ''}`,
      })),
    };
  }, [read, library]);

  const { project, voxels, rows } = view;
  const isPack = read.kind === 'pack';
  const lit = project.steps.find((s) => s.id === hover);
  const title = isPack ? read.pack.title : read.build.title;
  const tagline = isPack ? read.pack.tagline : read.build.tagline;
  const meta = read.kind === 'build' ? read.build.meta : undefined;
  const author = isPack ? read.pack.author : meta?.author;

  const add = () => {
    if (read.kind === 'build') onAddBuild({ ...read.build, origin: 'import', sourceFile: source });
    else {
      const { builds, pack } = packFromFile(read.pack, source);
      onAddPack(builds, pack);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink md:h-dvh md:overflow-hidden">
      <TopBar
        onHome={onClose}
        crumbs={phone ? [] : [{ label: 'Library', onClick: onClose }, { label: 'New manual', onClick: onBack }, { label: 'Import' }]}
        center={
          !phone && (
            <span className="mx-auto hidden items-center gap-2 text-[13px] text-muted lg:inline-flex">
              <span className="rounded-[5px] border border-now/40 px-1.5 py-0.5 font-mono text-[11px] text-now-light">.cubelight.json</span>
              {isPack ? 'A pack of finished manuals' : 'A finished manual: nothing to split or write'}
            </span>
          )
        }
        right={
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-[9px] border border-line text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="m-4 flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-panel px-4 py-3">
            <span className="whitespace-nowrap rounded-[6px] border border-placed/40 bg-placed/10 px-2 py-0.5 font-mono text-[12px] text-placed">read OK</span>
            <span className="min-w-0 flex-1 truncate font-mono text-[14px]">{source}</span>
            <span className="whitespace-nowrap font-mono text-[12px] text-faint">
              {sizeOf(voxels)} · {voxels.length.toLocaleString()} blocks · {isPack ? `${rows.length} builds` : `${rows.length} steps`}
            </span>
            <Button size="sm" onClick={onBack}>
              Choose another file
            </Button>
          </div>
          <div className="relative min-h-[300px] flex-1">
            <ErrorBoundary fallbackTitle="The 3D preview couldn't start">
              <VoxelStage3D
                bare
                project={project}
                voxels={voxels}
                currentStep={lit ?? project.steps[0]}
                currentStepBlocks={[]}
                completedSteps={new Set()}
                checkedSubSteps={new Set()}
                highlightedBlockId={null}
                theme="dark"
                viewMode={lit ? (isPack ? 'spotlight' : 'ghost') : 'completed'}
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
                onPickStep={isPack ? (id) => setHover(id) : undefined}
                holdCamera={isPack}
              />
            </ErrorBoundary>
            <span className="pointer-events-none absolute bottom-4 left-4 rounded-[8px] border border-line bg-panel/90 px-3 py-2 text-[13px] text-muted">
              {lit ? `${isPack ? '' : `Step ${lit.id} · `}${lit.shortLabel} lit` : `Hover ${isPack ? 'a build' : 'a step'} on the right to light it up`}
            </span>
          </div>
        </main>

        <aside className={`flex shrink-0 flex-col border-line bg-panel ${phone ? 'border-t' : 'w-[460px] border-l'}`}>
          <div className="cl-scroll flex-1 overflow-y-auto">
            <div className="flex flex-col gap-2 px-[22px] pb-3.5 pt-5">
              <Eyebrow tone="now">{isPack ? `Pack · ${rows.length} builds` : 'Ready to add'}</Eyebrow>
              <h1 className="m-0 font-display text-[28px] font-bold leading-[1.05] tracking-[-0.03em]">{title}</h1>
              {tagline && <p className="m-0 text-[14px] leading-[1.5] text-muted">{tagline}</p>}
              <div className="mt-0.5 flex flex-wrap gap-1.5">
                {author && <Chip>by {author}</Chip>}
                {read.kind === 'build' && <DifficultyPill difficulty={read.build.difficulty} />}
                {meta?.style && <Chip>{meta.style}</Chip>}
                {meta?.survival && <Chip>Survival</Chip>}
                {meta?.editions?.length === 2 && <Chip>Java + Bedrock</Chip>}
                {meta?.editions?.length === 1 && <Chip>{meta.editions[0] === 'java' ? 'Java' : 'Bedrock'}</Chip>}
                {read.kind === 'build' && read.build.estimatedTime && <Chip>{read.build.estimatedTime}</Chip>}
              </div>
            </div>
            <div className="px-[22px]">
              <FileNotes notes={read.warnings} />
            </div>
            <ol className="m-0 list-none px-3 py-2.5" onMouseLeave={() => setHover(null)}>
              {rows.map((r, i) => {
                const on = hover === r.id;
                const b = bounds(r.voxels);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setHover(r.id)}
                      onFocus={() => setHover(r.id)}
                      onClick={() => setHover(r.id)}
                      className={`flex w-full items-center gap-3.5 rounded-[8px] px-3 py-2 text-left ${on ? 'bg-now/15' : 'hover:bg-raised'}`}
                    >
                      <span className={`w-4 font-mono text-[12px] ${on ? 'text-now-light' : 'text-faint'}`}>{i + 1}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className={`truncate text-[14px] ${on ? 'font-semibold text-now-light' : ''}`}>{r.label}</span>
                        {r.sub && <span className="truncate font-mono text-[11.5px] text-faint">{r.sub}</span>}
                      </span>
                      <span className={`whitespace-nowrap font-mono text-[12px] ${on ? 'text-now-light' : 'text-faint'}`}>
                        {isPack ? '' : `Y ${b.y1 === b.y2 ? b.y1 : `${b.y1}–${b.y2}`} · `}
                        {r.voxels.length.toLocaleString()}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-col gap-2 border-t border-line px-[22px] py-3.5">
              <Eyebrow>Materials, counted from the file</Eyebrow>
              <div className="flex flex-wrap gap-1.5">
                {materialsOf(voxels).map((m) => (
                  <span key={m} className="rounded-[6px] bg-raised px-2 py-1 font-mono text-[12px] text-ink">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-2.5 border-t border-line p-[22px]">
            <Button size="lg" onClick={onBack}>
              Back
            </Button>
            <Button size="lg" variant="primary" className="flex-1" onClick={add}>
              {isPack ? 'Add the pack' : 'Add to library and start'}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
};
