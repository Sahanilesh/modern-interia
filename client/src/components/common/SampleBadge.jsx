/**
 * Clear label shown on every placeholder image so demo content is never
 * mistaken for a completed Modern Interia project.
 */
export default function SampleBadge({ label = 'Inspiration', className = '' }) {
  return (
    <span
      className={`inline-flex items-center bg-ivory/95 px-2.5 py-1 text-[0.62rem] font-medium tracking-[0.2em] text-ink uppercase shadow-sm backdrop-blur ${className}`}
    >
      {label}
    </span>
  );
}
