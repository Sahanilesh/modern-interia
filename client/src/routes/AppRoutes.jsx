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
const ProjectDetailPage = lazy(() => import('../pages/ProjectDetailPage.jsx'));

// Admin pages are split into separate bundles so public visitors never download them.
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage.jsx'));
const AdminDashboardLayout = lazy(() => import('../layouts/AdminDashboardLayout.jsx'));
const AdminOverviewPage = lazy(() => import('../pages/admin/AdminOverviewPage.jsx'));
const AdminComingSoonPage = lazy(() => import('../pages/admin/AdminComingSoonPage.jsx'));
const AdminProjectsPage = lazy(() => import('../pages/admin/AdminProjectsPage.jsx'));
const AdminProjectFormPage = lazy(() => import('../pages/admin/AdminProjectFormPage.jsx'));
const AdminGalleryPage = lazy(() => import('../pages/admin/AdminGalleryPage.jsx'));
const AdminGalleryFormPage = lazy(() => import('../pages/admin/AdminGalleryFormPage.jsx'));
const AdminEnquiriesPage = lazy(() => import('../pages/admin/AdminEnquiriesPage.jsx'));
const AdminEnquiryDetailPage = lazy(() => import('../pages/admin/AdminEnquiryDetailPage.jsx'));
const AdminTestimonialsPage = lazy(() => import('../pages/admin/AdminTestimonialsPage.jsx'));
const AdminTestimonialFormPage = lazy(() => import('../pages/admin/AdminTestimonialFormPage.jsx'));
const AdminServicesPage = lazy(() => import('../pages/admin/AdminServicesPage.jsx'));
const AdminServiceFormPage = lazy(() => import('../pages/admin/AdminServiceFormPage.jsx'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage.jsx'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader fullScreen />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:slug" element={<ProjectDetailPage />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<AdminLayout />}>
          <Route path="login" element={<AdminLoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AdminDashboardLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="projects" element={<AdminProjectsPage />} />
              <Route path="projects/new" element={<AdminProjectFormPage />} />
              <Route path="projects/:id/edit" element={<AdminProjectFormPage />} />
              <Route path="gallery" element={<AdminGalleryPage />} />
              <Route path="gallery/new" element={<AdminGalleryFormPage />} />
              <Route path="gallery/:id/edit" element={<AdminGalleryFormPage />} />
              <Route path="enquiries" element={<AdminEnquiriesPage />} />
              <Route path="enquiries/:id" element={<AdminEnquiryDetailPage />} />
              <Route path="testimonials" element={<AdminTestimonialsPage />} />
              <Route path="testimonials/new" element={<AdminTestimonialFormPage />} />
              <Route path="testimonials/:id/edit" element={<AdminTestimonialFormPage />} />
              <Route path="services" element={<AdminServicesPage />} />
              <Route path="services/new" element={<AdminServiceFormPage />} />
              <Route path="services/:id/edit" element={<AdminServiceFormPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              {/* Sections not built yet show a "Coming soon" page (none at the moment).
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
