import { LogOut, Menu } from 'lucide-react';

/**
 * Dashboard header: mobile menu toggle, current section, and the signed-in
 * admin's account area with the logout action.
 */
export default function AdminTopbar({ sectionLabel, admin, onOpenMenu, menuOpen, onLogout, signingOut }) {
  const email = admin?.email ?? '';
  const initial = email.charAt(0).toUpperCase() || 'A';

  return (
    <header className="sticky top-0 z-30 border-b border-sand bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-8 lg:px-10">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          aria-controls="admin-mobile-nav"
          className="-ml-2 flex h-11 w-11 items-center justify-center text-ink lg:hidden"
        >
          <Menu className="h-6 w-6" aria-hidden="true" />
        </button>

        <p className="min-w-0 flex-1 truncate text-sm">
          <span className="hidden text-stone sm:inline">Dashboard</span>
          <span aria-hidden="true" className="mx-2 hidden text-taupe sm:inline">
            /
          </span>
          <span className="font-medium text-ink">{sectionLabel}</span>
        </p>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-display text-base text-gold"
            >
              {initial}
            </span>
            <span className="hidden max-w-[16rem] flex-col leading-tight md:flex">
              <span className="text-[0.65rem] tracking-[0.2em] text-stone uppercase">Signed in as</span>
              <span className="truncate text-sm text-ink" title={email}>
                {email}
              </span>
            </span>
            <span className="sr-only md:hidden">Signed in as {email}</span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            disabled={signingOut}
            className="flex min-h-11 items-center gap-2 border border-sand bg-white px-3 text-xs tracking-[0.16em] text-ink uppercase transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{signingOut ? 'Signing out…' : 'Log out'}</span>
            <span className="sr-only sm:hidden">{signingOut ? 'Signing out' : 'Log out'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
