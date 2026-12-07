import { useSearchParams } from 'react-router-dom';
import PageHero from '../components/common/PageHero.jsx';
import ContactDetails from '../components/contact/ContactDetails.jsx';
import BusinessHours from '../components/contact/BusinessHours.jsx';
import ContactForm from '../components/contact/ContactForm.jsx';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { useBusinessContact } from '../hooks/useSiteSettings.js';
import { unsplash } from '../utils/images.js';

const HERO_IMAGE = unsplash('1615529182904-14819c35db37', 'Living room with rattan pendant lights and natural textures');

export default function ContactPage() {
  const contact = useBusinessContact();
  usePageMeta({
    title: 'Contact',
    description: `Contact ${contact.name} in ${contact.city} for a consultation. Call ${contact.phone} or email ${contact.email}.`,
  });
  const [searchParams] = useSearchParams();
  const defaultService = searchParams.get('service') ?? '';

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Let’s talk about your space"
        description="Share your requirements for your home, office or commercial space. We’re happy to discuss your ideas."
        image={HERO_IMAGE}
      />

      <section className="section bg-ivory" aria-labelledby="contact-details-title">
        <div className="container-site grid gap-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="eyebrow">Get in touch</p>
            <h2 id="contact-details-title" className="heading-md mt-5">
              Reach us directly
            </h2>
            <p className="lead mt-5">
              The quickest way to reach us is a call or a WhatsApp message. You can also email us or send your requirements
              using the form.
            </p>
            <div className="mt-10">
              <ContactDetails />
            </div>
            <BusinessHours className="mt-10" />
          </div>

          <div className="lg:col-span-7">
            {/* key: re-mount with the right default if ?service= changes */}
            <ContactForm key={defaultService} defaultService={defaultService} />
          </div>
        </div>
      </section>
    </>
  );
}
