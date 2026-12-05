/**
 * Reusable loading indicator.
 *   <Loader />                 inline spinner
 *   <Loader label="Saving" />  with text
 *   <Loader fullScreen />      centred over the whole viewport
 */
export default function Loader({ label = 'Loading', fullScreen = false, className = '' }) {
  const content = (
    <div role="status" aria-live="polite" className={`flex flex-col items-center gap-4 ${className}`}>
      <span className="relative flex h-10 w-10">
        <span className="absolute inset-0 rounded-full border border-gold/25" />
        <span className="absolute inset-0 animate-spin rounded-full border border-transparent border-t-gold" />
      </span>
      <span className="text-xs tracking-[0.3em] text-stone uppercase">{label}…</span>
    </div>
  );

  if (!fullScreen) return content;

  return <div className="flex min-h-[60vh] w-full items-center justify-center">{content}</div>;
}
