import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api.js';
import { fetchServices } from '../services/serviceService.js';

/*
 * The homepage services section, the Services page and the footer all need
 * the published services. They share ONE request per page load: the result is
 * cached for the visit, and a failed request is forgotten so "Try again" works.
 */
let cache = null; // { promise } while loading, then { services } once loaded

function load() {
  if (!cache) {
    const promise = fetchServices().then(
      (services) => {
        cache = { services };
        return services;
      },
      (error) => {
        cache = null;
        throw error;
      },
    );
    cache = { promise };
  }
  return cache.services ? Promise.resolve(cache.services) : cache.promise;
}

/** Forgets the cached list (called after the admin changes a service, so public pages show the change). */
export function invalidatePublishedServices() {
  cache = null;
}

/**
 * const { status, services, error, reload } = usePublishedServices();
 * status: 'loading' | 'ready' | 'error'
 */
export function usePublishedServices() {
  const [state, setState] = useState(() =>
    cache?.services ? { status: 'ready', services: cache.services, error: '' } : { status: 'loading', services: [], error: '' },
  );

  const run = useCallback((isActive = () => true) => {
    load().then(
      (services) => isActive() && setState({ status: 'ready', services, error: '' }),
      (error) => isActive() && setState({ status: 'error', services: [], error: getErrorMessage(error) }),
    );
  }, []);

  useEffect(() => {
    let active = true;
    run(() => active);
    return () => {
      active = false;
    };
  }, [run]);

  const reload = useCallback(() => {
    setState({ status: 'loading', services: [], error: '' });
    run();
  }, [run]);

  return { ...state, reload };
}
