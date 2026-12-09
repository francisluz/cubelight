import React, { useEffect } from 'react';
import { Check } from 'lucide-react';

export interface StepToastState {
  id: number;
  text: string;
  onUndo?: () => void;
}

/** A short green note after a step changes, with Undo. Gone after 3 seconds. */
export const StepToast: React.FC<{ toast: StepToastState | null; onClose: () => void; className?: string; style?: React.CSSProperties }> = ({
  toast,
  onClose,
  className = '',
  style,
}) => {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(t);
  }, [toast, onClose]);
  return (
    <div role="status" aria-live="polite" className={`pointer-events-none fixed left-1/2 z-[60] -translate-x-1/2 ${className}`} style={style}>
      {toast && (
        <div
          key={toast.id}
          className="cl-toast-in pointer-events-auto flex h-11 w-[min(420px,calc(100vw-32px))] items-center gap-2.5 rounded-[12px] border border-placed/40 bg-[#12241A] pl-3.5 pr-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
        >
          <Check className="h-[18px] w-[18px] shrink-0 text-placed" strokeWidth={2.6} />
          <span className="min-w-0 flex-1 truncate text-[14px] text-[#BBF7D0]">{toast.text}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onClose();
              }}
              className="h-8 shrink-0 rounded-[8px] px-3 text-[14px] font-semibold text-placed hover:bg-placed/10"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/** A light buzz where the phone allows it (Android; iOS Safari has none). */
export function buzz(ms = 10) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not allowed here */
  }
}
