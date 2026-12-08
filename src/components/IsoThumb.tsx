import React, { useEffect, useRef, useState } from 'react';
import type { BuildProject } from '../types/project';
import { renderIsoPreview } from '../utils/isoPreview';

interface IsoThumbProps {
  project: BuildProject;
  width: number;
  height: number;
  litStepId?: number;
  upToStepId?: number;
  className?: string;
}

/** A build's isometric picture, drawn once it scrolls into view. */
export const IsoThumb: React.FC<IsoThumbProps> = ({ project, width, height, litStepId, upToStepId, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [src, setSrc] = useState('');
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const draw = () => {
      const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      const run = () => {
        if (cancelled) return;
        const voxels = project.buildVoxels();
        setSrc(renderIsoPreview(`${project.id}:${voxels.length}`, voxels, { width, height, litStepId, upToStepId }));
      };
      if (idle) idle(run, { timeout: 150 });
      else window.setTimeout(run, 0);
    };
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        draw();
      }
    });
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [project, width, height, litStepId, upToStepId]);
  return (
    <div ref={ref} className={`dot-grid flex items-center justify-center overflow-hidden bg-bedrock ${className}`}>
      {src ? (
        <img src={src} alt={`${project.title}, isometric preview`} width={width} height={height} className="h-full w-full object-contain" />
      ) : (
        <span className="sr-only">Drawing preview…</span>
      )}
    </div>
  );
};
