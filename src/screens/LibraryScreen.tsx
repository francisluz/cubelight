import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Layers, MoreHorizontal, Moon, Plus, Search, Sparkles, Sun, Upload } from 'lucide-react';
import { openKeyDialog } from '../lib/ownKey';
import { LANDING_URL } from '../lib/links';
import { TopBar } from '../components/shell/TopBar';
import { Disclaimer } from '../components/brand/Disclaimer';
import { IsoThumb } from '../components/IsoThumb';
import { StepSegmentsBar } from '../components/StepSegmentsBar';
import { Button, DifficultyPill, Eyebrow } from '../components/ui';
import { originOf, type CubelightStore } from '../state/useCubelight';
import type { Route } from '../state/router';
import type { BuildProject, ProjectProgressState, SavedPack } from '../types/project';
import { megabuildProject, packEntries, packMembers } from '../format/appFiles';
import { bounds } from '../format/cubelight';
import { FEATURED_COLLECTIONS, fetchFeaturedPack, type FeaturedCollection } from '../data/featuredPacks';

type Shelf = 'all' | 'progress' | 'mine' | 'imported' | 'packs' | 'finished';
type Sort = 'easiest' | 'recent' | 'name';

const DIFFICULTY_RANK = { Starter: 0, Intermediate: 1, Masterpiece: 2 } as const;

/** "60–75 min · Family Favorite" → "60–75 min" */
export function shortTime(estimated: string) {
  return estimated.split(' · ')[0];
}

function status(project: BuildProject, p: ProjectProgressState) {
  const done = project.steps.filter((s) => p.completedSteps.includes(s.id)).length;
  const finished = project.steps.length > 0 && done === project.steps.length;
  const started = done > 0 || p.currentStepId !== project.steps[0]?.id;
  return { done, finished, inProgress: started && !finished };
}

