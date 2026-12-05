import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api.js';

/**
 * Loads data with an async function and tracks loading / error state.
 *
 *   const { status, data, error, reload, updatedAt } = useAsyncData(fetchAdminOverview);
 *
 * status: 'loading' | 'ready' | 'error'. While reloading, the previous `data`
 * is kept so the UI can show it with a "refreshing" hint instead of flashing.
 * Responses that arrive after unmount, or after a newer reload, are ignored.
 */
export function useAsyncData(loader) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '', updatedAt: null });
  const loaderRef = useRef(loader);
  const requestIdRef = useRef(0);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const reload = useCallback(async () => {
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    setState((previous) => ({ ...previous, status: 'loading', error: '' }));
    try {
      const data = await loaderRef.current();
      if (requestId === requestIdRef.current) {
        setState({ status: 'ready', data, error: '', updatedAt: new Date() });
      }
    } catch (error) {
      if (requestId === requestIdRef.current) {
        setState((previous) => ({ ...previous, status: 'error', error: getErrorMessage(error) }));
      }
    }
  }, []);

  useEffect(() => {
    reload();
    return () => {
      // Invalidate any request still in flight when the component unmounts.
      requestIdRef.current += 1;
    };
  }, [reload]);

  return { ...state, reload };
}
