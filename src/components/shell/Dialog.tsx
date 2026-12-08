import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
}

/** A modal that closes on Escape, on the backdrop and on its close button, and returns focus when it closes. */
export const Dialog: React.FC<DialogProps> = ({ open, onClose, title, children, footer, width = 460 }) => {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Stop the page's own Escape (leave the page, exit focus) from also running.
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    const t = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>('input, textarea, button:not([data-close]), a[href]');
      (first ?? panelRef.current)?.focus();
    }, 0);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.clearTimeout(t);
      before?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4" onMouseDown={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{ maxWidth: width }}
        className="w-full rounded-[14px] border border-line bg-panel text-ink shadow-2xl outline-none"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="m-0 font-display text-[20px] font-bold tracking-[-0.02em]">{title}</h2>
          <button type="button" data-close onClick={onClose} aria-label="Close" className="rounded-md p-1 text-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
};
