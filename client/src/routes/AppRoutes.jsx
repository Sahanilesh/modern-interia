import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Loader from '../components/common/Loader.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import MainLayout from '../layouts/MainLayout.jsx';
import HomePage from '../pages/HomePage.jsx';
import NotFoundPage from '../pages/NotFoundPage.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

// Inner pages are split into separate bundles so the homepage loads fast.
const AboutPage = lazy(() => import('../pages/AboutPage.jsx'));
const ServicesPage = lazy(() => import('../pages/ServicesPage.jsx'));
const ProjectsPage = lazy(() => import('../pages/ProjectsPage.jsx'));
const GalleryPage = lazy(() => import('../pages/GalleryPage.jsx'));
const ContactPage = lazy(() => import('../pages/ContactPage.jsx'));

// Admin pages are split into separate bundles so public visitors never download them.
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage.jsx'));
const AdminDashboardLayout = lazy(() => import('../layouts/AdminDashboardLayout.jsx'));
const AdminOverviewPage = lazy(() => import('../pages/admin/AdminOverviewPage.jsx'));
const AdminComingSoonPage = lazy(() => import('../pages/admin/AdminComingSoonPage.jsx'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader fullScreen />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<AdminLayout />}>
          <Route path="login" element={<AdminLoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminDashboardLayout />}>
              <Route index element={<AdminOverviewPage />} />
              {/* Sections not built yet (projects, gallery, ...) show a "Coming soon" page.
                  Unknown sections redirect to /admin. See config/adminNav.js. */}
              <Route path=":section" element={<AdminComingSoonPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
