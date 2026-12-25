import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useNavigation } from '../contexts/NavigationContext';
import { useTrips } from '../contexts/TripContext';
import { useMap } from '../hooks/useMap';
import { calculateDistance, formatDistance, formatDuration, getDirections } from '../services/mapService';
import type { RouteResult } from '../services/mapService';
import type { LatLng, WaypointStop } from '../types';
import { AddStopSheet } from '../components/map/AddStopSheet';
import { DriveRoad } from '../components/map/DriveRoad';
import { DriveSign } from '../components/map/DriveSign';
import { StepList } from '../components/map/StepList';
import { toDriveSteps } from '../components/map/driveSteps';
import { placeParts } from '../components/road/placeNames';
import { Notice } from '../components/ui/Notice';
import { Spinner } from '../components/ui/Spinner';
import { Plate } from '../components/ui/Plate';
import { Sheet } from '../components/ui/Sheet';
import { PlusIcon, CloseIcon, LocateIcon, RouteIcon } from '../components/ui/icons';

const MODE_LABEL = { '4W': 'Car', '2W': 'Bike', train: 'Train', walking: 'Walking' } as const;

const MAP_CONTAINER_ID = 'tripsync-nav-map';

export default function NavigationScreen() {
  const { origin, destination, mode, travelers, vehicleNumber, endNavigation } = useNavigation();
  const { addTrip } = useTrips();

  // The route and the stops it goes through, which lag behind `waypoints` while a new route loads.
  const [plan, setPlan] = useState<{ route: RouteResult; stops: Array<WaypointStop> } | null>(null);
  const route = plan?.route ?? null;
  const [routeError, setRouteError] = useState<string | null>(null);
  const [waypoints, setWaypoints] = useState<Array<WaypointStop>>([]);
  const [position, setPosition] = useState<LatLng | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationRetry, setLocationRetry] = useState(0);
  const [routeRetry, setRouteRetry] = useState(0);
  const [stepIndex, setStepIndex] = useState(1);
  const [addingStop, setAddingStop] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [ending, setEnding] = useState(false);

  const { mapEl, mapReady, loadError, followUser, recenter } = useMap({
    containerId: MAP_CONTAINER_ID,
    route,
    waypoints,
    position,
  });

  // Route
  useEffect(() => {
    let cancelled = false;
    setRouteError(null);
    void getDirections(origin, destination, waypoints).then((result) => {
      if (cancelled) { return; }
      if (result) {
        setPlan({ route: result, stops: waypoints });
        setStepIndex(Math.min(1, Math.max(0, result.steps.length - 1)));
      } else {
        setRouteError('Could not find a route between these places. Check the names and try again.');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [origin, destination, waypoints, routeRetry]);

  // Device position
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError('This browser cannot share your location, so live guidance is off.');
      return;
    }
    setLocationError(null);
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setPosition({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocationError(null);
      },
      (err) => setLocationError(err.code === 1 ? 'Location access is blocked. Allow it in your browser site settings to get live guidance.' : 'Could not read your location.'),
      { enableHighAccuracy: true, maximumAge: 5000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [locationRetry]);

  // Advance to the next instruction once the current turn is reached
  useEffect(() => {
    if (!route || !position) { return; }
    const step = route.steps[stepIndex];
    if (step && stepIndex < route.steps.length - 1 && calculateDistance(position, step.location) < 40) {
      setStepIndex((i) => i + 1);
    }
  }, [position, route, stepIndex]);

  const finish = () => {
    // If the route never loaded, still log the trip as planned rather than dropping it.
    if (route || routeError) {
      void addTrip({
        from: origin,
        to: destination,
        mode: mode ?? '4W',
        travelers,
        vehicleNumber: vehicleNumber ?? undefined,
        duration: route ? formatDuration(route.duration) : undefined,
        stops: waypoints,
      });
    }
    endNavigation();
  };

  const steps = useMemo(() => (plan ? toDriveSteps(plan.route, plan.stops, origin, destination) : null), [plan, origin, destination]);

  if (!origin || !destination) { return <Navigate to="/" replace />; }

  const step = steps?.[stepIndex];
  // Without a GPS fix, measure from where the route starts.
  const metresToNext = step && route ? calculateDistance(position ?? route.path[0], step.location) : 0;
  const metresLeft = steps?.slice(stepIndex).reduce((sum, s) => sum + s.distance, metresToNext) ?? 0;
  const secondsLeft = route ? route.duration * Math.min(1, metresLeft / Math.max(1, route.distance)) : 0;
  const arriveBy = route && new Date(Date.now() + secondsLeft * 1000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const rerouting = plan !== null && plan.stops !== waypoints && !routeError;
  const unreachedStop = plan && routeError && waypoints.length > plan.stops.length ? waypoints.at(-1) : undefined;
  const removeStop = (index: number) => setWaypoints((prev) => prev.filter((_, i) => i !== index));

  const retryRoute = (
    <button type="button" className="btn btn-outline" onClick={() => setRouteRetry((n) => n + 1)}>
      Try again
    </button>
  );

  const notices = (
    <>
      {rerouting && <div className="callout"><Spinner label="Updating the route" /></div>}
      {unreachedStop && (
        <Notice
          action={
            <button type="button" className="btn btn-outline" onClick={() => removeStop(waypoints.length - 1)}>
              Remove stop
            </button>
          }
        >
          No route found through {unreachedStop.name}. The directions still show your earlier route.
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
      <DriveSign
        title={`${placeParts(origin).name} to ${placeParts(destination).name}`}
        step={step}
        then={steps?.[stepIndex + 1]}
        metres={metresToNext}
        live={position !== null}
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
            <p className="font-display text-xl font-bold">{position ? 'You are here' : locationError ? 'Start of your route' : 'Finding where you are'}</p>
            <p>From {placeParts(origin).name}</p>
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
        <div ref={mapEl} id={MAP_CONTAINER_ID} className={`absolute inset-0 ${mapReady ? '' : 'hidden'}`} />
        {!mapReady && !loadError && <div className="grid h-full place-items-center p-6"><Spinner label="Loading the map" /></div>}
        {!loadError && <div className="drive-notices">{notices}</div>}
        {mapReady && !followUser && position && (
          <button type="button" onClick={recenter} className="btn btn-outline absolute bottom-4 right-4 z-10 size-16 bg-surface p-0!" aria-label="Centre the map on my location">
            <LocateIcon className="size-7" />
          </button>
        )}
      </div>

      <div className="drive-land">
        {!(routeError && !route) && (
          <dl className="drive-facts tnum">
            <div>
              <dt>Arrive by</dt>
              <dd className="drive-arrive">{arriveBy ?? <span className="skeleton block h-9 w-32" />}</dd>
            </div>
            <div>
              <dt>Whole trip</dt>
              <dd>{route ? `${formatDistance(route.distance)}, ${formatDuration(route.duration)}` : <span className="skeleton block h-6 w-28" />}</dd>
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
        <p className="mb-5 text-ink-soft">Directions stop and the trip is saved in Past trips.</p>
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
