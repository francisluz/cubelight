import React from 'react';
import { CubelightMarkSmall } from '../brand/CubelightMark';

export interface Crumb {
  label: string;
  onClick?: () => void;
}

interface TopBarProps {
  crumbs?: Crumb[];
  /** Show the wordmark (Library) instead of breadcrumbs. */
  wordmark?: boolean;
  onHome: () => void;
  center?: React.ReactNode;
  /** Held in the exact middle of the bar (the view tabs), whatever the sides hold. */
  middle?: React.ReactNode;
  right?: React.ReactNode;
  after?: React.ReactNode;
}

/** The workshop top bar: mark, breadcrumb, tabs, actions. 56 px, Panel on Bedrock. */
export const TopBar: React.FC<TopBarProps> = ({ crumbs = [], wordmark, onHome, center, middle, right, after }) => (
  <header
    className={`cl-titlebar no-print sticky top-0 z-30 h-14 shrink-0 items-center gap-4 border-b border-line bg-bedrock ${
      middle ? 'grid grid-cols-[minmax(0,1fr)_auto_minmax(max-content,1fr)]' : 'flex'
    }`}
  >
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        onClick={onHome}
        className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-now-light"
        aria-label="Cubelight library"
      >
        <CubelightMarkSmall size={26} />
        {wordmark && <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-ink">Cubelight</span>}
      </button>
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[15px]">
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <React.Fragment key={`${c.label}-${i}`}>
                {i > 0 && <span className="text-faint" aria-hidden="true">/</span>}
                {c.onClick && !last ? (
                  <button type="button" onClick={c.onClick} className="shrink-0 text-muted hover:text-ink">
                    {c.label}
                  </button>
                ) : (
                  <span className={`truncate ${last ? 'font-semibold text-ink' : 'text-muted'}`} aria-current={last ? 'page' : undefined}>
                    {c.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}
      {after}
    </div>
    {middle ? (
      // The bar's padding makes room for desktop window controls on one side;
      // shift back by half the difference so the tabs sit in the window's true middle.
      <div className="flex items-center justify-center" style={{ translate: 'calc((var(--cl-tb-right) - var(--cl-tb-left)) / 2) 0' }}>
        {middle}
      </div>
    ) : (
      <div className="flex min-w-0 flex-1 items-center">{center}</div>
    )}
    <div className="flex shrink-0 items-center justify-end gap-2">{right}</div>
  </header>
);
