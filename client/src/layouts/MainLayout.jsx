import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Loader from '../components/common/Loader.jsx';
import ScrollManager from '../components/common/ScrollManager.jsx';
import Footer from '../components/layout/Footer.jsx';
import Header from '../components/layout/Header.jsx';
import WhatsAppButton from '../components/layout/WhatsAppButton.jsx';

/** Public site shell: header, page content, footer and WhatsApp shortcut. */
export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollManager />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:bg-gold focus:px-4 focus:py-3 focus:text-ink"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {/* Keeps header/footer visible while a lazily loaded page downloads */}
        <Suspense fallback={<div className="bg-ink pt-40 pb-24"><Loader fullScreen /></div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
