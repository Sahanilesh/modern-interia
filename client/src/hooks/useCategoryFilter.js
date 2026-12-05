import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Filters `items` by `item.category`, keeping the selected category in the URL
 * (?category=kitchen) so filtered views can be shared and survive refresh.
 */
export function useCategoryFilter(items, categories) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('category');
  const active = categories.some((c) => c.value === requested) ? requested : 'all';

  const setActive = useCallback(
    (value) => {
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params);
          if (value === 'all') next.delete('category');
          else next.set('category', value);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  const filtered = useMemo(
    () => (active === 'all' ? items : items.filter((item) => item.category === active)),
    [items, active],
  );

  const counts = useMemo(() => {
    const result = { all: items.length };
    items.forEach((item) => {
      result[item.category] = (result[item.category] ?? 0) + 1;
    });
    return result;
  }, [items]);

  return { active, setActive, filtered, counts };
}
