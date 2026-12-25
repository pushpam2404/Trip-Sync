import { Suspense, useEffect, useRef } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Logo } from '../ui/Logo';
import { m } from '../ui/motion';
import { Spinner } from '../ui/Spinner';
import { HomeIcon, SakhaIcon, PlannerIcon, SavedIcon } from '../ui/icons';
import { TripSetupSheets } from '../trip/TripSetupSheets';

const NAV = [
  { to: '/', label: 'Home', icon: HomeIcon, end: true },
  { to: '/planner', label: 'Plan', icon: PlannerIcon },
  { to: '/sakha', label: 'Ask Sakha', icon: SakhaIcon },
  { to: '/saved', label: 'My trips', icon: SavedIcon, also: '/history' },
];

const MY_TRIPS = [
  { to: '/saved', label: 'Saved routes' },
  { to: '/history', label: 'Past trips' },
];

const initials = (name?: string) => {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) { return '?'; }
  return (parts.length > 1 ? parts[0][0] + (parts.at(-1)?.[0] ?? '') : parts[0].slice(0, 2)).toUpperCase();
};

export function AppShell() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  // Move focus to the page when the route changes, so keyboard and screen reader users start at the top.
  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-on-accent"
      >
        Skip to content
      </a>

      {/* Desktop rail */}
      <aside className="on-dark hidden w-60 shrink-0 flex-col bg-rail px-4 py-6 text-white md:flex">
        <Link to="/" className="mb-8 self-start px-2" aria-label="TripSync home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end, also }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-12 items-center gap-3 rounded-[var(--radius-control)] px-3 font-display text-lg font-bold transition-colors ${
                  isActive || pathname === also ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Link
          to="/account"
          className="flex min-h-12 items-center gap-3 rounded-[var(--radius-control)] px-2 text-left transition-colors hover:bg-white/10"
        >
          <span className="grid size-9 place-items-center rounded-full bg-white font-display text-sm font-bold text-[#14170f]" aria-hidden="true">
            {initials(user?.name)}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-semibold leading-tight">{user?.name}</span>
            <span className="block text-sm text-white/70 leading-tight">Account</span>
          </span>
        </Link>
      </aside>

      <div className="flex min-h-0 flex-1 flex-col">
        {/* Phone top bar */}
        <header className="on-dark flex shrink-0 items-center justify-between bg-rail px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-white md:hidden">
          <Link to="/" aria-label="TripSync home">
            <Logo />
          </Link>
          <Link
            to="/account"
            aria-label="Account"
            className="grid size-11 place-items-center"
          >
            <span className="grid size-9 place-items-center rounded-full bg-white font-display text-sm font-bold text-[#14170f]">
              {initials(user?.name)}
            </span>
          </Link>
        </header>

        <main id="main" ref={mainRef} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto outline-none">
          <Suspense
            fallback={
              <div className="grid h-full min-h-60 place-items-center">
                <Spinner label="Loading" />
              </div>
            }
          >
            {MY_TRIPS.some(({ to }) => to === pathname) && (
              <nav aria-label="My trips" className="mx-auto flex w-full max-w-3xl gap-6 px-4 pt-3 sm:px-8 sm:pt-6">
                {MY_TRIPS.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) => `flex min-h-11 items-center border-b-4 font-display text-lg font-bold ${isActive ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>
            )}
            {/* A short fade when the tab changes, so the switch reads as movement rather than a flash. */}
            <m.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }} className="h-full">
              <Outlet />
            </m.div>
          </Suspense>
        </main>

        {/* Phone tab bar */}
        <nav
          aria-label="Main"
          className="on-dark shrink-0 bg-rail md:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <ul className="mx-auto grid max-w-md grid-cols-4 gap-1 p-1">
            {NAV.map(({ to, label, icon: Icon, end, also }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-control)] font-display text-xs font-bold transition-colors ${
                      isActive || pathname === also ? 'bg-white/15 text-white' : 'text-white/75'
                    }`
                  }
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <TripSetupSheets />
    </div>
  );
}
