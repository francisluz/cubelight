import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Dialog } from './shell/Dialog';
import { Button } from './ui';
import { AI_DAILY_ALLOWANCE, useAllowance } from '../lib/allowance';
import { getOwnKey, GET_KEY_URL, maskKey, openKeyDialog, removeOwnKey, setOwnKey } from '../lib/ownKey';

/**
 * "Use your own Gemini key". A plain text field with its own masking: Entry
 * refuses apps with password fields, and the key isn't a sign-in anyway.
 */
export const AiKeyDialog: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(false);
  const [saved, setSaved] = useState<string | null>(() => getOwnKey());
  const { left, owner } = useAllowance();

  useEffect(() => {
    if (open) {
      setSaved(getOwnKey());
      setValue('');
      setShown(false);
    }
  }, [open]);

  const save = () => {
    if (value.trim().length < 20) return;
    setOwnKey(value);
    setSaved(getOwnKey());
    setValue('');
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="AI settings"
      width={520}
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="flex flex-col gap-4 text-[14px] leading-[1.55] text-muted">
        {owner ? (
          <p className="m-0 rounded-[12px] border border-placed/30 bg-placed/10 px-4 py-3 text-ink">
            You own Cubelight, so AI runs on the app’s key with no daily limit. Visitors get {AI_DAILY_ALLOWANCE} free AI builds a day.
          </p>
        ) : (
          <p className="m-0">
            Cubelight gives everyone {AI_DAILY_ALLOWANCE} free AI builds a day: writing a manual’s steps, Describe it and each Change
            something. {saved ? '' : `You have ${left} left today.`}
          </p>
        )}
        {(!owner || saved) && (
        <div className="rounded-[12px] border border-line bg-bedrock p-4">
          <h3 className="m-0 font-display text-[17px] font-bold text-ink">Use your own Gemini key</h3>
          <p className="m-0 mt-1.5">
            With your own key there’s no daily limit, and Google bills your key.{' '}
            <a href={GET_KEY_URL} target="_blank" rel="noreferrer noopener" className="text-now-light underline">
              Get a key from Google AI Studio
            </a>
            .
          </p>
          {saved ? (
            <div className="mt-3.5 flex items-center gap-3">
              <span className="flex-1 rounded-[9px] border border-line bg-panel px-3 py-2 font-mono text-[13px] text-ink">{maskKey(saved)}</span>
              <Button onClick={() => { removeOwnKey(); setSaved(null); }}>Remove key</Button>
            </div>
          ) : (
            <form
              className="mt-3.5 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <div className="relative min-w-0 flex-1">
                <input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-label="Your Gemini key"
                  placeholder="Paste your Gemini key"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-1p-ignore
                  data-lpignore="true"
                  style={shown ? undefined : ({ WebkitTextSecurity: 'disc' } as React.CSSProperties)}
                  className="h-10 w-full rounded-[9px] border border-line bg-panel pl-3 pr-10 font-mono text-[13px] text-ink placeholder:font-sans placeholder:text-faint focus:border-now focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShown((s) => !s)}
                  aria-label={shown ? 'Hide the key' : 'Show the key'}
                  className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center text-muted hover:text-ink"
                >
                  {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Button type="submit" variant="primary" disabled={value.trim().length < 20}>
                Save
              </Button>
            </form>
          )}
          <p className="m-0 mt-3 text-[13px] text-faint">
            Kept only in this browser, on this device. It isn’t saved to your Entry account, and it’s sent only to Google
            (generativelanguage.googleapis.com) when you use AI.
          </p>
          {owner && saved && (
            <p className="m-0 mt-2 text-[13px] text-now-light">
              While this key is saved, your AI calls use it instead of the app’s key. Remove it to use the app’s key.
            </p>
          )}
        </div>
        )}
      </div>
    </Dialog>
  );
};

/** "2 of 3 free AI builds left today · Use your own key", or "Using your own Gemini key". */
export const AllowanceNote: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { left, total, ownKey, owner } = useAllowance();
  // The owner has no daily limit: nothing to count.
  if (owner && !ownKey) return null;
  return (
    <p className={`m-0 text-[13px] text-muted ${className}`}>
      {ownKey ? (
        <>Using your own Gemini key · </>
      ) : (
        <>
          {left} of {total} free AI builds left today ·{' '}
        </>
      )}
      <button type="button" onClick={openKeyDialog} className="text-now-light underline-offset-2 hover:underline">
        {ownKey ? 'AI settings' : 'Use your own key'}
      </button>
    </p>
  );
};

/** The friendly "used today's free builds" message with a way to add a key. */
export const OutOfAllowance: React.FC = () => (
  <div role="alert" className="flex flex-col items-start gap-2.5 rounded-[12px] border border-now/40 bg-now/10 px-4 py-3.5 text-[14px] text-ink">
    <span>You’ve used today’s free AI builds. Come back tomorrow, or add your own Gemini key.</span>
    <Button size="sm" onClick={openKeyDialog}>
      Add your own key
    </Button>
  </div>
);
