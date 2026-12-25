import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PlaceInput } from '../components/ui/PlaceInput';
import { useRouteForm } from '../hooks/useRouteForm';
import { CURRENT_LOCATION } from '../services/location';
import { useAuth } from '../contexts/AuthContext';
import { useTrips } from '../contexts/TripContext';
import { useStartTrip } from '../hooks/useStartTrip';
import { Plate } from '../components/ui/Plate';
import { ArrowRightIcon, NavigateIcon } from '../components/ui/icons';
import { Land } from '../components/road/Land';
import { RoadPaint, RoadScreen } from '../components/road/Road';
import { TurnOff } from '../components/road/TurnOff';
import { Vehicle } from '../components/road/Vehicle';
import type { Trip } from '../types';
import { pickHomeTrip } from './homeTrip';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Home with the directions form on the road, whatever trips there are. */
const DIRECTIONS = '/?to=new';

const QUIET_LINK = 'inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4';

export default function HomeScreen() {
  const { trips, isLoading, loadError, reload } = useTrips();
  const [params] = useSearchParams();
  const asking = params.get('to') === 'new';
  const lead = asking ? null : pickHomeTrip(trips);

  const title = () => {
    if (asking) { return 'Get directions'; }
    if (lead) { return lead.upcoming ? 'Next trip' : 'Last trip'; }
    if (loadError) { return 'Road closed'; }
    return isLoading ? 'Your trips' : 'No trips yet';
  };

  return (
    <RoadScreen title={title()} meta={lead?.trip.date} land={<Beside asking={asking} />}>
      {loadError && (
        <div className="barrier" role="alert">
          <p className="mt-3 text-lg font-semibold">{loadError}</p>
          <button type="button" className={QUIET_LINK} onClick={() => { void reload(); }}>Try again</button>
        </div>
      )}
      {lead ? <TripOnRoad trip={lead.trip} upcoming={lead.upcoming} /> : <OpenRoad waiting={isLoading && !asking} first={trips.length === 0} />}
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
function OpenRoad({ waiting, first }: { waiting: boolean; first: boolean }) {
  if (!waiting) { return <Directions first={first} />; }
  return (
    <>
      <div className="paint space-y-3" role="status" aria-label="Loading your trips">
        <div className="skeleton h-24 w-4/5 bg-white/20" />
        <div className="skeleton h-5 w-2/5 bg-white/20" />
      </div>
      <div className="lanes">
        <div className="lane-own pb-8"><Vehicle mode="4W" /></div>
      </div>
    </>
  );
}

/** Where to, and from where. A new user's first trip starts here too, without another screen in between. */
function Directions({ first }: { first: boolean }) {
  const { origin, destination, setOrigin, setDestination, busy, error, submit } = useRouteForm();
  return (
    <form className="flex flex-1 flex-col" onSubmit={submit} noValidate>
      <RoadPaint>Where to?</RoadPaint>
      <div className="relative z-[2] w-full bg-asphalt">
        <div className="dark mx-auto grid max-w-lg gap-4 px-7 pb-6 text-paint lg:max-w-none lg:grid-cols-2 lg:gap-8 lg:px-10">
          <PlaceInput label="Going to" value={destination} onChange={setDestination} placeholder="Nashik, Goa, Manali" />
          <div>
            <PlaceInput label="Starting from" value={origin} onChange={setOrigin} placeholder="Town or address" suppressFor={CURRENT_LOCATION} />
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setOrigin(CURRENT_LOCATION)}>Use my location</button>
          </div>
          {error && <p role="alert" className="font-semibold text-danger lg:col-span-2">{error}</p>}
        </div>
      </div>
      <div className="lanes">
        <div className="lane-own pb-8"><Vehicle mode="4W" /></div>
      </div>
      <button type="submit" className="start-line" disabled={busy}>
        {busy ? 'Finding your location' : first ? 'Start my first trip' : 'Get directions'}
        <ArrowRightIcon className="size-8 shrink-0" aria-hidden="true" />
      </button>
    </form>
  );
}

function Beside({ asking }: { asking: boolean }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { trips, savedRoutes, isLoading, loadError } = useTrips();
  const startTrip = useStartTrip();
  const again = trips.filter((trip) => trip !== pickHomeTrip(trips)?.trip).slice(0, 2);
  const vehicles = [...(user?.fourWheelers ?? []), ...(user?.twoWheelers ?? [])];

  return (
    <div className="home-beside side-road flex min-h-full flex-col justify-between gap-12 pb-8 pt-4 lg:gap-10 lg:pt-10">
      <div className="space-y-12">
        {trips.length > 0 && (
          <div className="turnoffs">
            {asking
              ? <TurnOff to="Back to my trip" onClick={() => { void navigate('/'); }} />
              : <TurnOff to="Drive somewhere else" detail="Get directions to any place" onClick={() => { void navigate(DIRECTIONS); }} />}
          </div>
        )}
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
        {again.length > 0 && (
          <section aria-labelledby="home-again" className="home-again">
            <h2 id="home-again" className="t-title mb-5 pl-8">Drive again</h2>
            <ul className="turnoffs">
              {again.map((trip) => (
                <li key={trip.id}>
                  <TurnOff to={trip.to} detail={`from ${trip.from}, ${trip.date}`} onClick={() => startTrip(trip.from, trip.to)} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <Land className="hidden min-h-20 flex-1 lg:block" />

      <div className="space-y-4 pr-4 lg:pl-8">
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
