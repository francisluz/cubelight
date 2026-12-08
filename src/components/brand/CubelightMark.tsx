import React from 'react';

/**
 * Cubelight mark A, "next block": a 2×2×2 isometric build with the front-top
 * block lit amber, the same highlight the 3D stage uses for the current step.
 * Polygons are the approved ones from the Brand board (viewBox 34.64 × 40).
 */

type Face = [string, string];

// Seven graphite cubes, back to front, then the lit one. Each: top, left, right.
const GRAPHITE_CUBES: [string, string, string][] = [
  ['17.32,10 25.98,15 17.32,20 8.66,15', '8.66,25 17.32,30 17.32,20 8.66,15', '25.98,25 17.32,30 17.32,20 25.98,15'],
  ['17.32,0 25.98,5 17.32,10 8.66,5', '8.66,15 17.32,20 17.32,10 8.66,5', '25.98,15 17.32,20 17.32,10 25.98,5'],
  ['25.98,15 34.64,20 25.98,25 17.32,20', '17.32,30 25.98,35 25.98,25 17.32,20', '34.64,30 25.98,35 25.98,25 34.64,20'],
  ['8.66,15 17.32,20 8.66,25 0,20', '0,30 8.66,35 8.66,25 0,20', '17.32,30 8.66,35 8.66,25 17.32,20'],
  ['25.98,5 34.64,10 25.98,15 17.32,10', '17.32,20 25.98,25 25.98,15 17.32,10', '34.64,20 25.98,25 25.98,15 34.64,10'],
  ['8.66,5 17.32,10 8.66,15 0,10', '0,20 8.66,25 8.66,15 0,10', '17.32,20 8.66,25 8.66,15 17.32,10'],
  ['17.32,20 25.98,25 17.32,30 8.66,25', '8.66,35 17.32,40 17.32,30 8.66,25', '25.98,35 17.32,40 17.32,30 25.98,25'],
];

export const LIT_CUBE = {
  top: '17.32,10 25.98,15 17.32,20 8.66,15',
  left: '8.66,25 17.32,30 17.32,20 8.66,15',
  right: '25.98,25 17.32,30 17.32,20 25.98,15',
};

export const GRAPHITE = { top: '#5A5A63', left: '#3F3F46', right: '#2A2A30' } as const;
export const AMBER = { top: '#FCD34D', left: '#F59E0B', right: '#B45309' } as const;

export { GRAPHITE_CUBES };

interface MarkProps {
  size?: number;
  className?: string;
  title?: string;
}

/** The full 2×2×2 mark, for 32 px and up. */
export const CubelightMark: React.FC<MarkProps> = ({ size = 32, className, title }) => (
  <svg
    width={(size * 34.64) / 40}
    height={size}
    viewBox="0 0 34.64 40"
    className={className}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
  >
    {GRAPHITE_CUBES.map(([t, l, r], i) => (
      <g key={i}>
        <polygon points={t} fill={GRAPHITE.top} />
        <polygon points={l} fill={GRAPHITE.left} />
        <polygon points={r} fill={GRAPHITE.right} />
      </g>
    ))}
    <polygon points={LIT_CUBE.top} fill={AMBER.top} />
    <polygon points={LIT_CUBE.left} fill={AMBER.left} />
    <polygon points={LIT_CUBE.right} fill={AMBER.right} />
  </svg>
);

/** The flattened hexagon with one lit corner, for 16–31 px (top bar, favicon). */
export const CubelightMarkSmall: React.FC<MarkProps> = ({ size = 20, className, title }) => {
  const faces: Face[] = [
    ['17.32,0 34.64,10 17.32,20 0,10', GRAPHITE.top],
    ['34.64,10 34.64,30 17.32,40 17.32,20', GRAPHITE.right],
  ];
  return (
    <svg
      width={(size * 34.64) / 40}
      height={size}
      viewBox="0 0 34.64 40"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <polygon points="17.32,0 34.64,10 34.64,30 17.32,40 0,30 0,10" fill={GRAPHITE.left} />
      {size >= 24 && faces.map(([p, c]) => <polygon key={p} points={p} fill={c} />)}
      <polygon points={LIT_CUBE.top} fill={AMBER.top} />
      <polygon points={LIT_CUBE.left} fill={AMBER.left} />
      <polygon points={LIT_CUBE.right} fill={AMBER.right} />
    </svg>
  );
};

/** Mark plus wordmark, as on the Brand board. */
export const CubelightWordmark: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className = '',
}) => (
  <span className={`inline-flex items-center gap-2 ${className}`}>
    <CubelightMarkSmall size={Math.round(size * 1.25)} />
    <span
      className="font-display font-bold tracking-[-0.03em] text-[#F4F4F5]"
      style={{ fontSize: size }}
    >
      Cubelight
    </span>
  </span>
);
