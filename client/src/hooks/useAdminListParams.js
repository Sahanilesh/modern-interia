import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Admin list filters kept in the URL (?page=2&search=..&category=..&status=..),
 * so a filtered list survives refresh and the back button.
 * Unknown categories/statuses in the URL are ignored.
 */
export function useAdminListParams(categoryOptions) {
  const [params, setParams] = useSearchParams();
  const values = {
    page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
    search: params.get('search') ?? '',
    category: categoryOptions.some((c) => c.value === params.get('category')) ? params.get('category') : '',
    status: ['draft', 'published'].includes(params.get('status')) ? params.get('status') : '',
  };
  const update = useCallback(
    (changes) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, String(value)) : next.delete(key)));
          if (!('page' in changes)) next.delete('page'); // new filters start at page 1
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  return [values, update];
}
