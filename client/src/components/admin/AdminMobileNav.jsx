import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock.js';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import AdminSidebar from './AdminSidebar.jsx';

/**
 * Slide-in navigation drawer for screens below the `lg` breakpoint.
 * Behaves as a modal dialog: focus is trapped, Escape or the backdrop closes
 * it, page scrolling is locked, and focus returns to the menu button.
 */
export default function AdminMobileNav({ open, onClose }) {
  const panelRef = useRef(null);
  useBodyScrollLock(open);
  useFocusTrap(panelRef, open, onClose);

  // Close automatically if the window grows to the desktop layout.
  useEffect(() => {
    if (!open) return undefined;
    const media = window.matchMedia('(min-width: 1024px)');
    const onChange = (event) => event.matches && onClose();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 h-full w-full animate-fade-up bg-ink/50 [animation-duration:250ms]"
      />
      <div
        ref={panelRef}
        id="admin-mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Admin navigation"
        className="on-dark absolute inset-y-0 left-0 flex w-80 max-w-[calc(100vw-1.25rem)] flex-col bg-ink text-ivory shadow-2xl"
      >
        <AdminSidebar
          onNavigate={onClose}
          headerAction={
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-ivory/80 hover:text-ivory"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          }
        />
      </div>
    </div>
  );
}
