import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useBusinessContact } from '../../hooks/useSiteSettings.js';

/** Phone, WhatsApp, email and address from the website settings. */
export default function ContactDetails() {
  const contact = useBusinessContact();
  const details = [
    { icon: Phone, label: 'Phone', value: contact.phone, href: contact.telHref, action: 'Call now' },
    contact.alternatePhone && {
      icon: Phone,
      label: 'Alternate phone',
      value: contact.alternatePhone,
      href: contact.alternateTelHref,
      action: 'Call now',
    },
    { icon: MessageCircle, label: 'WhatsApp', value: contact.whatsappNumber, href: contact.whatsapp(), action: 'Start a chat', external: true },
    { icon: Mail, label: 'Email', value: contact.email, href: contact.mailto(), action: 'Write to us' },
    { icon: MapPin, label: 'Location', value: contact.address },
  ].filter(Boolean);

  return (
    <ul className="divide-y divide-sand border-y border-sand">
      {details.map(({ icon: Icon, label, value, href, action, external }) => (
        <li key={label} className="flex items-start gap-5 py-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-bronze/30 text-bronze">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[0.68rem] font-medium tracking-[0.25em] text-stone uppercase">{label}</h3>
            {href ? (
              <a
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group mt-1 block"
              >
                <span className="block font-display text-xl break-all text-ink transition-colors group-hover:text-bronze sm:text-2xl">
                  {value}
                </span>
                <span className="mt-1 inline-block text-xs tracking-wider text-bronze underline-offset-4 group-hover:underline">
                  {action}
                  {external && <span className="sr-only"> (opens in a new tab)</span>}
                </span>
              </a>
            ) : (
              <p className="mt-1 font-display text-xl text-ink sm:text-2xl">{value}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
