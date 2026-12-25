import type { TravelMode } from '../../types';

const PICTURE: Record<TravelMode, string> = { '4W': 'car', '2W': 'bike', train: 'train', walking: 'walk' };

/**
 * What you are travelling in, photographed from above. `heading` is the way it drives on the page: the light
 * comes from the top left either way, so going down the page is its own picture (already the right way up for a car turned round).
 * Only the car and the bike have one.
 */
export function Vehicle({ mode, heading = 'up' }: { mode: TravelMode; heading?: 'up' | 'down' }) {
  return (
    <span className={`vehicle vehicle-seen vehicle-${PICTURE[mode]}`} data-heading={heading} aria-hidden="true">
      <span className="vehicle-body">
        {mode !== 'walking' && <span className="beam" />}
        <span className="vehicle-shadow" />
        <span className="vehicle-photo" />
      </span>
    </span>
  );
}
