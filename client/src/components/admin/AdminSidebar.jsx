import {
  ExternalLink,
  FolderKanban,
  Images,
  Inbox,
  LayoutDashboard,
  MessageSquareQuote,
  Settings,
  Wrench,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ADMIN_SECTIONS } from '../../config/adminNav.js';
import Logo from '../common/Logo.jsx';

const ICONS = {
  overview: LayoutDashboard,
  projects: FolderKanban,
  gallery: Images,
  services: Wrench,
  enquiries: Inbox,
  testimonials: MessageSquareQuote,
  settings: Settings,
};

/**
 * Sidebar contents (logo, section navigation, link to the public website).
 * Rendered in the fixed desktop sidebar and inside the mobile drawer.
 */
export default function AdminSidebar({ onNavigate, headerAction }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-6 pb-6">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <Logo light compact onClick={onNavigate} />
          {headerAction}
        </div>
        <p className="mt-3 text-[0.65rem] font-medium tracking-[0.32em] text-ivory/50 uppercase">Admin dashboard</p>
      </div>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 pb-6">
        <ul className="flex flex-col gap-1">
          {ADMIN_SECTIONS.map((section) => {
            const Icon = ICONS[section.key];
            return (
              <li key={section.key}>
                <NavLink
                  to={section.to}
                  end={section.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex min-h-11 items-center gap-3 border-l-2 px-4 py-2.5 text-sm transition-colors ${
                      isActive
                        ? 'border-gold bg-white/[0.06] text-ivory'
                        : 'border-transparent text-ivory/70 hover:bg-white/[0.04] hover:text-ivory'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-gold' : 'text-ivory/50 group-hover:text-gold'}`}
                        aria-hidden="true"
                      />
                      <span className="flex-1">{section.label}</span>
                      {!section.ready && (
                        <span className="text-[0.6rem] tracking-[0.18em] text-ivory/45 uppercase">
                          Soon<span className="sr-only"> (coming soon)</span>
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-6 py-5">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-xs tracking-[0.18em] text-ivory/60 uppercase transition-colors hover:text-gold"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          View website
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </div>
  );
}
