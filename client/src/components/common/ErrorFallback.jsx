import { AlertTriangle, RotateCcw } from 'lucide-react';

/**
 * Reusable error/fallback message.
 * Pass onRetry to show a "Try again" button.
 */
export default function ErrorFallback({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  onRetry,
  className = '',
}) {
  return (
    <div role="alert" className={`mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-16 text-center ${className}`}>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/10 text-gold">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="text-sm leading-relaxed text-stone">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-primary mt-2">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}
