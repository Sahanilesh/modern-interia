import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Loader from '../components/common/Loader.jsx';
import { useAuth } from '../hooks/useAuth.js';

/**
 * Renders child routes only for a logged-in admin; otherwise redirects to the
 * login page. NOTE: this is a UX convenience only. Real protection is enforced
 * by the server (requireAdmin middleware) on every admin API request.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, isChecking } = useAuth();
  const location = useLocation();

  if (isChecking) return <Loader label="Checking session" fullScreen />;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace state={{ from: location }} />;
  return <Outlet />;
}
