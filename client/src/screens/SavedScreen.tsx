import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useTrips } from '../contexts/TripContext';
import { m, AnimatePresence } from '../components/ui/motion';
import { ListSkeleton } from '../components/ui/Skeleton';
import { Notice } from '../components/ui/Notice';
import { useStartTrip } from '../hooks/useStartTrip';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { RouteTurnoff } from './RouteTurnoff';
import { SavedIcon, SwapIcon, TrashIcon, HotelIcon } from '../components/ui/icons';
import '../styles/routes.css';

export default function SavedScreen() {
  const { savedRoutes, removeRoute, reverseRoute, isLoading, loadError, reload } = useTrips();
  const startTrip = useStartTrip();
  const [query, setQuery] = useState('');
  const visibleRoutes = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) { return savedRoutes; }
    return savedRoutes.filter((route) => [route.origin, route.destination, route.stay]
      .some((place) => place?.toLocaleLowerCase().includes(needle)));
  }, [query, savedRoutes]);

  return (
    <div className="routes-screen mx-auto w-full max-w-5xl px-4 pb-10 pt-4 sm:px-8 sm:pt-8">
      <PageHeader title="Saved routes">
        {savedRoutes.length > 0 ? 'Routes you can leave the main road on and start right away.' : 'Places you have kept for another drive.'}
      </PageHeader>

      {isLoading && savedRoutes.length === 0 ? (
        <div className="side-road routes-state"><ListSkeleton rows={2} label="Loading saved routes" /></div>
      ) : loadError ? (
        <div className="side-road routes-state">
          <Notice action={<button type="button" className="btn btn-outline btn-sm" onClick={() => { void reload(); }}>Try again</button>}>{loadError}</Notice>
        </div>
      ) : savedRoutes.length === 0 ? (
        <EmptyState
          icon={SavedIcon}
          title="Nothing saved yet"
          action={<Link to="/planner" className="btn btn-primary">Open the planner</Link>}
        >
          Add a route in the trip planner and it will turn off the main road here.
        </EmptyState>
      ) : (
        <>
          {savedRoutes.length > 5 && (
            <div className="route-search-wrap">
              <label htmlFor="saved-route-search">Find a saved route</label>
              <input
                id="saved-route-search"
                className="route-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Place or starting point"
                autoComplete="off"
              />
              <p className="route-search-count" aria-live="polite">{visibleRoutes.length} of {savedRoutes.length} routes</p>
            </div>
          )}
          {visibleRoutes.length > 0 ? (
            <ul className="side-road turnoffs routes-list">
              <AnimatePresence initial={false}>
                {visibleRoutes.map((route) => (
                  <m.li
                    key={route.id}
                    className="routes-entry"
                    exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, transition: { duration: 0.18 } }}
                    style={{ overflow: 'hidden' }}
                  >
                    <RouteTurnoff
                      to={route.destination}
                      detail={`from ${route.origin}`}
                      aria-label={`Start route from ${route.origin} to ${route.destination}`}
                      onClick={() => startTrip(route.origin, route.destination)}
                    />
                    <div className="routes-entry-detail">
                      {route.stay && route.stay !== route.origin && (
                        <p className="routes-stay"><HotelIcon className="size-4 shrink-0" aria-hidden="true" />Stay: {route.stay}</p>
                      )}
                      <div className="routes-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => { void reverseRoute(route.id); }}>
                          <SwapIcon className="size-4" aria-hidden="true" />Reverse
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => { void removeRoute(route.id); }}
                          aria-label={`Delete route from ${route.origin} to ${route.destination}`}
                        >
                          <TrashIcon className="size-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
          ) : (
            <div className="side-road routes-no-results">
              <p>No saved routes match “{query.trim()}”.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setQuery('')}>Clear search</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
