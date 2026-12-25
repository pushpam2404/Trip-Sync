import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTrips } from '../../contexts/TripContext';
import { getCurrentAddress, CURRENT_LOCATION } from '../../services/location';
import { m } from '../../components/ui/motion';
import { PlaceInput } from '../../components/ui/PlaceInput';
import { Notice } from '../../components/ui/Notice';
import { Land } from '../../components/road/Land';
import { Vehicle } from '../../components/road/Vehicle';
import { RoadScreen } from '../../components/road/Road';
import { placeParts } from '../../components/road/placeNames';
import { ArrowRightIcon, CheckIcon, PlusIcon, LocateIcon } from '../../components/ui/icons';
import { PlanRoad } from './PlanRoad';
import { PlaceResults } from './PlaceResults';
import { useNearby } from './useNearby';

function Where({ step, next }: { step: number; next: string }) {
  return <p className="plan-where">Step {step} of 3. {next}</p>;
}

export default function PlannerScreen() {
  const navigate = useNavigate();
  const { trips, savedRoutes, saveRoute, removeRoute } = useTrips();
  const [params, setParams] = useSearchParams();

  const [destination, setDestination] = useState('');
  const [hasBookedStay, setHasBookedStay] = useState(false);
  const [bookedStay, setBookedStay] = useState('');
  const [selectedStay, setSelectedStay] = useState<{ id: string; name: string } | null>(null);
  const [customPlace, setCustomPlace] = useState('');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stayName = hasBookedStay ? bookedStay.trim() : selectedStay?.name ?? '';
  const town = placeParts(destination).name;

  // The step is in the URL, so Back goes to the previous step. A step whose earlier
  // answers are missing (page opened directly, or reloaded) falls back to the right one.
  const requested = Math.min(Math.max(Number(params.get('step')) || 1, 1), 3);
  const step = !destination.trim() ? 1 : requested === 3 && !stayName ? 2 : requested;
  const setStep = (next: number) => setParams(next === 1 ? {} : { step: String(next) });

  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) { return; }
    shownStep.current = step;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest' });
  }, [step]);

  const stays = useNearby(step === 2 && !hasBookedStay, destination, 'hotels and resorts');
  // OpenStreetMap search finds nothing for "tourist attractions"; the single word does match.
  const attractions = useNearby(step === 3, destination, 'attraction');

  const changeDestination = (value: string) => {
    setDestination(value);
    // A stay picked or typed for the previous town does not belong to the new one.
    if (value !== destination) {
      setSelectedStay(null);
      setBookedStay('');
    }
  };

  const nextFromDestination = async () => {
    setError(null);
    let place = destination.trim();
    if (!place) { return; }
    if (place === CURRENT_LOCATION) {
      setLocating(true);
      try {
        place = await getCurrentAddress();
        setDestination(place);
      } catch (error_) {
        setError(error_ instanceof Error ? error_.message : String(error_));
        setLocating(false);
        return;
      }
      setLocating(false);
    }
    setStep(2);
  };

  const isAdded = (name: string) => savedRoutes.some((r) => r.origin === stayName && r.destination === name);

  const toggleSaved = (name: string) => {
    const existing = savedRoutes.find((r) => r.origin === stayName && r.destination === name);
    if (existing) { void removeRoute(existing.id); }
    else { void saveRoute(stayName, name, stayName); }
  };

  const addCustomPlace = (event: FormEvent) => {
    event.preventDefault();
    const name = customPlace.trim();
    if (!name) { return; }
    if (!isAdded(name)) { void saveRoute(stayName, name, stayName); }
    setCustomPlace('');
  };

  const reset = () => {
    setDestination('');
    setHasBookedStay(false);
    setBookedStay('');
    setSelectedStay(null);
    void navigate('/');
  };

  const savedHere = stayName ? savedRoutes.filter((r) => r.origin === stayName).map((r) => r.destination) : [];

  const known = [...new Set([...trips.map((trip) => trip.to), ...savedRoutes.map((route) => route.destination)])].slice(0, 6);

  const panel = (
    <div className="plan-panel">
      {step === 1 && (
        <div className="plan-first">
          <form
            className="plan-step"
            onSubmit={(e) => {
              e.preventDefault();
              void nextFromDestination();
            }}
          >
            <div>
              <h2 ref={heading} tabIndex={-1} className="t-title">Choose a destination</h2>
              <Where step={1} next="Next, your stay." />
            </div>
            {error && <Notice>{error}</Notice>}
            <div>
              <PlaceInput label="Where are you going?" value={destination} onChange={changeDestination} onSelect={() => setStep(2)} placeholder="Lonavala, Goa, Manali" suppressFor={CURRENT_LOCATION} />
              <button type="button" className="btn btn-quiet btn-sm mt-1 -ml-2" onClick={() => changeDestination(CURRENT_LOCATION)}>
                <LocateIcon className="size-4" aria-hidden="true" />
                Use my location
              </button>
            </div>
            <div className="plan-actions">
              <button type="submit" className="btn btn-primary btn-block" disabled={!destination.trim() || locating}>
                {locating && <span className="spinner" aria-hidden="true" />}
                {locating ? 'Finding your location' : 'Next: choose a stay'}
              </button>
            </div>
          </form>
          {known.length > 0 && (
            <section aria-labelledby="plan-known" className="plan-known">
              <h2 id="plan-known" className="t-heading">From your trips and saved routes</h2>
              <ul className="rows">
                {known.map((place) => (
                  <li key={place}>
                    <button type="button" onClick={() => { changeDestination(place); setStep(2); }}>
                      {place}
                      <ArrowRightIcon className="size-5 shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="plan-step">
          <div>
            <h2 ref={heading} tabIndex={-1} id="stays-heading" className="t-title">{hasBookedStay ? 'Your stay' : `Stays near ${town}`}</h2>
            <Where step={2} next="Next, places to see." />
          </div>
          <div className="flex items-center justify-between gap-4">
            <label id="booked-label" className="font-semibold">I have already booked a stay</label>
            <button type="button" role="switch" aria-checked={hasBookedStay} aria-labelledby="booked-label" className="switch" onClick={() => setHasBookedStay((v) => !v)} />
          </div>

          {hasBookedStay ? (
            <PlaceInput label="Where are you staying?" value={bookedStay} onChange={setBookedStay} placeholder="Hotel or area" queryBias={destination ? ` near ${destination}` : ''} />
          ) : (
            <section aria-labelledby="stays-heading">
              <PlaceResults
                search={stays}
                town={town}
                loadingLabel="Looking for stays"
                emptyText="No stays found nearby. Try again, or turn on the switch above and type your stay."
                action={(place) => {
                  const picked = selectedStay?.id === place.id;
                  return (
                    <button type="button" aria-pressed={picked} className="btn btn-outline btn-sm pick" onClick={() => {
                      setSelectedStay({ id: place.id, name: place.name });
                      setStep(3);
                    }}>
                      {picked ? 'Selected' : 'Stay here'}
                    </button>
                  );
                }}
              />
            </section>
          )}

          <div className="plan-actions">
            <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>Back</button>
            {stayName || hasBookedStay ? (
              <button type="button" className="btn btn-primary flex-1" disabled={!stayName} onClick={() => setStep(3)}>Next: find places</button>
            ) : (
              <p className="t-meta self-center">Pick a stay to go on.</p>
            )}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="plan-step">
          <section aria-labelledby="places-heading">
            <h2 ref={heading} tabIndex={-1} id="places-heading" className="t-title">Places near {town}</h2>
            <Where step={3} next="Last step." />
            <p className="mb-3 mt-2 text-ink-soft">Add the ones you like. Each becomes a saved route starting from {stayName}.</p>
            <PlaceResults
              search={attractions}
              town={town}
              loadingLabel="Looking for places"
              emptyText="No places found for this destination. You can add one by name below."
              action={(place) => {
                const added = isAdded(place.name);
                return (
                  <button
                    type="button"
                    className="icon-btn pick border-2 border-line-strong"
                    onClick={() => toggleSaved(place.name)}
                    aria-pressed={added}
                    aria-label={added ? `Remove ${place.name} from saved routes` : `Save route to ${place.name}`}
                  >
                    {/* the tick pops in when a place is saved, confirming the tap */}
                    <m.span key={String(added)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }} className="grid place-items-center">
                      {added ? <CheckIcon className="size-5" /> : <PlusIcon className="size-5" />}
                    </m.span>
                  </button>
                );
              }}
            />
          </section>

          <form onSubmit={addCustomPlace}>
            <label htmlFor="custom-place" className="field-label">Add a place by name</label>
            <div className="flex gap-2">
              <input id="custom-place" className="input flex-1" value={customPlace} onChange={(e) => setCustomPlace(e.target.value)} placeholder="Venna Lake" maxLength={120} />
              <button type="submit" className="btn btn-outline" disabled={!customPlace.trim()}>
                <PlusIcon className="size-4" aria-hidden="true" />
                Add
              </button>
            </div>
            <p className="field-hint">
              {savedHere.length > 0 && `${savedHere.length} saved from this stay so far. `}
              <Link to="/saved" className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">See saved routes</Link>
            </p>
          </form>

          <div className="plan-actions">
            <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>Back</button>
            <button type="button" className="btn btn-primary flex-1" onClick={reset}>Finish planning</button>
          </div>
        </div>
      )}
      <Land className="plan-land" />
    </div>
  );

  return (
    <div className="planner h-full">
      <RoadScreen title="Plan a trip" land={panel}>
        <PlanRoad step={step} destination={destination === CURRENT_LOCATION ? 'Your location' : destination.trim()} stay={stayName} places={savedHere} />
        <div className="plan-car" aria-hidden="true"><Vehicle mode="4W" /></div>
      </RoadScreen>
    </div>
  );
}
