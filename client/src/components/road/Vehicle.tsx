import type { TravelMode } from '../../types';
import { TrainIcon, WalkIcon } from '../ui/icons';

/**
 * What you are travelling in, photographed from above. `heading` is the way it drives on the page: the light
 * comes from the top left either way, so going down the page is its own picture (already the right way up for a car turned round).
 */
export function Vehicle({ mode, heading = 'up' }: { mode: TravelMode; heading?: 'up' | 'down' }) {
  if (mode === 'train' || mode === 'walking') {
    const Icon = mode === 'train' ? TrainIcon : WalkIcon;
    return <Icon className="vehicle vehicle-body h-auto" strokeWidth={1.5} aria-hidden="true" />;
  }
  return (
    <span className={`vehicle vehicle-seen vehicle-${mode === '4W' ? 'car' : 'bike'}`} data-heading={heading} aria-hidden="true">
      <span className="vehicle-body">
        <span className="beam" />
        <span className="vehicle-shadow" />
        <span className="vehicle-photo" />
      </span>
    </span>
  );
}
