import { Outlet } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';

/** Wraps every /admin route with authentication state. */
export default function AdminLayout() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-ivory">
        <Outlet />
      </div>
    </AuthProvider>
  );
}
