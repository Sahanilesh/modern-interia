import { Database, LogOut, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ErrorFallback from '../../components/common/ErrorFallback.jsx';
import Loader from '../../components/common/Loader.jsx';
import Logo from '../../components/common/Logo.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { getErrorMessage } from '../../services/api.js';
import { fetchHealth } from '../../services/healthService.js';

/**
 * Phase 1 admin landing page: confirms the session works end-to-end and shows
 * live API/database status. The full dashboard is built in a later phase.
 */
export default function AdminHomePage() {
  usePageMeta({ title: 'Admin', noIndex: true });
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState({ status: 'loading', data: null, error: '' });

  const loadHealth = useCallback(async () => {
    setHealth({ status: 'loading', data: null, error: '' });
    try {
      setHealth({ status: 'ready', data: await fetchHealth(), error: '' });
    } catch (error) {
      setHealth({ status: 'error', data: null, error: getErrorMessage(error) });
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <>
      <header className="border-b border-sand bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Logo />
          <button type="button" onClick={handleLogout} className="flex items-center gap-2 text-sm text-stone hover:text-ink">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-14">
        <p className="eyebrow">Admin</p>
        <h1 className="mt-3 font-display text-4xl">Welcome back</h1>
        <p className="mt-2 text-sm text-stone">
          Signed in as <span className="font-medium text-ink">{admin?.email}</span>
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <section className="border border-sand bg-white p-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-gold" aria-hidden="true" />
              <h2 className="font-display text-2xl">Session</h2>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-stone">Last login</dt>
                <dd>{admin?.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString('en-IN') : '—'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone">Account created</dt>
                <dd>{admin?.createdAt ? new Date(admin.createdAt).toLocaleDateString('en-IN') : '—'}</dd>
              </div>
            </dl>
          </section>

          <section className="border border-sand bg-white p-6">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-gold" aria-hidden="true" />
              <h2 className="font-display text-2xl">System status</h2>
            </div>
            {health.status === 'loading' && <Loader className="mt-6" label="Checking" />}
            {health.status === 'error' && (
              <ErrorFallback title="Status unavailable" message={health.error} onRetry={loadHealth} className="py-6" />
            )}
            {health.status === 'ready' && (
              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">API</dt>
                  <dd className={health.data.status === 'ok' ? 'text-emerald-700' : 'text-amber-700'}>{health.data.status}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">Database</dt>
                  <dd>{health.data.database}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone">Environment</dt>
                  <dd>{health.data.environment}</dd>
                </div>
              </dl>
            )}
          </section>
        </div>

        <p className="mt-12 text-sm text-stone">
          The full admin dashboard (projects, gallery, enquiries) will be added in a later phase.
        </p>
      </main>
    </>
  );
}
