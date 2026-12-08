import React, { useEffect, useRef, useState } from 'react';
import type { EntrySyncState } from '../../state/entrySync';
import { Button } from '../ui';

/** Sign in with Entry (to keep builds on every device), or who's signed in and whether it's synced. */
export const AccountButton: React.FC<{ sync: EntrySyncState; compact?: boolean }> = ({ sync, compact }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  if (!sync.onEntry || sync.status === 'starting') return null;
  if (!sync.visitor?.signedIn) {
    return (
      <Button size="sm" className="h-9" onClick={sync.signIn} title="Keep your builds and progress on every device">
        {compact ? 'Sign in' : 'Sign in to sync'}
      </Button>
    );
  }
  const dot = sync.status === 'error' ? 'bg-[#F87171]' : sync.status === 'syncing' ? 'bg-now' : 'bg-placed';
  const label = sync.status === 'error' ? "Couldn't sync" : sync.status === 'syncing' ? 'Syncing…' : 'Synced';
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-[9px] border border-line bg-panel px-3 text-[13px] text-ink hover:border-[#3F3F46]"
      >
        <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />
        <span className="max-w-[140px] truncate">{compact ? label : sync.visitor.name ?? 'Signed in'}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-40 w-60 rounded-[10px] border border-line bg-raised p-3 text-[13px] shadow-xl">
          <p className="m-0 text-ink">{sync.visitor.name ? `Signed in as ${sync.visitor.name}` : 'Signed in with Entry'}</p>
          <p className="m-0 mt-1 text-muted">{label}: your builds, progress and gathered blocks follow you to every device you sign in on.</p>
          <Button size="sm" className="mt-3 w-full" onClick={() => void sync.signOut().then(() => setOpen(false))}>
            Sign out
          </Button>
        </div>
      )}
    </div>
  );
};
