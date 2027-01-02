import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useNavigation } from '../contexts/NavigationContext';
import { useTrips } from '../contexts/TripContext';
import { useMap } from '../hooks/useMap';
import { useDriveRoute } from '../hooks/useDriveRoute';
import { breakSeconds, calculateDistance, formatDistance, formatDuration, reverseGeocode } from '../services/mapService';
import type { WaypointStop } from '../types';
import type { Fix } from '../components/map/progress';
import { AddStopSheet } from '../components/map/AddStopSheet';
import { DriveRoad } from '../components/map/DriveRoad';
import { DriveSign } from '../components/map/DriveSign';
import { StepList } from '../components/map/StepList';
import { toDriveSteps } from '../components/map/driveSteps';
import { Land } from '../components/road/Land';
import { placeParts } from '../components/road/placeNames';
import { Notice } from '../components/ui/Notice';
import { Spinner } from '../components/ui/Spinner';
import { Plate } from '../components/ui/Plate';
import { Sheet } from '../components/ui/Sheet';
import { PlusIcon, CloseIcon, LocateIcon, RouteIcon } from '../components/ui/icons';

const MODE_LABEL = { '4W': 'Car', '2W': 'Bike', train: 'Train', walking: 'Walking' } as const;

/** Further from the start than this, you are planning, not setting out. */
const SETTING_OUT = 2000;

const MAP_CONTAINER_ID = 'tripsync-nav-map';

