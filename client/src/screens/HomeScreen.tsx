import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTrips } from '../contexts/TripContext';
import { useStartTrip } from '../hooks/useStartTrip';
import { Plate } from '../components/ui/Plate';
import { Notice } from '../components/ui/Notice';
import { TripRoad } from '../components/road/TripRoad';
import { SakhaIcon, PlannerIcon, NavigateIcon, ArrowRightIcon } from '../components/ui/icons';
import { pickHomeTrip } from './homeTrip';

const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function HomeScreen() {
  const { user } = useAuth();
  const { trips, savedRoutes, isLoading, loadError, reload } = useTrips();
  const startTrip = useStartTrip();

  const firstName = user?.name.trim().split(/\s+/)[0];
  const lead = pickHomeTrip(trips);
  const vehicles = [...(user?.fourWheelers ?? []), ...(user?.twoWheelers ?? [])];
  const state = lead ? 'ready' : isLoading ? 'loading' : 'empty';

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-10 pt-4 sm:px-8 sm:pt-6">
      <header className="gantry gantry-top mx-auto">
        <div className="gantry-face flex flex-wrap items-baseline justify-between gap-x-6">
          <h1 className="t-title break-words">{firstName ? `${firstName}’s trips` : 'Your trips'}</h1>
          <p className="font-semibold text-white/90">{today()}</p>
        </div>
      </header>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          {loadError && (
            <Notice action={<button type="button" className="btn btn-outline btn-sm" onClick={() => { void reload(); }}>Try again</button>}>{loadError}</Notice>
          )}
          <TripRoad
            id="home-trip"
            title={lead ? (lead.upcoming ? 'Next trip' : 'Last trip') : 'No trips yet'}
            state={state}
            from={lead?.trip.from}
            to={lead?.trip.to}
            meta={lead && [lead.trip.date, lead.trip.duration && `about ${lead.trip.duration}`].filter(Boolean).join(', ')}
            action={
              lead && (
                <button type="button" className="btn btn-primary flex-1" onClick={() => startTrip(lead.trip.from, lead.trip.to)}>
                  <NavigateIcon className="size-5" aria-hidden="true" />
                  {lead.upcoming ? 'Start this trip' : 'Drive it again'}
                </button>
              )
            }
          />
          <Link to="/sakha?tab=route" className="on-yellow flex min-h-16 items-center justify-between gap-4 rounded-[var(--radius-control)] border-2 border-[#14170f] bg-accent px-5 py-3 text-on-accent">
            <span>
              <span className="block font-display text-2xl font-bold leading-tight">Where to?</span>
              <span className="block text-sm font-medium">Start a trip from any two places</span>
            </span>
            <ArrowRightIcon className="size-7 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        <div className="space-y-5">
          <section aria-labelledby="home-saved" className="overflow-hidden rounded-[var(--radius-control)] bg-surface">
            <div className="flex items-center justify-between gap-4 px-4 pt-3">
              <h2 id="home-saved" className="t-heading">Saved routes</h2>
              <Link to="/saved" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                {savedRoutes.length ? `All ${plural(savedRoutes.length, 'route')}` : 'Open'}
              </Link>
            </div>
            {savedRoutes.length ? (
              <ul className="space-y-2 p-2">
                {savedRoutes.slice(0, 3).map((route) => (
                  <li key={route.id}>
                    <button type="button" className="gantry block w-full text-left" onClick={() => startTrip(route.origin, route.destination)}>
                      <span className="gantry-face flex items-center gap-3 py-2!">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-lg font-bold leading-tight">{route.destination}</span>
                          <span className="block truncate text-sm text-white/85">from {route.origin}</span>
                        </span>
                        <ArrowRightIcon className="size-5 shrink-0" aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 pb-4 text-ink-soft">{isLoading ? 'Loading your routes' : 'Routes you save in the planner show up here.'}</p>
            )}
          </section>

          <ul className="grid grid-cols-2 gap-3">
            <li>
              <Link to="/sakha" className="btn btn-outline btn-block min-h-14 bg-surface">
                <SakhaIcon className="size-5" aria-hidden="true" />
                Ask Sakha
              </Link>
            </li>
            <li>
              <Link to="/planner" className="btn btn-outline btn-block min-h-14 bg-surface">
                <PlannerIcon className="size-5" aria-hidden="true" />
                Plan a trip
              </Link>
            </li>
          </ul>

          <section aria-labelledby="home-vehicles">
            <div className="mb-2 flex items-center justify-between gap-4">
              <h2 id="home-vehicles" className="t-heading">Your vehicles</h2>
              <Link to="/account" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                {vehicles.length ? 'Manage' : 'Add one'}
              </Link>
            </div>
            {vehicles.length ? (
              <ul className="flex flex-wrap gap-3">
                {vehicles.map((v) => (
                  <li key={v.id}><Plate reg={v.regNumber} /></li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">No vehicles yet. Add a registration number and it will be offered when you start a trip.</p>
            )}
          </section>

          <p className="text-ink-soft">
            <Link to="/history" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              {isLoading ? 'Trip history' : `Trip history, ${plural(trips.length, 'trip')}`}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
