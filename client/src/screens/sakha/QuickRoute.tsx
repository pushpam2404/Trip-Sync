import { useRouteForm } from '../../hooks/useRouteForm';
import { CURRENT_LOCATION } from '../../services/location';
import { PlaceInput } from '../../components/ui/PlaceInput';
import { Notice } from '../../components/ui/Notice';
import { SwapIcon, LocateIcon, ArrowRightIcon } from '../../components/ui/icons';

/** Two ends of a road, asked in the order people say them. */
export function QuickRoute() {
  const { origin, destination, setOrigin, setDestination, busy, error, submit } = useRouteForm();

  return (
    <section id="panel-route" role="tabpanel" aria-labelledby="tab-route" className="min-h-0 flex-1 overflow-y-auto">
      <form onSubmit={submit} className="sk-route" noValidate>
        <div className="sk-ends">
          {error && <Notice>{error}</Notice>}
          <div>
            <PlaceInput label="From" value={origin} onChange={setOrigin} placeholder="Starting point" suppressFor={CURRENT_LOCATION} />
            <button type="button" className="btn btn-quiet btn-sm mt-1 -ml-2 text-paint" onClick={() => setOrigin(CURRENT_LOCATION)}>
              <LocateIcon className="size-4" aria-hidden="true" />
              Use my location
            </button>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm self-center text-paint"
            onClick={() => {
              setOrigin(destination);
              setDestination(origin);
            }}
          >
            <SwapIcon className="size-4" aria-hidden="true" />
            Swap
          </button>
          <PlaceInput label="To" value={destination} onChange={setDestination} placeholder="Where to?" />
        </div>
        <button type="submit" className="start-line" disabled={!destination.trim() || busy}>
          {busy ? 'Finding your location' : 'Choose how to travel'}
          {busy ? <span className="spinner" aria-hidden="true" /> : <ArrowRightIcon className="size-8 shrink-0" aria-hidden="true" />}
        </button>
      </form>
    </section>
  );
}