export default function NavigationScreen() {
  const { origin, destination, mode, travelers, vehicleNumber, setOrigin, endNavigation } = useNavigation();
  const { addTrip } = useTrips();

  const [waypoints, setWaypoints] = useState<Array<WaypointStop>>([]);
  const [position, setPosition] = useState<Fix | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationRetry, setLocationRetry] = useState(0);
  const [addingStop, setAddingStop] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [ending, setEnding] = useState(false);
  const [relocating, setRelocating] = useState(false);
  const [relocateFailed, setRelocateFailed] = useState(false);

  const { plan, routeError, retry, progress, stepIndex } = useDriveRoute(origin, destination, waypoints, position);
  const route = plan?.route ?? null;

  const { mapEl, mapReady, loadError, followUser, recenter } = useMap({
    containerId: MAP_CONTAINER_ID,
    route,
    waypoints,
    position,
  });

  // Device position
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('This browser can’t share your location, so directions won’t follow you.');
      return;
    }
    setLocationError(null);
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy });
        setLocationError(null);
      },
      (err) => setLocationError(err.code === 1 ? 'Location is blocked. Allow it in your browser’s site settings so directions can follow you.' : 'Couldn’t get your location.'),
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [locationRetry]);

  // Set out again from the road, the route is only the rest of the trip.
  const whole = route && { distance: route.distance + (plan?.before?.distance ?? 0), duration: route.duration + (plan?.before?.duration ?? 0) };

  const startFromHere = async (here: Fix) => {
    setRelocating(true);
    const address = await reverseGeocode(here.lat, here.lng);
    setRelocateFailed(!address);
    if (address) { setOrigin(address); }
    setRelocating(false);
  };

  const finish = () => {
    // If the route never loaded, still log the trip as planned rather than dropping it.
    if (route || routeError) {
      void addTrip({
        from: origin,
        to: destination,
        mode: mode ?? '4W',
        travelers,
        vehicleNumber: vehicleNumber ?? undefined,
        duration: whole ? formatDuration(whole.duration) : undefined,
        stops: waypoints,
      });
    }
    endNavigation();
  };

  const steps = useMemo(() => (plan ? toDriveSteps(plan.route, plan.stops, plan.before ? 'where you are' : origin, destination) : null), [plan, origin, destination]);

  if (!origin || !destination) { return <Navigate to="/" replace />; }

  const step = steps?.[stepIndex];
  const toStart = position && plan && progress.along === null ? calculateDistance(position, plan.route.path[0]) : 0;
  const notThereYet = toStart > SETTING_OUT;
  // On the route, not at its start yet, or with no GPS, measure along the road. Off it, all that is known is how far away the turn is.
  const offRoute = position !== null && !progress.onRoute && !notThereYet;
  const roadToNext = plan ? Math.max(0, plan.track.stepAt[stepIndex] - (progress.along ?? 0)) : 0;
  const metresToNext = step && offRoute ? calculateDistance(position, step.location) : roadToNext;
  const metresLeft = steps?.slice(stepIndex).reduce((sum, s) => sum + s.distance, metresToNext) ?? 0;
  const secondsLeft = route ? route.duration * Math.min(1, metresLeft / Math.max(1, route.distance)) : 0;
  const resting = mode === 'train' || mode === 'walking' ? 0 : breakSeconds(secondsLeft);
  const arrival = route && new Date(Date.now() + (secondsLeft + resting) * 1000);
  const arriveBy = arrival?.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const arriveDay = arrival && arrival.toDateString() !== new Date().toDateString() ? arrival.toLocaleDateString('en-IN', { weekday: 'long' }) : null;
  const rerouting = plan !== null && (plan.asked !== waypoints || plan.origin !== origin) && !routeError;
  const unreachedStop = plan && routeError && waypoints.length > plan.asked.length ? waypoints.at(-1) : undefined;
  const removeStop = (index: number) => setWaypoints((prev) => prev.filter((_, i) => i !== index));

  const retryRoute = (
    <button type="button" className="btn btn-outline" onClick={retry}>
      Try again
    </button>
  );

  const notices = (
    <>
      {rerouting && <div className="callout"><Spinner label="Updating the route" /></div>}
      {position && notThereYet && !rerouting && !routeError && (
        <Notice
          tone="info"
          action={
            <button type="button" className="btn btn-outline" disabled={relocating} onClick={() => { void startFromHere(position); }}>
              {relocating ? 'Finding your address' : 'Start from my location'}
            </button>
          }
        >
          {relocateFailed
            ? 'Couldn’t find an address for where you are. Try again in a moment.'
            : `This route starts in ${placeParts(origin).name}, ${formatDistance(toStart)} from you.`}
        </Notice>
      )}
      {unreachedStop && (
        <Notice
          action={
            <button type="button" className="btn btn-outline" onClick={() => removeStop(waypoints.length - 1)}>
              Remove stop
            </button>
          }
        >
          No route found through {unreachedStop.name}. You’re still seeing the earlier route.
        </Notice>
      )}
      {routeError && !unreachedStop && (plan || !loadError) && <Notice action={retryRoute}>{routeError}</Notice>}
      {locationError && !routeError && (
        <Notice
          action={
            <button type="button" className="btn btn-outline" onClick={() => setLocationRetry((n) => n + 1)}>
              Try again
            </button>
          }
        >
          {locationError}
        </Notice>
      )}
    </>
  );

  return (
    <div className="drive" data-map={loadError ? 'off' : 'on'}>
      <div className="road-verge drive-verge"><Land trees={[[60, 52, 8, 'wide'], [12, 68, 5, 'round'], [78, 90, 6, 'round']]} /></div>
      <DriveSign
        title={`${placeParts(origin).name} to ${placeParts(destination).name}`}
        step={step}
        then={steps?.[stepIndex + 1]}
        metres={metresToNext}
        live={position !== null && !notThereYet}
        waiting={<p className="drive-sign-wait" role="status">{routeError ? 'No route found' : 'Finding the route'}</p>}
      />

      <DriveRoad
        steps={steps}
        current={stepIndex}
        metresToNext={metresToNext}
        metresLeft={metresLeft}
        destination={destination}
        mode={mode ?? '4W'}
        here={
          <>
            <p className="font-display text-xl font-bold">{notThereYet || (!position && locationError) ? 'Start of your route' : position ? 'You are here' : 'Finding where you are'}</p>
            <p>From {placeParts(origin).name}{notThereYet && `, ${formatDistance(toStart)} from you`}</p>
            <p>{MODE_LABEL[mode ?? '4W']}, {travelers} traveller{travelers === 1 ? '' : 's'}</p>
          </>
        }
      >
        {routeError ? (
          <div className="barrier drive-closed" role={loadError ? 'alert' : undefined}>
            {loadError && (
              <div className="mt-4 space-y-4">
                <p className="text-lg font-semibold">{routeError}</p>
                {retryRoute}
              </div>
            )}
          </div>
        ) : (
          <div className="drive-waiting" aria-hidden="true">
            <div className="skeleton bg-white/20" />
            <div className="skeleton bg-white/20" />
            <div className="skeleton bg-white/20" />
          </div>
        )}
      </DriveRoad>

      <div className="drive-map">
        {/* Sized, not pinned: the map SDK's own styles turn off absolute positioning here. */}
        <div ref={mapEl} id={MAP_CONTAINER_ID} className={`size-full ${mapReady ? '' : 'hidden'}`} />
        {!mapReady && !loadError && <div className="grid h-full place-items-center p-6"><Spinner label="Loading the map" /></div>}
        {!loadError && <div className="drive-notices">{notices}</div>}
        {mapReady && !followUser && position && (
          <button type="button" onClick={recenter} className="drive-recentre btn btn-outline absolute bottom-4 right-4 z-10 size-16 bg-surface p-0!" aria-label="Centre the map on my location">
            <LocateIcon className="size-7" />
          </button>
        )}
      </div>

      <div className="drive-land">
        {!(routeError && !route) && (
          <dl className="drive-facts tnum">
            <div>
              <dt>{arriveDay ? `Arrive ${arriveDay} by` : 'Arrive by'}{resting > 0 && `, with ${formatDuration(resting)} of breaks`}</dt>
              <dd className="drive-arrive">{arriveBy ?? <span className="skeleton block h-9 w-32" />}</dd>
            </div>
            <div>
              <dt>Whole trip</dt>
              <dd>{whole ? `${formatDistance(whole.distance)}, ${formatDuration(whole.duration)}` : <span className="skeleton block h-6 w-28" />}</dd>
            </div>
          </dl>
        )}

        {loadError && (
          <div className="space-y-3">
            <Notice tone="info">
              <details>
                <summary className="-my-2.5 cursor-pointer py-2.5 font-semibold">{route ? 'No map right now. The directions still work.' : 'No map right now.'}</summary>
                <p className="mt-2.5">{loadError.message}</p>
              </details>
            </Notice>
            {notices}
          </div>
        )}

        {(vehicleNumber || waypoints.length > 0) && (
          <div className="drive-carry">
            {vehicleNumber && <Plate reg={vehicleNumber} />}
            {waypoints.length > 0 && (
              <ul className="contents" aria-label="Stops">
                {waypoints.map((w, i) => (
                  <li key={`${w.name}-${i}`} className="flex max-w-full items-center font-semibold">
                    <span className="truncate">{w.name}</span>
                    <button type="button" className="icon-btn shrink-0 text-ink" onClick={() => removeStop(i)} aria-label={`Remove stop ${w.name}`}>
                      <CloseIcon className="size-5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <Land className="drive-country" />

        <div className="drive-actions">
          {steps && (
            <button type="button" className="btn btn-outline" onClick={() => setShowSteps(true)}>
              <RouteIcon className="size-5" aria-hidden="true" />
              Steps
            </button>
          )}
          <button type="button" className="btn btn-outline" onClick={() => setAddingStop(true)}>
            <PlusIcon className="size-5" aria-hidden="true" />
            Add stop
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setEnding(true)}>
            End trip
          </button>
        </div>
      </div>

      <Sheet open={showSteps} onClose={() => setShowSteps(false)} title="Directions">
        {steps && <StepList steps={steps} current={stepIndex} />}
        {steps && (
          <p className="mt-4 text-sm text-ink-soft">
            Route and places from OpenStreetMap contributors, routed by OSRM.
          </p>
        )}
      </Sheet>

      <Sheet open={ending} onClose={() => setEnding(false)} title="End this trip?">
        <p className="mb-5 text-ink-soft">The trip will be saved in Past trips.</p>
        <div className="flex gap-3 pb-1">
          <button type="button" className="btn btn-outline flex-1" onClick={() => setEnding(false)}>Keep driving</button>
          <button type="button" className="btn btn-danger flex-1" onClick={finish}>End trip</button>
        </div>
      </Sheet>

      <AddStopSheet
        open={addingStop}
        onClose={() => setAddingStop(false)}
        around={position ?? route?.path[0] ?? null}
        near={position ? 'you' : placeParts(origin).name}
        onAdd={(stop) => setWaypoints((prev) => [...prev, stop])}
      />
    </div>
  );
}
