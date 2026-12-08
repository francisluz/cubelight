import React from 'react';
import { AMBER, GRAPHITE, GRAPHITE_CUBES, LIT_CUBE } from './CubelightMark';

// Drop order from the Loading board: the lit block lands last.
const DELAYS = [0, 0.75, 0.18, 0.36, 0.93, 1.11, 0.54];
const SEGMENT_DELAYS = [0, 0.18, 0.36, 0.54, 0.75, 0.93, 1.11, 1.45];

interface LoadingScreenProps {
  status?: string;
  /** Fill the viewport (boot, long AI waits) or just the parent box. */
  fullscreen?: boolean;
  showTip?: boolean;
}

/**
 * The animated loading screen from the Loading board: blocks drop into the
 * 2×2×2 mark and the amber one lands last. The animation stops under
 * prefers-reduced-motion (see .cl-c in index.css).
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  status = 'Laying the foundation…',
  fullscreen = false,
  showTip = false,
}) => (
  <div
    className={`${
      fullscreen ? 'fixed inset-0 z-[90]' : 'relative w-full h-full min-h-[320px]'
    } flex flex-col items-center justify-center gap-7 bg-bedrock dot-grid text-ink`}
  >
    <svg width="112" height="130" viewBox="0 -10 34.64 50" aria-hidden="true" style={{ overflow: 'visible' }}>
      {GRAPHITE_CUBES.map(([t, l, r], i) => (
        <g key={i} className="cl-c" style={{ animationDelay: `${DELAYS[i]}s` }}>
          <polygon points={t} fill={GRAPHITE.top} />
          <polygon points={l} fill={GRAPHITE.left} />
          <polygon points={r} fill={GRAPHITE.right} />
        </g>
      ))}
      <g className="cl-amber" style={{ animationDelay: '1.45s, 0s' }}>
        <polygon points={LIT_CUBE.top} fill={AMBER.top} />
        <polygon points={LIT_CUBE.left} fill={AMBER.left} />
        <polygon points={LIT_CUBE.right} fill={AMBER.right} />
      </g>
    </svg>
    <div className="flex flex-col items-center gap-3">
      <span className="font-display font-bold text-[34px] tracking-[-0.03em]">Cubelight</span>
      <div className="flex gap-1" aria-hidden="true">
        {SEGMENT_DELAYS.map((d) => (
          <span key={d} className="cl-seg" style={{ animationDelay: `${d}s` }} />
        ))}
      </div>
      <span role="status" className="font-mono text-[13px] text-muted">
        {status}
      </span>
    </div>
    {showTip && (
      <p className="absolute bottom-10 m-0 px-6 text-center text-[13px] text-faint">
        Tip: press{' '}
        <kbd className="font-mono text-[#D4D4D8] border border-[#3F3F46] rounded px-1.5 py-px">F</kbd> on any
        build for Focus mode, made for a screen next to the game.
      </p>
    )}
  </div>
);
