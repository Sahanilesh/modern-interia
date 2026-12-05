import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta.js';

export default function NotFoundPage() {
  usePageMeta({ title: 'Page not found', noIndex: true });

  return (
    <section className="on-dark flex min-h-[85svh] items-center bg-ink text-ivory">
      <div className="container-site pt-32 pb-20 text-center">
        <p className="font-display text-[7rem] leading-none text-gold/80 sm:text-[11rem]" aria-hidden="true">
          404
        </p>
        <h1 className="heading-md mt-2 sm:text-5xl">This space hasn’t been designed yet</h1>
        <p className="mx-auto mt-5 max-w-md text-ivory/65">
          The page you’re looking for doesn’t exist or may have been moved.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link to="/" className="btn-gold">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
          </Link>
          <Link to="/contact" className="btn-outline-light">
            Contact us
          </Link>
        </div>
      </div>
    </section>
  );
}
