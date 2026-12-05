import { AlertTriangle } from 'lucide-react';
import { useRef } from 'react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';

/**
 * Confirmation dialog for destructive actions (role="alertdialog").
 * Focus starts on Cancel (the safe choice); Escape and the backdrop cancel too,
 * except while the action is running.
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = 'Delete',
  busyLabel = 'Deleting…',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const panelRef = useRef(null);
  useBodyScrollLock(open);
  useFocusTrap(panelRef, open, () => !busy && onCancel());

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => !busy && onCancel()}
        className="absolute inset-0 h-full w-full cursor-default bg-ink/55"
      />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        className="relative w-full max-w-md animate-fade-up border border-sand bg-white p-6 shadow-2xl [animation-duration:250ms] sm:p-8"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="font-display text-2xl leading-tight font-medium">
              {title}
            </h2>
            <div id="confirm-body" className="mt-3 text-sm leading-relaxed text-stone">
              {children}
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" data-autofocus onClick={onCancel} disabled={busy} className="btn-outline min-h-11 px-6">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="btn min-h-11 bg-red-700 px-6 text-white hover:bg-red-800"
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