interface LibraryScreenProps {
  store: CubelightStore;
  go: (r: Route) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onDropFile: (file: File) => void;
  onExport: (projectId: string) => void;
  /** A new pack, holding this build if one is given. */
  onNewPack: (projectId?: string) => void;
  onAddToPack: (packId: string, projectId: string) => void;
  account?: React.ReactNode;
  phone: boolean;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  store,
  go,
  theme,
  onToggleTheme,
  onDropFile,
  onExport,
  onNewPack,
  onAddToPack,
  account,
  phone,
}) => {
  const { allProjects, getProgress, rawById, actions, packs } = store;
  const [shelf, setShelf] = useState<Shelf>('all');
  const [difficulty, setDifficulty] = useState<keyof typeof DIFFICULTY_RANK | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('easiest');

  const rows = useMemo(
    () =>
      allProjects.map((project) => {
        const progress = getProgress(project.id);
        return { project, progress, origin: originOf(project, rawById.get(project.id)), ...status(project, progress) };
      }),
    [allProjects, getProgress, rawById]
  );

  const counts = useMemo(
    () => ({
      all: rows.length,
      progress: rows.filter((r) => r.inProgress).length,
      mine: rows.filter((r) => r.origin === 'editor' || r.origin === 'ai').length,
      imported: rows.filter((r) => r.origin === 'import').length,
      packs: packs.length,
      finished: rows.filter((r) => r.finished).length,
    }),
    [rows, packs.length]
  );

  const continueRow = useMemo(() => {
    const open = rows.filter((r) => !r.finished && (r.inProgress || r.progress.lastOpenedAt));
    open.sort((a, b) => (b.progress.lastOpenedAt ?? 0) - (a.progress.lastOpenedAt ?? 0));
    return open[0] ?? null;
  }, [rows]);

  const starter = useMemo(
    () => rows.find((r) => r.project.difficulty === 'Starter' && !r.project.isCustom) ?? rows[0],
    [rows]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (shelf === 'progress' && !r.inProgress) return false;
      if (shelf === 'mine' && !(r.origin === 'editor' || r.origin === 'ai')) return false;
      if (shelf === 'imported' && r.origin !== 'import') return false;
      if (shelf === 'packs') return false;
      if (shelf === 'finished' && !r.finished) return false;
      if (difficulty && r.project.difficulty !== difficulty) return false;
      if (q && !`${r.project.title} ${r.project.tagline}`.toLowerCase().includes(q)) return false;
      return true;
    });
    list.sort((a, b) => {
      if (sort === 'name') return a.project.title.localeCompare(b.project.title);
      if (sort === 'recent') return (b.progress.lastOpenedAt ?? 0) - (a.progress.lastOpenedAt ?? 0);
      return (
        DIFFICULTY_RANK[a.project.difficulty] - DIFFICULTY_RANK[b.project.difficulty] ||
        a.project.steps.length - b.project.steps.length
      );
    });
    return list;
  }, [rows, shelf, difficulty, query, sort]);

  const shelves: [Shelf, string][] = [
    ['all', 'All builds'],
    ['progress', 'In progress'],
    ['mine', 'My manuals'],
    ['imported', 'Imported'],
    ['packs', 'Packs'],
    ['finished', 'Finished'],
  ];

  const hero = continueRow ?? (starter ? { ...starter } : null);

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink">
      <TopBar
        wordmark
        onHome={() => setShelf('all')}
        center={
          !phone && (
            <label className="relative ml-4 hidden w-full max-w-[446px] md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search builds, blocks, styles"
                aria-label="Search builds"
                className="h-9 w-full rounded-[9px] border border-line bg-panel pl-9 pr-3 text-[14px] text-ink placeholder:text-faint focus:border-now focus:outline-none"
              />
            </label>
          )
        }
        right={
          <>
            {account}
            <button
              type="button"
              onClick={openKeyDialog}
              aria-label="AI settings"
              title="AI settings"
              className="grid h-9 w-9 place-items-center rounded-[9px] border border-line bg-panel text-muted hover:text-ink"
            >
              <Sparkles className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              className="grid h-9 w-9 place-items-center rounded-[9px] border border-line bg-panel text-muted hover:text-ink"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Button variant="primary" size="sm" className="h-9" onClick={() => go({ name: 'new' })}>
              <Plus className="h-4 w-4" />
              <span className={phone ? 'sr-only' : ''}>New manual</span>
            </Button>
          </>
        }
      />

      <div className="flex flex-1">
        {!phone && (
          <aside className="sticky top-14 flex h-[calc(100dvh-56px)] w-[220px] shrink-0 flex-col gap-6 border-r border-line bg-panel px-3.5 py-6">
            <div className="flex flex-col gap-1">
              <Eyebrow className="mb-1.5 px-2.5">Library</Eyebrow>
              {shelves.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setShelf(id)}
                  aria-pressed={shelf === id}
                  className={`flex items-center justify-between rounded-[8px] px-2.5 py-2 text-[15px] ${
                    shelf === id ? 'bg-now/15 font-semibold text-now-light' : 'text-ink hover:bg-raised'
                  }`}
                >
                  <span>{label}</span>
                  <span className={`font-mono text-[12px] ${shelf === id ? 'text-now-light' : 'text-faint'}`}>{counts[id]}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2.5 px-2.5">
              <Eyebrow>Difficulty</Eyebrow>
              <div className="flex flex-wrap gap-1.5">
                {(['Starter', 'Intermediate', 'Masterpiece'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={difficulty === d}
                    onClick={() => setDifficulty((cur) => (cur === d ? null : d))}
                    className={`rounded-full border px-3 py-1.5 text-[13px] font-medium ${
                      difficulty === d ? 'border-now bg-now/15 text-now-light' : 'border-line bg-raised text-ink hover:border-[#3F3F46]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <p className="m-0 text-[12px] leading-[1.5] text-faint">Every build works on Java and Bedrock, with no mods.</p>
            </div>
            <div className="mt-auto flex flex-col gap-2 px-2.5">
              <a href={LANDING_URL} target="_blank" rel="noopener" className="text-[12px] text-muted hover:text-ink">
                About Cubelight
              </a>
              <Disclaimer />
            </div>
          </aside>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-7">
          {phone && (
            <div className="mb-5 flex flex-col gap-3">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search builds"
                  aria-label="Search builds"
                  className="h-10 w-full rounded-[9px] border border-line bg-panel pl-9 pr-3 text-[15px] text-ink placeholder:text-faint focus:border-now focus:outline-none"
                />
              </label>
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
                {shelves.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={shelf === id}
                    onClick={() => setShelf(id)}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium ${
                      shelf === id ? 'border-now bg-now/15 text-now-light' : 'border-line bg-panel text-ink'
                    }`}
                  >
                    {label} <span className="font-mono text-[11px] text-faint">{counts[id]}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {hero && shelf === 'all' && !query && !difficulty && (
            <ContinueCard
              project={hero.project}
              progress={hero.progress}
              resuming={!!continueRow}
              phone={phone}
              onResume={() => go({ name: 'build', projectId: hero.project.id })}
              onMaterials={() => go({ name: 'materials', projectId: hero.project.id })}
            />
          )}

          {(shelf === 'packs' || (shelf === 'all' && !query && !difficulty && packs.length > 0)) && (
            <section aria-label="Packs" className={shelf === 'all' ? 'mt-9' : ''}>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="m-0 font-display text-[22px] font-bold tracking-[-0.02em]">Packs</h2>
                  <p className="m-0 mt-1 text-[14px] text-muted">Builds placed together into one Megabuild. Each keeps its own steps.</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="h-9" onClick={() => go({ name: 'import' })}>
                    <Upload className="h-4 w-4" /> Import a pack
                  </Button>
                  <Button size="sm" className="h-9" onClick={() => onNewPack()}>
                    <Plus className="h-4 w-4" /> New pack
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-4">
                {packs.map((pk) => (
                  <PackCard key={pk.id} pack={pk} store={store} phone={phone} go={go} />
                ))}
                {packs.length === 0 && (
                  <p className="m-0 rounded-[14px] border border-dashed border-[#3F3F46] p-6 text-[14px] leading-[1.55] text-muted">
                    No packs yet. Make one with New pack, choose Add to pack on any build, or import a pack file an AI assistant wrote.
                  </p>
                )}
              </div>
            </section>
          )}

          {(shelf === 'packs' || (shelf === 'all' && !query && !difficulty)) && (
            <section aria-label="Featured packs" className="mt-9">
              <div className="mb-4">
                <h2 className="m-0 font-display text-[22px] font-bold tracking-[-0.02em]">Featured packs</h2>
                <p className="m-0 mt-1 text-[14px] text-muted">Ready-made packs to add to your library. Each opens in the import review first.</p>
              </div>
              <div className="flex flex-col gap-4">
                {FEATURED_COLLECTIONS.map((c) => (
                  <FeaturedCard key={c.id} collection={c} phone={phone} onOpenFile={onDropFile} />
                ))}
              </div>
            </section>
          )}

          {shelf !== 'packs' && (
          <>
          <div className="mb-4 mt-9 flex items-end justify-between gap-4">
            <h2 className="m-0 font-display text-[22px] font-bold tracking-[-0.02em]">
              {shelf === 'all' && packs.length > 0 ? 'Builds' : shelves.find(([id]) => id === shelf)?.[1]}
            </h2>
            <label className="flex items-center gap-2 text-[14px] text-muted">
              <span>Sorted by:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="rounded-md border-0 bg-transparent text-ink focus:outline-none"
              >
                <option value="easiest">Easiest first</option>
                <option value="recent">Recently opened</option>
                <option value="name">Name</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {shown.map((r) => (
              <BuildCard
                key={r.project.id}
                project={r.project}
                done={r.done}
                custom={!!r.project.isCustom}
                editable={r.origin === 'editor' || r.origin === 'ai' || r.origin === 'import'}
                ai={r.origin === 'ai'}
                onAi={() => go({ name: 'ai', projectId: r.project.id })}
                onOpen={() => go({ name: 'build', projectId: r.project.id })}
                onEdit={() => go({ name: 'edit', projectId: r.project.id })}
                onExport={() => onExport(r.project.id)}
                packs={packs}
                onAddToPack={(packId) => (packId ? onAddToPack(packId, r.project.id) : onNewPack(r.project.id))}
                onReset={() => actions.resetProgress(r.project.id)}
                onDelete={() => {
                  if (window.confirm(`Delete “${r.project.title}”? This can't be undone.`)) actions.deleteCustomProject(r.project.id);
                }}
              />
            ))}
            <DropCard onOpen={() => go({ name: 'import' })} onDropFile={onDropFile} />
          </div>
          {shown.length === 0 && (
            <p className="mt-4 text-[14px] text-muted">
              {shelf === 'mine'
                ? 'Nothing here yet. Make one with New manual: describe it, import a schematic or paint it yourself.'
                : 'No builds match.'}
            </p>
          )}
          </>
          )}
          {phone && (
            <div className="mt-10 flex flex-col gap-2">
              <a href={LANDING_URL} target="_blank" rel="noopener" className="text-[12px] text-muted">
                About Cubelight
              </a>
              <Disclaimer />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

const ContinueCard: React.FC<{
  project: BuildProject;
  progress: ProjectProgressState;
  resuming: boolean;
  phone: boolean;
  onResume: () => void;
  onMaterials: () => void;
}> = ({ project, progress, resuming, phone, onResume, onMaterials }) => {
  const voxels = useMemo(() => project.buildVoxels(), [project]);
  const completed = useMemo(() => new Set(progress.completedSteps), [progress.completedSteps]);
  const step = project.steps.find((s) => s.id === progress.currentStepId) ?? project.steps[0];
  const stepBlocks = useMemo(() => voxels.filter((v) => v.stepId === step.id).length, [voxels, step.id]);
  const left = useMemo(() => voxels.filter((v) => !completed.has(v.stepId)).length, [voxels, completed]);
  const stepNo = step.stageNumber ?? step.id;
  return (
    <section
      aria-label={resuming ? 'Continue building' : 'Start here'}
      onClick={(e) => {
        // The whole card opens the build; its own buttons and links keep their jobs.
        if (!(e.target as HTMLElement).closest('button, a, input, label')) onResume();
      }}
      className="cl-press-card grid cursor-pointer overflow-hidden rounded-[14px] border border-line bg-panel transition-colors hover:border-[#3F3F46] md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
    >
      <IsoThumb project={project} width={phone ? 360 : 560} height={phone ? 200 : 280} className="h-[200px] border-b border-line md:h-[280px] md:border-b-0 md:border-r" />
      <div className="flex flex-col justify-center gap-3.5 p-5 md:p-7">
        <Eyebrow tone="now">{resuming ? 'Continue building' : 'Start here'}</Eyebrow>
        <h1 className="m-0 font-display text-[28px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[34px]">{project.title}</h1>
        <p className="m-0 text-[15px] text-muted">
          {resuming ? 'Next: ' : 'First: '}
          <span className="font-semibold text-ink">
            Step {stepNo} · {step.shortLabel}
          </span>{' '}
          · {stepBlocks.toLocaleString()} blocks
        </p>
        <StepSegmentsBar steps={project.steps} currentStepId={step.id} completedSteps={completed} />
        <p className="m-0 font-mono text-[12px] text-faint">
          {completed.size} / {project.steps.length} steps · {project.dimensionsLabel.replace(/ /g, ' ')} · {left.toLocaleString()} blocks left
        </p>
        <div className="mt-1 flex flex-wrap gap-2.5">
          <Button variant="primary" onClick={onResume}>
            {resuming ? `Resume step ${stepNo}` : 'Start step 1'}
          </Button>
          <Button onClick={onMaterials}>Materials for this step</Button>
        </div>
      </div>
    </section>
  );
};

const BuildCard: React.FC<{
  project: BuildProject;
  done: number;
  custom: boolean;
  editable: boolean;
  ai: boolean;
  onAi: () => void;
  onOpen: () => void;
  onEdit: () => void;
  onExport: () => void;
  packs: SavedPack[];
  /** A pack's id, or null for a new pack. */
  onAddToPack: (packId: string | null) => void;
  onReset: () => void;
  onDelete: () => void;
}> = ({ project, done, custom, editable, ai, onAi, onOpen, onEdit, onExport, packs, onAddToPack, onReset, onDelete }) => {
  const [menu, setMenu] = useState(false);
  const [packMenu, setPackMenu] = useState(false);
  useEffect(() => {
    if (!menu) setPackMenu(false);
  }, [menu]);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    const onDown = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [menu]);
  const pct = project.steps.length ? Math.round((done / project.steps.length) * 100) : 0;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[14px] border border-line bg-panel transition-colors hover:border-[#3F3F46]">
      <button type="button" onClick={onOpen} className="flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-now-light active:scale-[0.99] active:brightness-95">
        <IsoThumb project={project} width={300} height={206} className="h-[206px] w-full" />
        {done > 0 && (
          <div className="h-1 w-full bg-line">
            <div className="h-full bg-placed" style={{ width: `${pct}%` }} />
          </div>
        )}
        <div className="flex flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="m-0 font-display text-[18px] font-bold leading-[1.15] tracking-[-0.01em]">{project.title}</h3>
            <DifficultyPill difficulty={project.difficulty} />
          </div>
          <p className="m-0 font-mono text-[12px] text-faint">
            {project.dimensionsLabel.replace(/ × /g, '×')} · {project.steps.length} steps · {shortTime(project.estimatedTime)}
          </p>
        </div>
      </button>
      <div ref={menuRef} className="absolute right-2.5 top-2.5">
        <button
          type="button"
          aria-label={`More for ${project.title}`}
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
          className="grid h-8 w-8 place-items-center rounded-[8px] border border-line bg-panel/90 text-muted opacity-0 transition-opacity hover:text-ink focus:opacity-100 group-hover:opacity-100 aria-expanded:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {menu && (
          <div role="menu" className="absolute right-0 top-9 z-20 w-52 overflow-hidden rounded-[10px] border border-line bg-raised py-1 text-[14px] shadow-xl">
            {packMenu ? (
              <>
                <MenuItem onClick={() => setPackMenu(false)}>
                  <span className="flex items-center gap-1.5 text-muted">
                    <ChevronLeft className="h-4 w-4" /> Add to pack
                  </span>
                </MenuItem>
                {packs.map((pk) => (
                  <MenuItem key={pk.id} onClick={() => onAddToPack(pk.id)}>
                    <span className="block truncate">{pk.title}</span>
                  </MenuItem>
                ))}
                <MenuItem onClick={() => onAddToPack(null)}>
                  <span className="flex items-center gap-1.5 text-now-light">
                    <Plus className="h-4 w-4" /> New pack
                  </span>
                </MenuItem>
              </>
            ) : (
            <>
            {ai && <MenuItem onClick={onAi}>Change with AI</MenuItem>}
            {editable && <MenuItem onClick={onEdit}>Edit by hand</MenuItem>}
            <MenuItem onClick={onExport}>Export file</MenuItem>
            <MenuItem onClick={() => setPackMenu(true)}>
              <span className="flex items-center gap-1.5">
                <Layers className="h-4 w-4" /> Add to pack…
              </span>
            </MenuItem>
            {done > 0 && <MenuItem onClick={onReset}>Start over</MenuItem>}
            {custom && (
              <MenuItem onClick={onDelete} danger>
                Delete
              </MenuItem>
            )}
            </>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

const MenuItem: React.FC<{ onClick: () => void; children: React.ReactNode; danger?: boolean }> = ({ onClick, children, danger }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`block w-full px-3.5 py-2 text-left hover:bg-panel ${danger ? 'text-[#F87171]' : 'text-ink'}`}
  >
    {children}
  </button>
);

const DropCard: React.FC<{ onOpen: () => void; onDropFile: (f: File) => void }> = ({ onOpen, onDropFile }) => {
  const [over, setOver] = useState(false);
  return (
    <button
      type="button"
      onClick={onOpen}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onDropFile(f);
      }}
      className={`flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed p-6 text-center transition-colors ${
        over ? 'border-now bg-now/10' : 'border-[#3F3F46] hover:border-now/60'
      }`}
    >
      <Upload className="h-6 w-6 text-now" />
      <span className="font-display text-[18px] font-bold leading-[1.2]">Drop a file</span>
      <span className="text-[14px] text-muted">A Cubelight file from an AI assistant, or a .litematic, .schem, .nbt or .schematic</span>
    </button>
  );
};

/** A pack in the library: the Megabuild, its builds and how far along they are. */
/** A featured collection: its picture, and its packs in the order to build them. */
const FeaturedCard: React.FC<{ collection: FeaturedCollection; phone: boolean; onOpenFile: (file: File) => void }> = ({ collection, phone, onOpenFile }) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const open = async (file: string) => {
    setError(null);
    setLoading(file);
    try {
      onOpenFile(await fetchFeaturedPack(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That pack couldn’t be loaded.');
    } finally {
      setLoading(null);
    }
  };
  const blocks = collection.packs.reduce((a, p) => a + p.blocks, 0);
  const builds = collection.packs.reduce((a, p) => a + p.builds, 0);
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[14px] border border-line bg-panel xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
      <img
        src={collection.image}
        alt={`${collection.title}, all ${collection.packs.length} packs built together`}
        width={phone ? 360 : 560}
        height={phone ? 220 : 340}
        loading="lazy"
        className="h-[220px] w-full border-b border-line bg-bedrock object-cover md:h-[320px] xl:h-full xl:min-h-[360px] xl:border-b-0 xl:border-r"
      />
      <div className="flex flex-col gap-3 p-5 md:p-7">
        <Eyebrow tone="now">
          Featured · {collection.packs.length} packs · {builds} builds
        </Eyebrow>
        <h3 className="m-0 font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[30px]">{collection.title}</h3>
        <p className="m-0 text-[14px] text-muted">{collection.tagline}</p>
        <p className="m-0 text-[13px] text-faint">{collection.note}</p>
        <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
          {collection.packs.map((p, i) => (
            <li key={p.file} className="flex items-center gap-3 rounded-[10px] border border-line bg-bedrock px-3 py-2">
              <span className="w-5 shrink-0 font-mono text-[12px] text-faint">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-semibold leading-[1.3]">{p.title}</span>
                <span className="block truncate text-[12px] text-muted">{p.blurb}</span>
              </span>
              {!phone && <span className="shrink-0 font-mono text-[11px] text-faint">{p.blocks.toLocaleString()} blocks</span>}
              <Button size="sm" variant={i === 0 ? 'primary' : 'secondary'} disabled={loading !== null} onClick={() => void open(p.file)} aria-label={`Open ${p.title}`}>
                {loading === p.file ? 'Loading…' : 'Open'}
              </Button>
            </li>
          ))}
        </ol>
        <p className="m-0 font-mono text-[12px] text-faint">{blocks.toLocaleString()} blocks in all</p>
        {error && (
          <p role="alert" className="m-0 rounded-[10px] border border-[#F87171]/40 bg-[#F87171]/10 px-3 py-2 text-[13px] text-[#FCA5A5]">
            {error}
          </p>
        )}
      </div>
    </article>
  );
};

const PackCard: React.FC<{ pack: SavedPack; store: CubelightStore; phone: boolean; go: (r: Route) => void }> = ({ pack, store, phone, go }) => {
  const entries = useMemo(() => packEntries(pack, store.getProject), [pack, store.getProject]);
  const sig = pack.items.map((i) => `${i.projectId}@${i.at.join(',')}/${i.turn}`).join(';');
  const mega = useMemo(() => megabuildProject(`${pack.id}-${sig}`, pack.title, packMembers(entries)), [pack.id, pack.title, sig, entries]);
  const progress = entries.map(({ project }) => {
    const p = store.getProgress(project.id);
    return { project, done: project.steps.filter((s) => p.completedSteps.includes(s.id)).length, total: project.steps.length };
  });
  const done = progress.reduce((a, p) => a + p.done, 0);
  const total = progress.reduce((a, p) => a + p.total, 0);
  const next = progress.find((p) => p.done < p.total);
  const voxels = useMemo(() => mega.buildVoxels(), [mega]);
  const b = bounds(voxels);
  const openPack = () => go({ name: 'pack', packId: pack.id });
  return (
    <article
      onClick={(e) => !(e.target as HTMLElement).closest('button, a') && openPack()}
      className="cl-press-card grid cursor-pointer overflow-hidden rounded-[14px] border border-line bg-panel transition-colors hover:border-[#3F3F46] md:grid-cols-[minmax(0,560px)_minmax(0,1fr)]"
    >
      {entries.length > 0 ? (
        <IsoThumb project={mega} width={phone ? 360 : 560} height={phone ? 200 : 300} className="h-[200px] border-b border-line md:h-[300px] md:border-b-0 md:border-r" />
      ) : (
        <div className="grid h-[200px] place-items-center border-b border-line text-[14px] text-faint md:h-[300px] md:border-b-0 md:border-r">No builds yet</div>
      )}
      <div className="flex flex-col justify-center gap-3 p-5 md:p-7">
        <Eyebrow tone="now">
          Pack · {entries.length} build{entries.length === 1 ? '' : 's'}
        </Eyebrow>
        <h3 className="m-0 font-display text-[26px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[30px]">{pack.title}</h3>
        {pack.tagline && <p className="m-0 text-[14px] text-muted">{pack.tagline}</p>}
        {entries.length > 0 && (
          <p className="m-0 font-mono text-[12px] text-faint">
            Megabuild {b.x2 - b.x1 + 1} × {b.z2 - b.z1 + 1} × {b.y2 - b.y1 + 1} · {voxels.length.toLocaleString()} blocks · {done} of {total} steps done
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {progress.slice(0, 8).map(({ project, done: d, total: t }) => (
            <span key={project.id} className="inline-flex items-center gap-1.5 rounded-[8px] border border-line bg-bedrock px-2 py-1 text-[12px]">
              <span className="max-w-[180px] truncate">{project.shortTitle}</span>
              <span className={`font-mono text-[11px] ${d === t && t > 0 ? 'text-placed' : 'text-faint'}`}>
                {d} / {t}
              </span>
            </span>
          ))}
          {progress.length > 8 && <span className="px-1 py-1 text-[12px] text-faint">and {progress.length - 8} more</span>}
        </div>
        <div className="mt-1 flex flex-wrap gap-2.5">
          <Button variant="primary" onClick={openPack}>
            Open pack
          </Button>
          {next && (
            <Button onClick={() => go({ name: 'build', projectId: next.project.id, packId: pack.id })}>
              Next: {next.project.shortTitle}, step {next.done + 1}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};
