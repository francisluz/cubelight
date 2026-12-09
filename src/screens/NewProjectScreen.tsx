import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { TopBar } from '../components/shell/TopBar';
import { LoadingScreen } from '../components/brand/LoadingScreen';
import { Button, Eyebrow } from '../components/ui';
import { describeBuild, SIZES, STYLES, type AiProject, type SizeChoice } from '../lib/describe';
import { AllowanceError, withAllowance } from '../lib/allowance';
import { AllowanceNote, OutOfAllowance } from '../components/AiKey';
import type { Route } from '../state/router';

const IDEAS = [
  { title: 'Starter house for night one', text: 'Oak and cobblestone, a bed, a chest and a furnace inside.' },
  { title: 'Wizard tower', text: 'Round stone tower, purple roof, a library on the top floor.' },
  { title: 'Farm with a barn', text: 'Red barn, wheat fields, a fenced pen for animals.' },
  { title: 'Beach lighthouse', text: 'Red and white stripes, a keeper’s cottage, a small pier.' },
];

interface NewProjectScreenProps {
  go: (r: Route) => void;
  onCreated: (p: AiProject) => void;
  signedIn: boolean;
  onEntry: boolean;
  phone: boolean;
}

/** "What do you want to build?": Describe it (AI), Import a schematic, or a Blank plot. */
export const NewProjectScreen: React.FC<NewProjectScreenProps> = ({ go, onCreated, signedIn, onEntry, phone }) => {
  const [idea, setIdea] = useState('');
  const [size, setSize] = useState<SizeChoice>('small');
  const [style, setStyle] = useState<string | undefined>();
  const [survival, setSurvival] = useState(true);
  const [bothEditions, setBothEditions] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outOfAllowance, setOutOfAllowance] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !status && !document.querySelector('[role="dialog"]')) go({ name: 'library' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, status]);

  const build = async () => {
    if (idea.trim().length < 8) {
      setError('Say a little more about what you want to build.');
      return;
    }
    setError(null);
    setOutOfAllowance(false);
    setStatus('Planning the shapes…');
    try {
      const project = await withAllowance(() => describeBuild({ idea: idea.trim(), size, style, survival, bothEditions }, setStatus));
      onCreated(project);
    } catch (err) {
      setOutOfAllowance(err instanceof AllowanceError);
      setError(err instanceof Error ? err.message : "The build couldn't be made. Try again.");
    } finally {
      setStatus(null);
    }
  };

  if (status) return <LoadingScreen fullscreen status={status} showTip />;

  const choice = (on: boolean) => (on ? 'border-now bg-now/10 text-now-light' : 'border-line bg-panel text-ink hover:border-[#3F3F46]');

  return (
    <div className="flex min-h-dvh flex-col bg-bedrock text-ink">
      <TopBar
        onHome={() => go({ name: 'library' })}
        crumbs={phone ? [] : [{ label: 'Library', onClick: () => go({ name: 'library' }) }, { label: 'New manual' }]}
        right={
          <button type="button" onClick={() => go({ name: 'library' })} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-[9px] border border-line text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        }
      />
      <div className="flex flex-1 flex-col gap-10 px-4 py-8 md:flex-row md:px-14">
        <main className="flex min-w-0 max-w-[956px] flex-1 flex-col">
          <h1 className="m-0 font-display text-[34px] font-bold tracking-[-0.03em] md:text-[40px]">What do you want to build?</h1>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <div aria-current="true" className="rounded-[14px] border-2 border-now bg-now/[0.08] px-4 py-4">
              <div className="flex items-center gap-2">
                <span className="font-display text-[18px] font-bold">Describe it</span>
                <span className="rounded-[4px] bg-now px-1.5 font-mono text-[11px] font-semibold text-[#1A1206]">AI</span>
              </div>
              <p className="m-0 mt-1.5 text-[14px] leading-[1.45] text-muted">Say what you imagine. You get a build, steps and a block list.</p>
            </div>
            <button type="button" onClick={() => go({ name: 'import' })} className="rounded-[14px] border border-line bg-panel px-4 py-4 text-left hover:border-[#3F3F46]">
              <span className="font-display text-[18px] font-bold">Import a file</span>
              <p className="m-0 mt-1.5 text-[14px] leading-[1.45] text-muted">A Cubelight file from any AI assistant, or a schematic from any site.</p>
            </button>
            <button type="button" onClick={() => go({ name: 'edit' })} className="rounded-[14px] border border-line bg-panel px-4 py-4 text-left hover:border-[#3F3F46]">
              <span className="font-display text-[18px] font-bold">Blank plot</span>
              <p className="m-0 mt-1.5 text-[14px] leading-[1.45] text-muted">Paint it layer by layer in the editor.</p>
            </button>
          </div>

          <label className="mt-7 flex flex-col gap-2 text-[14px] text-muted">
            Your idea
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              rows={4}
              maxLength={600}
              placeholder="A small cherry blossom tea house on stilts over a pond, a lantern on each corner and a curved roof. Easy enough to build with my eight-year-old."
              className="rounded-[14px] border border-line bg-panel px-4 py-3.5 text-[17px] leading-[1.5] text-ink placeholder:text-faint focus:border-now focus:outline-none"
            />
          </label>

          <div className="mt-5 grid grid-cols-[64px_1fr] items-center gap-x-4 gap-y-3.5 text-[14px]">
            <span className="text-muted">Size</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
              {(Object.keys(SIZES) as SizeChoice[]).map((s) => (
                <button key={s} type="button" role="radio" aria-checked={size === s} onClick={() => setSize(s)} className={`rounded-full border px-3.5 py-1.5 font-medium ${choice(size === s)}`}>
                  {SIZES[s].label}
                </button>
              ))}
            </div>
            <span className="text-muted">Style</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Style">
              {STYLES.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={style === s} onClick={() => setStyle((cur) => (cur === s ? undefined : s))} className={`rounded-full border px-3.5 py-1.5 font-medium ${choice(style === s)}`}>
                  {s}
                </button>
              ))}
            </div>
            <span className="text-muted">Blocks</span>
            <div className="flex flex-wrap gap-5">
              <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-ink">
                <input type="checkbox" className="cl-check" checked={survival} onChange={(e) => setSurvival(e.target.checked)} />
                Easy to get in survival
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-ink">
                <input type="checkbox" className="cl-check" checked={bothEditions} onChange={(e) => setBothEditions(e.target.checked)} />
                Works on Java and Bedrock
              </label>
            </div>
          </div>

          {outOfAllowance ? (
            <div className="mt-5 max-w-[620px]">
              <OutOfAllowance />
            </div>
          ) : (
            error && (
              <p role="alert" className="m-0 mt-5 text-[14px] text-[#FCA5A5]">
                {error}
              </p>
            )
          )}

          <div className="mt-auto flex flex-wrap items-center gap-4 pt-10">
            <Button variant="primary" size="lg" onClick={build}>
              Build it
            </Button>
            <span className="text-[14px] text-muted">Takes about a minute. You can change anything after, by asking or by hand.</span>
          </div>
          <AllowanceNote className="mt-3" />
        </main>

        <aside className="flex w-full shrink-0 flex-col gap-3 md:w-[340px]">
          <Eyebrow>Need an idea?</Eyebrow>
          {IDEAS.map((i) => (
            <button key={i.title} type="button" onClick={() => setIdea(`${i.title}. ${i.text}`)} className="rounded-[12px] border border-line bg-panel px-4 py-3 text-left hover:border-[#3F3F46]">
              <span className="block font-display text-[16px] font-bold">{i.title}</span>
              <span className="mt-0.5 block text-[13px] leading-[1.45] text-muted">{i.text}</span>
            </button>
          ))}
          <p className="m-0 mt-auto rounded-[12px] bg-panel px-4 py-3.5 text-[13px] leading-[1.55] text-muted">
            AI builds are small by design: up to about 4,000 blocks, so a family can finish one in an afternoon.
            {onEntry && !signedIn ? ' Sign in with Entry to keep them on every device.' : ''}
          </p>
        </aside>
      </div>
    </div>
  );
};
