import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Previous / next pagination with a "Page x of y" label. Hidden when there is one page. */
export default function Pagination({ page, totalPages, onChange, disabled = false }) {
  if (totalPages <= 1) return null;
  const button =
    'flex min-h-11 items-center gap-2 border border-sand bg-white px-4 text-xs tracking-[0.16em] text-ink uppercase transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      <button type="button" onClick={() => onChange(page - 1)} disabled={disabled || page <= 1} className={button}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
      </button>
      <p className="text-sm text-stone" aria-live="polite">
        Page {page} of {totalPages}
      </p>
      <button type="button" onClick={() => onChange(page + 1)} disabled={disabled || page >= totalPages} className={button}>
        Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
