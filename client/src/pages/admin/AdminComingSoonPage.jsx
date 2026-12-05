import { ArrowLeft, Construction } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import AdminPageHeader from '../../components/admin/AdminPageHeader.jsx';
import { findComingSoonSection } from '../../config/adminNav.js';
import { usePageMeta } from '../../hooks/usePageMeta.js';

/**
 * Placeholder for admin sections that are not built yet (/admin/:section).
 * It explains what the module will do and where that content comes from today.
 * It deliberately has no forms or buttons that pretend to manage data.
 */
export default function AdminComingSoonPage() {
  const { section: segment } = useParams();
  const section = findComingSoonSection(segment);
  usePageMeta({ title: section ? `${section.label} | Admin` : 'Admin', noIndex: true });

  // Unknown /admin/<anything> URLs go back to the overview.
  if (!section) return <Navigate to="/admin" replace />;

  return (
    <>
      <AdminPageHeader eyebrow="Admin" title={section.label} />

      <section
        aria-labelledby="coming-soon-heading"
        className="mt-10 flex flex-col items-center border border-dashed border-taupe bg-white px-6 py-16 text-center sm:px-12 sm:py-20"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold/10 text-bronze">
          <Construction className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-6 inline-flex items-center border border-gold/60 px-3 py-1 text-[0.65rem] font-medium tracking-[0.24em] text-bronze uppercase">
          Coming soon
        </p>
        <h2 id="coming-soon-heading" className="mt-5 font-display text-3xl font-medium">
          {section.label} management is not available yet
        </h2>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone sm:text-base">{section.description}</p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone">{section.currently}</p>
        <Link to="/admin" className="btn-outline mt-10">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to overview
        </Link>
      </section>
    </>
  );
}
