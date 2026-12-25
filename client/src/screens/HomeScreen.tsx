import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTrips } from '../contexts/TripContext';
import { useStartTrip } from '../hooks/useStartTrip';
import { Plate } from '../components/ui/Plate';
import { ArrowRightIcon, NavigateIcon } from '../components/ui/icons';
import { RoadPaint, RoadScreen } from '../components/road/Road';
import { TurnOff } from '../components/road/TurnOff';
import { Vehicle } from '../components/road/Vehicle';
import type { Trip } from '../types';
import { pickHomeTrip } from './homeTrip';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const QUIET_LINK = 'inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4';

export default function HomeScreen() {
  const { trips, isLoading, loadError, reload } = useTrips();
  const lead = pickHomeTrip(trips);

  const title = lead ? (lead.upcoming ? 'Next trip' : 'Last trip') : loadError ? 'Road closed' : isLoading ? 'Your trips' : 'No trips yet';

  return (
    <RoadScreen title={title} meta={lead?.trip.date} land={<Beside />}>
      {loadError && (
        <div className="barrier" role="alert">
          <p className="mt-3 text-lg font-semibold">{loadError}</p>
          <button type="button" className={QUIET_LINK} onClick={() => { void reload(); }}>Try again</button>
        </div>
      )}
      {lead ? <TripOnRoad trip={lead.trip} upcoming={lead.upcoming} /> : <OpenRoad waiting={isLoading} />}
    </RoadScreen>
  );
}

function TripOnRoad({ trip, upcoming }: { trip: Trip; upcoming: boolean }) {
  const startTrip = useStartTrip();
  return (
    <>
      <RoadPaint stone>{trip.to}</RoadPaint>
      <div className="lanes">
        <div className="lane-own">
          <Vehicle mode={trip.mode} />
          {trip.vehicleNumber && <Plate reg={trip.vehicleNumber} />}
        </div>
        <ul className="lane-facts space-y-3 font-display text-lg font-bold leading-tight lg:text-2xl">
          {trip.duration && <li>About {trip.duration}</li>}
          <li>{plural(trip.travelers, 'traveller')}</li>
          {trip.stops > 0 && <li>{plural(trip.stops, 'stop')}</li>}
        </ul>
      </div>
      <RoadPaint stone>{trip.from}</RoadPaint>
      <button type="button" className="start-line" onClick={() => startTrip(trip.from, trip.to)}>
        {upcoming ? 'Start this trip' : 'Drive it again'}
        <NavigateIcon className="size-8 shrink-0" aria-hidden="true" />
      </button>
    </>
  );
}

/** Nothing planned: an open road, or the same road while trips are still loading. */
function OpenRoad({ waiting }: { waiting: boolean }) {
  return (
    <>
      {waiting ? (
        <div className="paint space-y-3" role="status" aria-label="Loading your trips">
          <div className="skeleton h-24 w-4/5 bg-white/20" />
          <div className="skeleton h-5 w-2/5 bg-white/20" />
        </div>
      ) : (
        <RoadPaint>Where to?</RoadPaint>
      )}
      <div className="lanes">
        <div className="lane-own pb-8"><Vehicle mode="4W" /></div>
        {!waiting && <p className="lane-facts text-lg font-semibold">Pick two places and the road between them shows up here.</p>}
      </div>
      <Link to="/sakha?tab=route" className="start-line">
        Start a trip
        <ArrowRightIcon className="size-8 shrink-0" aria-hidden="true" />
      </Link>
    </>
  );
}

function Beside() {
  const { user } = useAuth();
  const { trips, savedRoutes, isLoading, loadError } = useTrips();
  const startTrip = useStartTrip();
  const vehicles = [...(user?.fourWheelers ?? []), ...(user?.twoWheelers ?? [])];

  return (
    <div className="side-road flex min-h-full flex-col justify-between gap-12 pb-8 pt-4 lg:pt-10">
      <section aria-labelledby="home-saved">
        <div className="mb-5 flex items-center justify-between gap-4 pr-4 lg:pl-8 lg:pr-8">
          <h2 id="home-saved" className="t-title">Saved routes</h2>
          {savedRoutes.length > 0 && <Link to="/saved" className={QUIET_LINK}>See all</Link>}
        </div>
        {savedRoutes.length > 0 ? (
          <ul className="turnoffs">
            {savedRoutes.slice(0, 4).map((route) => (
              <li key={route.id}>
                <TurnOff to={route.destination} detail={`from ${route.origin}`} onClick={() => startTrip(route.origin, route.destination)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-sm pr-4 text-ink-soft lg:pl-8">
            {isLoading ? 'Loading your routes' : loadError ? 'Could not load your routes.' : <>None yet. Routes you save in the <Link to="/planner" className="font-semibold underline underline-offset-4">planner</Link> turn off the road here.</>}
          </p>
        )}
      </section>

      <div className="space-y-4 pr-4 lg:pl-8">
        {trips.length > 0 && <Link to="/sakha?tab=route" className={QUIET_LINK}>Drive somewhere else</Link>}
        <section aria-labelledby="home-vehicles">
          <div className="flex items-center gap-4">
            <h2 id="home-vehicles" className="t-heading">Your vehicles</h2>
            <Link to="/account" className={QUIET_LINK}>{vehicles.length > 0 ? 'Manage' : 'Add one'}</Link>
          </div>
          {vehicles.length > 0 && (
            <ul className="mt-1 flex flex-wrap gap-3">
              {vehicles.map((v) => <li key={v.id}><Plate reg={v.regNumber} /></li>)}
            </ul>
          )}
        </section>
        {trips.length > 0 && <Link to="/history" className={QUIET_LINK}>{plural(trips.length, 'trip')} in your history</Link>}
      </div>
    </div>
  );
}
