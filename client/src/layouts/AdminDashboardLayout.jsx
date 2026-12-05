import { Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import AdminMobileNav from '../components/admin/AdminMobileNav.jsx';
import AdminSidebar from '../components/admin/AdminSidebar.jsx';
import AdminTopbar from '../components/admin/AdminTopbar.jsx';
import Loader from '../components/common/Loader.jsx';
import { findAdminSection } from '../config/adminNav.js';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Shell for every signed-in admin page: fixed sidebar on desktop (lg+),
 * slide-in drawer on smaller screens, a header with the account area and
 * logout, and the page content in <main>.
 * Rendered inside ProtectedRoute, so `admin` is always present here.
 */
export default function AdminDashboardLayout() {
  const { admin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const section = findAdminSection(location.pathname);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Close the drawer after navigating (e.g. browser back/forward).
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
    } catch {
      // The local session is cleared even if the request failed (see AuthContext).
    }
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-ivory lg:flex">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:bg-gold focus:px-4 focus:py-3 focus:text-ink"
      >
        Skip to content
      </a>

      <aside className="on-dark sticky top-0 hidden h-screen w-72 shrink-0 bg-ink text-ivory lg:block">
        <AdminSidebar />
      </aside>

      <AdminMobileNav open={menuOpen} onClose={closeMenu} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar
          sectionLabel={section.label}
          admin={admin}
          menuOpen={menuOpen}
          onOpenMenu={() => setMenuOpen(true)}
          onLogout={handleLogout}
          signingOut={signingOut}
        />
        <main id="admin-main" tabIndex={-1} className="flex-1 px-4 py-8 outline-none sm:px-8 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-6xl">
            <Suspense fallback={<Loader fullScreen />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
