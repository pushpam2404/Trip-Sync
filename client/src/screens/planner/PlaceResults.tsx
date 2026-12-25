import type { ReactNode } from 'react';
import { formatDistance } from '../../services/mapService';
import { Notice } from '../../components/ui/Notice';
import { RowSkeleton } from '../../components/ui/Skeleton';
import type { RankedPlace, useNearby } from './useNearby';

/** Search results as one table-like list: distance in its own column so places line up for comparing. */
export function PlaceResults({
  search,
  town,
  loadingLabel,
  emptyText,
  action,
}: {
  search: ReturnType<typeof useNearby>;
  town: string;
  loadingLabel: string;
  emptyText: string;
  action: (place: RankedPlace) => ReactNode;
}) {
  if (search.loading) { return <RowSkeleton rows={4} label={loadingLabel} />; }
  if (search.failed) {
    return (
      <Notice tone="info" action={<button type="button" className="btn btn-outline btn-sm" onClick={search.retry}>Try again</button>}>
        {emptyText}
      </Notice>
    );
  }
  return (
    <>
      {search.places[0]?.metres !== undefined && <p className="t-meta mb-1">Nearest first, in a straight line from {town}.</p>}
      <ul className="rows results" role="list">
        {search.places.map((place) => (
          <li key={place.id} className="result">
            {place.metres !== undefined && <span className="result-far tnum">{formatDistance(place.metres)}</span>}
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-tight">{place.name}</span>
              <span className="t-meta block truncate">{place.address || 'Address not listed'}</span>
            </span>
            {action(place)}
          </li>
        ))}
      </ul>
    </>
  );
}
