import React from 'react';

/* Small building blocks shared by every screen, in the canvas tokens. */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'placed';

const BUTTON: Record<ButtonVariant, string> = {
  primary: 'bg-now text-[#1A1206] hover:bg-now-light font-semibold',
  secondary: 'border border-line bg-panel text-ink hover:border-[#3F3F46] font-medium',
  ghost: 'text-muted hover:text-ink hover:bg-raised font-medium',
  placed: 'border border-placed/40 bg-placed/10 text-placed hover:bg-placed/15 font-semibold',
};

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg' }
>(({ variant = 'secondary', size = 'md', className = '', type = 'button', ...rest }, ref) => {
  const sizing =
    size === 'sm' ? 'h-8 px-3 text-[13px] rounded-[8px]' : size === 'lg' ? 'h-12 px-5 text-[15px] rounded-[10px]' : 'h-10 px-4 text-[14px] rounded-[9px]';
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-now-light ${sizing} ${BUTTON[variant]} ${className}`}
      {...rest}
    />
  );
});
Button.displayName = 'Button';

/** Mono, spaced capitals: section labels like "PHASE 2" or "BLOCKS · 312". */
export const Eyebrow: React.FC<{ children: React.ReactNode; className?: string; tone?: 'faint' | 'now' }> = ({
  children,
  className = '',
  tone = 'faint',
}) => (
  <span
    className={`font-mono text-[11px] uppercase tracking-[0.12em] ${tone === 'now' ? 'text-now-light' : 'text-faint'} ${className}`}
  >
    {children}
  </span>
);

const DIFFICULTY_TONE: Record<string, string> = {
  Starter: 'text-placed border-placed/40',
  Intermediate: 'text-[#93C5FD] border-[#93C5FD]/40',
  Masterpiece: 'text-now-light border-now/40',
};

export const DifficultyPill: React.FC<{ difficulty: string }> = ({ difficulty }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
      DIFFICULTY_TONE[difficulty] ?? 'text-muted border-line'
    }`}
  >
    {difficulty}
  </span>
);

/** One block's swatch, drawn from the block's texture. */
export const Swatch: React.FC<{ src: string; size?: number; className?: string }> = ({ src, size = 22, className = '' }) =>
  src ? (
    <img src={src} alt="" width={size} height={size} className={`shrink-0 rounded-[4px] [image-rendering:pixelated] ${className}`} />
  ) : (
    <span style={{ width: size, height: size }} className={`shrink-0 rounded-[4px] bg-raised ${className}`} />
  );

/** Segmented control (Build | Materials | Layer grid, Blocks | Stacks | Shulkers…). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className = '',
  size = 'md',
}: {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="group" aria-label={label} className={`inline-flex items-center gap-0.5 rounded-[10px] border border-line bg-bedrock p-1 ${className}`}>
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-[7px] ${size === 'sm' ? 'px-3 py-1 text-[13px]' : 'px-3.5 py-1.5 text-[14px]'} transition-colors ${
            value === v ? 'bg-raised font-semibold text-ink' : 'font-medium text-muted hover:text-ink'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/** A thin progress bar: green = placed. */
export const ProgressBar: React.FC<{ value: number; className?: string; tone?: 'placed' | 'now' }> = ({
  value,
  className = '',
  tone = 'placed',
}) => (
  <div className={`h-1.5 overflow-hidden rounded-full bg-line ${className}`}>
    <div
      className={`h-full rounded-full transition-[width] duration-300 ${tone === 'placed' ? 'bg-placed' : 'bg-now'}`}
      style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
    />
  </div>
);
