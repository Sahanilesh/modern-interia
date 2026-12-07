import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Admin list filters kept in the URL (?page=2&search=..&category=..&status=..),
 * so a filtered list survives refresh and the back button.
 * Unknown categories/statuses in the URL are ignored.
 *
 * Options (all optional; the defaults are what Projects and Gallery use):
 *   categoryKey   URL key for the category-style filter (Enquiries use "service")
 *   statusValues  allowed statuses
 *   dateKeys      extra "YYYY-MM-DD" filters, e.g. ['from', 'to']
 *   choiceKeys    extra filters limited to fixed values, e.g. { featured: ['true', 'false'] }
 */
export function useAdminListParams(
  categoryOptions,
  { categoryKey = 'category', statusValues = ['draft', 'published'], dateKeys = [], choiceKeys = {} } = {},
) {
  const [params, setParams] = useSearchParams();
  const values = {
    page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
    search: params.get('search') ?? '',
    [categoryKey]: categoryOptions.some((c) => c.value === params.get(categoryKey)) ? params.get(categoryKey) : '',
    status: statusValues.includes(params.get('status')) ? params.get('status') : '',
  };
  for (const key of dateKeys) {
    const value = params.get(key) ?? '';
    values[key] = DAY_PATTERN.test(value) && !Number.isNaN(Date.parse(value)) ? value : '';
  }
  for (const [key, allowed] of Object.entries(choiceKeys)) {
    values[key] = allowed.includes(params.get(key)) ? params.get(key) : '';
  }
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
