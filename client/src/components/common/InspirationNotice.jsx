import { Info } from 'lucide-react';

/** Explains that the imagery shown is inspiration, not completed client work. */
export default function InspirationNotice({ children, className = '' }) {
  return (
    <p className={`flex items-start gap-3 border-l-2 border-gold bg-paper px-4 py-3 text-sm leading-relaxed text-stone ${className}`}>
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" />
      <span>
        {children ??
          'Images shown here are inspiration and sample layouts from stock photography, not completed Modern Interia projects. Our own project photographs will be added soon.'}
      </span>
    </p>
  );
}
