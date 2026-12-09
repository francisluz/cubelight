import React from 'react';
import { DoorOpen, LocateFixed } from 'lucide-react';

export type CameraView = 'front' | 'side' | 'top' | 'inside';

/** A small iso cube with one face filled: which side of the build the camera looks at. */
const CubeFace: React.FC<{ face: 'front' | 'side' | 'top' }> = ({ face }) => {
  const top = '8,1.5 14.5,5.25 8,9 1.5,5.25';
  const left = '1.5,5.25 8,9 8,15.5 1.5,11.75';
  const right = '14.5,5.25 8,9 8,15.5 14.5,11.75';
  const filled = face === 'top' ? top : face === 'front' ? left : right;
  return (
    <svg width="16" height="16" viewBox="0 0 16 17" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
      <polygon points={filled} fill="currentColor" fillOpacity="0.85" />
      <polygon points={top} />
      <polygon points={left} />
      <polygon points={right} />
    </svg>
  );
};

const VIEW: Record<CameraView, { label: string; key?: string; icon: React.ReactNode }> = {
  front: { label: 'Front view', key: '1', icon: <CubeFace face="front" /> },
  side: { label: 'Side view', key: '2', icon: <CubeFace face="side" /> },
  top: { label: 'Top view', key: '3', icon: <CubeFace face="top" /> },
  inside: { label: 'Inside view', key: '4', icon: <DoorOpen className="h-4 w-4" /> },
};

/**
 * A tooltip that names a control and its key. Shows on hover (after a beat) and on keyboard focus.
 * `below` puts it under the control, for bars near the top of the screen.
 */
export const Tip: React.FC<{ label: string; keys?: string; below?: boolean | 'narrow'; children: React.ReactNode }> = ({
  label,
  keys,
  below = false,
  children,
}) => {
  const side =
    below === 'narrow'
      ? 'max-[1239px]:top-full max-[1239px]:mt-2 min-[1240px]:bottom-full min-[1240px]:mb-2'
      : below
        ? 'top-full mt-2'
        : 'bottom-full mb-2';
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-[8px] border border-line bg-raised px-2.5 py-1.5 text-[12px] font-medium text-ink opacity-0 shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-opacity group-hover/tip:opacity-100 group-hover/tip:delay-300 group-has-[:focus-visible]/tip:opacity-100 ${side}`}
      >
        {label}
        {keys && <kbd className="rounded-[4px] border border-line bg-bedrock px-1.5 font-mono text-[11px] text-muted">{keys}</kbd>}
      </span>
    </span>
  );
};

/** Recenter plus the camera views, as icons with tooltips (canvas: Focus mode). */
export const CameraBar: React.FC<{
  views: CameraView[];
  onSnap: (view: CameraView) => void;
  onRecenter: () => void;
  tipsBelow?: boolean | 'narrow';
  className?: string;
  style?: React.CSSProperties;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}> = ({ views, onSnap, onRecenter, tipsBelow = false, className = '', style, onMouseEnter, onMouseLeave }) => {
  const btn = 'grid h-8 w-8 place-items-center rounded-[7px] text-ink hover:bg-raised';
  return (
    <div
      role="group"
      aria-label="Camera"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={style}
      className={`flex items-center gap-0.5 rounded-[10px] border border-line bg-panel/95 p-1 backdrop-blur-sm ${className}`}
    >
      <Tip label="Recenter" keys="0" below={tipsBelow}>
        <button type="button" onClick={onRecenter} aria-label="Recenter" aria-keyshortcuts="0" data-key="0" className={btn}>
          <LocateFixed className="h-4 w-4" />
        </button>
      </Tip>
      <span className="mx-0.5 h-5 w-px bg-line" aria-hidden="true" />
      {views.map((v) => (
        <Tip key={v} label={VIEW[v].label} keys={VIEW[v].key} below={tipsBelow}>
          <button
            type="button"
            onClick={() => onSnap(v)}
            aria-label={VIEW[v].label}
            aria-keyshortcuts={VIEW[v].key}
            data-key={VIEW[v].key}
            className={btn}
          >
            {VIEW[v].icon}
          </button>
        </Tip>
      ))}
    </div>
  );
};
