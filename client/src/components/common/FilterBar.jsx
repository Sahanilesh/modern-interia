/**
 * Row of toggle buttons for filtering a collection (projects, gallery).
 * Uses aria-pressed so screen readers announce the selected filter.
 * Scrolls horizontally on small screens instead of wrapping awkwardly.
 */
export default function FilterBar({ label, options, value, onChange, counts }) {
  return (
    <div role="group" aria-label={label} className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0">
      <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`min-h-11 border px-5 text-[0.7rem] font-medium tracking-[0.2em] whitespace-nowrap uppercase transition-colors duration-300 ${
                selected ? 'border-ink bg-ink text-ivory' : 'border-sand bg-transparent text-stone hover:border-ink hover:text-ink'
              }`}
            >
              {option.label}
              {counts && <span className={`ml-2 ${selected ? 'text-gold' : 'text-taupe'}`}>{counts[option.value] ?? 0}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
