import React, { useEffect, useMemo, useState } from 'react';
import { TopBar } from '../components/shell/TopBar';
import { LoadingScreen } from '../components/brand/LoadingScreen';
import { VoxelStage3D } from '../components/VoxelStage3D';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { IsoThumb } from '../components/IsoThumb';
import { Button, Eyebrow, Segmented } from '../components/ui';
import { VANILLA_BLOCKS } from '../data/blocks';
import { hydrateCustomProject } from '../data/projects';
import { changeBuild, projectAtVersion, retryStep, type AiProject } from '../lib/describe';
import { AllowanceError, withAllowance } from '../lib/allowance';
import { AllowanceNote, OutOfAllowance } from '../components/AiKey';
import type { Route } from '../state/router';
import type { BuildProject } from '../types/project';
import { shortTime } from './LibraryScreen';

interface AiResultScreenProps {
  raw: AiProject;
  project: BuildProject;
  go: (r: Route) => void;
  onSave: (p: AiProject) => void;
  phone: boolean;
}

/** The AI build: the result in 3D, its steps, versions, and "Change something". */
export const AiResultScreen: React.FC<AiResultScreenProps> = ({ raw, project, go, onSave, phone }) => {
  const [mode, setMode] = useState<'finished' | 'steps'>('finished');
  const [stepId, setStepId] = useState(project.steps[0]?.id ?? 1);
  const [request, setRequest] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outOfAllowance, setOutOfAllowance] = useState(false);
  const [retrying, setRetrying] = useState<{ step: number; status: string } | null>(null);
  const [retryError, setRetryError] = useState<{ step: number; message: string } | null>(null);

  /** Retrying a step that failed doesn't count against the daily allowance. */
  const retry = async (stepNo: number) => {
    if (retrying || status) return;
    setRetryError(null);
    setRetrying({ step: stepNo, status: 'Trying again…' });
    try {
      onSave(await retryStep(raw, stepNo, (s) => setRetrying({ step: stepNo, status: s })));
    } catch (err) {
      setRetryError({ step: stepNo, message: err instanceof Error ? err.message : 'Still no answer. Try again in a minute.' });
    } finally {
      setRetrying(null);
    }
  };

  const voxels = useMemo(() => project.buildVoxels(), [project]);
  const step = project.steps.find((s) => s.id === stepId) ?? project.steps[0];
  const current = raw.ai.versions[raw.ai.current];

  const stepInfo = useMemo(
    () =>
      project.steps.map((s) => {
        const vs = voxels.filter((v) => v.stepId === s.id);
        const counts = new Map<string, number>();
        for (const v of vs) counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
        const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
        return { step: s, blocks: vs.length, color: top ? VANILLA_BLOCKS[top]?.color ?? '#8B8B94' : '#3F3F46' };
      }),
    [project.steps, voxels]
  );

  const versionThumbs = useMemo(
    () => raw.ai.versions.map((_, i) => (i === raw.ai.current ? project : hydrateCustomProject(projectAtVersion(raw, i), 99))),
    [raw, project]
  );

  const xs = voxels.map((v) => v.x);
  const ys = voxels.map((v) => v.y);
  const zs = voxels.map((v) => v.z);
  const dims = voxels.length
    ? `${Math.max(...xs) - Math.min(...xs) + 1} × ${Math.max(...zs) - Math.min(...zs) + 1} × ${Math.max(...ys) - Math.min(...ys) + 1}`
    : '';

  const change = async (text: string) => {
    const req = text.trim();
    if (!req || status) return;
    setError(null);
    setOutOfAllowance(false);
    setStatus('Changing the plan…');
    try {
      const next = await withAllowance(() => changeBuild(raw, req, setStatus));
      onSave(next);
      setRequest('');
      setMode('finished');
    } catch (err) {
      setOutOfAllowance(err instanceof AllowanceError);
      setError(err instanceof Error ? err.message : "That change couldn't be made. Try again.");
    } finally {
      setStatus(null);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Escape' && tag !== 'INPUT' && !status && !document.querySelector('[role="dialog"]')) go({ name: 'library' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, status]);

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink md:h-dvh md:overflow-hidden">
      <TopBar
        onHome={() => go({ name: 'library' })}
        crumbs={
          phone
            ? []
            : [
                { label: 'Library', onClick: () => go({ name: 'library' }) },
                { label: 'New manual', onClick: () => go({ name: 'new' }) },
                { label: project.title },
              ]
        }
        right={
          <>
            <Button size="sm" className="h-9" onClick={() => go({ name: 'edit', projectId: raw.id })}>
              Edit by hand
            </Button>
            <Button variant="primary" size="sm" className="h-9" onClick={() => go({ name: 'build', projectId: raw.id })}>
              Start building
            </Button>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <main className="relative min-h-[420px] min-w-0 flex-1">
          {status ? (
            <LoadingScreen status={status} />
          ) : (
            <ErrorBoundary fallbackTitle="The 3D view couldn't start">
              <VoxelStage3D
                bare
                project={project}
                voxels={voxels}
                currentStep={step}
                currentStepBlocks={[]}
                completedSteps={new Set()}
                checkedSubSteps={new Set()}
                highlightedBlockId={null}
                theme="dark"
                viewMode={mode === 'finished' ? 'completed' : 'current-step'}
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
                onSelectStep={setStepId}
              />
            </ErrorBoundary>
          )}
          {!status && (
            <>
              <div className="pointer-events-none absolute left-4 top-4 rounded-[12px] border border-line bg-panel/90 px-4 py-3">
                <div className="font-display text-[22px] font-bold tracking-[-0.02em]">{project.title}</div>
                <div className="mt-0.5 font-mono text-[12px] text-faint">
                  {dims} · {voxels.length.toLocaleString()} blocks · {project.steps.length} steps · ~{shortTime(project.estimatedTime)}
                </div>
              </div>
              <div className="absolute bottom-4 left-4 flex items-end gap-2.5">
                <Eyebrow className="mb-3 hidden md:block">Versions</Eyebrow>
                {raw.ai.versions
                  .map((v, i) => ({ v, i }))
                  .reverse()
                  .slice(0, 4)
                  .map(({ v, i }) => (
                    <button
                      key={v.createdAt}
                      type="button"
                      aria-pressed={i === raw.ai.current}
                      onClick={() => onSave(projectAtVersion(raw, i))}
                      className={`flex w-[110px] flex-col overflow-hidden rounded-[10px] border bg-panel ${i === raw.ai.current ? 'border-2 border-now' : 'border-line hover:border-[#3F3F46]'}`}
                    >
                      <IsoThumb project={versionThumbs[i]} width={110} height={60} className="h-[60px] w-full" />
                      <span className={`truncate px-2 py-1.5 text-[12px] ${i === raw.ai.current ? 'font-semibold text-now-light' : 'text-muted'}`}>
                        {i + 1} · {v.label}
                      </span>
                    </button>
                  ))}
              </div>
              <Segmented
                className="absolute bottom-4 right-4"
                size="sm"
                label="Show"
                value={mode}
                onChange={setMode}
                options={[
                  ['finished', 'Finished'],
                  ['steps', 'Step by step'],
                ]}
              />
            </>
          )}
        </main>

        <aside className={`flex shrink-0 flex-col border-line bg-panel ${phone ? 'border-t' : 'w-[400px] border-l'}`}>
          <div className="cl-scroll flex-1 overflow-y-auto">
            <div className="border-b border-line px-5 py-5">
              <Eyebrow>Your idea</Eyebrow>
              <p className="m-0 mt-2.5 text-[14px] leading-[1.55]">{raw.ai.idea}</p>
            </div>
            <div className="border-b border-line px-3 py-4">
              <Eyebrow className="px-2">Steps</Eyebrow>
              <ol className="m-0 mt-2 list-none p-0">
                {(current?.plan.steps ?? []).map((ps, i) => {
                  const info = stepInfo.find((x) => x.step.id === ps.step);
                  if (!info) {
                    // A step with no blocks yet: its shapes couldn't be made.
                    return (
                      <li key={ps.step} className="flex items-center gap-3 rounded-[8px] px-2 py-2">
                        <span className="w-4 font-mono text-[12px] text-faint">{i + 1}</span>
                        <span className="h-3 w-3 shrink-0 rounded-[3px] border border-dashed border-[#52525B]" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] text-muted">{ps.name}</span>
                          <span className="block text-[12px] text-faint">
                            {retrying?.step === ps.step ? retrying.status : retryError?.step === ps.step ? retryError.message : 'No blocks yet: the AI didn’t answer in time.'}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={!!retrying || !!status}
                          onClick={() => retry(ps.step)}
                          className="shrink-0 rounded-[7px] border border-line px-2.5 py-1 text-[12px] text-muted hover:border-now/60 hover:text-ink disabled:opacity-50"
                        >
                          Build this step with AI
                        </button>
                      </li>
                    );
                  }
                  const { step: s, blocks, color } = info;
                  const on = mode === 'steps' && s.id === step.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('steps');
                          setStepId(s.id);
                        }}
                        className={`flex w-full items-center gap-3 rounded-[8px] px-2 py-2 text-left ${on ? 'bg-now/15' : 'hover:bg-raised'}`}
                      >
                        <span className={`w-4 font-mono text-[12px] ${on ? 'text-now-light' : 'text-faint'}`}>{i + 1}</span>
                        <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: color }} />
                        <span className={`min-w-0 flex-1 truncate text-[14px] ${on ? 'font-semibold text-now-light' : ''}`}>{s.shortLabel}</span>
                        <span className="font-mono text-[12px] text-faint">{blocks}</span>
                      </button>
                      {ps.failed === 'text' && (
                        <div className="flex items-center gap-2 pb-1.5 pl-9 pr-2">
                          <span className="min-w-0 flex-1 text-[12px] text-faint">
                            {retrying?.step === ps.step ? retrying.status : retryError?.step === ps.step ? retryError.message : 'Plain step text for now.'}
                          </span>
                          <button
                            type="button"
                            disabled={!!retrying || !!status}
                            onClick={() => retry(ps.step)}
                            className="shrink-0 rounded-[7px] border border-line px-2.5 py-1 text-[12px] text-muted hover:border-now/60 hover:text-ink disabled:opacity-50"
                          >
                            Write this step with AI
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
              {(current?.trimmed ?? 0) > 0 && (
                <p className="m-0 mt-2 px-2 text-[12px] text-now-light">
                  The plan came to more than 4,000 blocks, so the last {current!.trimmed!.toLocaleString()} were left out.
                </p>
              )}
            </div>
            <div className="px-5 py-4">
              <Eyebrow>Change something</Eyebrow>
              <div className="mt-3 flex flex-wrap gap-2">
                {(current?.plan.suggestions ?? []).slice(0, 4).map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    disabled={!!status}
                    onClick={() => change(sug)}
                    className="rounded-full border border-line bg-raised px-3 py-1.5 text-[13px] hover:border-now/60 disabled:opacity-50"
                  >
                    {sug}
                  </button>
                ))}
              </div>
              {outOfAllowance ? (
                <div className="mt-3">
                  <OutOfAllowance />
                </div>
              ) : (
                error && (
                  <p role="alert" className="m-0 mt-3 text-[13px] text-[#FCA5A5]">
                    {error}
                  </p>
                )
              )}
            </div>
          </div>
          <form
            className="border-t border-line p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void change(request);
            }}
          >
            <div className="flex items-center gap-2 rounded-[12px] border border-line bg-bedrock p-1.5 pl-3.5 focus-within:border-now">
              <input
                value={request}
                onChange={(e) => setRequest(e.target.value)}
                placeholder="Make the pond bigger and add lily pads"
                aria-label="What to change"
                maxLength={300}
                className="min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-faint focus:outline-none"
              />
              <Button type="submit" variant="primary" size="sm" className="h-9" disabled={!request.trim() || !!status}>
                Change
              </Button>
            </div>
            <p className="m-0 mt-2 text-[12px] text-faint">Each change makes a new version; the old ones stay.</p>
            <AllowanceNote className="mt-1.5 text-[12px]" />
          </form>
        </aside>
      </div>
    </div>
  );
};
