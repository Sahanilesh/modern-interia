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

// Admin pages are split into a separate bundle so public visitors never download them.
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage.jsx'));
const AdminHomePage = lazy(() => import('../pages/admin/AdminHomePage.jsx'));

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
            <Route index element={<AdminHomePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
