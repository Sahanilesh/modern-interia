import { MessageCircle } from 'lucide-react';
import { useBusinessContact } from '../../hooks/useSiteSettings.js';

/** Floating WhatsApp shortcut, bottom-right on every public page. */
export default function WhatsAppButton() {
  const contact = useBusinessContact();
  return (
    <a
      href={contact.whatsapp()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${contact.name} on WhatsApp (opens in a new tab)`}
      className="fixed right-4 bottom-4 z-30 flex h-13 w-13 items-center justify-center rounded-full bg-[#1f7a4d] text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.45)] transition hover:scale-105 hover:bg-[#186640] sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="h-6 w-6" aria-hidden="true" />
    </a>
  );
}
