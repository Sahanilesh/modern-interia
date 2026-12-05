/**
 * Consistent section header: eyebrow label, heading and optional intro text.
 * `tone="dark"` is for use on dark (ink) backgrounds.
 */
export default function SectionHeading({
  eyebrow,
  title,
  intro,
  as: Heading = 'h2',
  align = 'left',
  tone = 'light',
  size = 'lg',
  className = '',
}) {
  const centered = align === 'center';
  const dark = tone === 'dark';

  return (
    <div className={`${centered ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      {eyebrow && (
        <p className={`eyebrow ${dark ? 'eyebrow-light' : ''} ${centered ? 'justify-center' : ''}`}>{eyebrow}</p>
      )}
      <Heading className={`${size === 'lg' ? 'heading-lg' : 'heading-md'} mt-5 ${dark ? 'text-ivory' : 'text-ink'}`}>
        {title}
      </Heading>
      {intro && <p className={`lead mt-6 ${dark ? 'text-ivory/70' : ''}`}>{intro}</p>}
    </div>
  );
}
