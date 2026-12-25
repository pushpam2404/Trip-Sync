import type { ReactNode } from 'react';
import { RouteLine } from '../ui/RouteLine';

interface TripRoadProps {
  /** Heading on the sign above the road, e.g. "Next trip". */
  title: string;
  /** Names the section for screen readers. */
  id: string;
  from?: string;
  to?: string;
  meta?: ReactNode;
  action?: ReactNode;
  state?: 'ready' | 'loading' | 'empty';
}

/** A trip drawn as a stretch of highway under its own sign. */
export function TripRoad({ title, id, from, to, meta, action, state = 'ready' }: TripRoadProps) {
  return (
    <section className="trip-road on-asphalt" aria-labelledby={id} aria-busy={state === 'loading'}>
      <div className="gantry m-2">
        <div className="gantry-face flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id={id} className="t-heading text-2xl">{title}</h2>
          {meta && <p className="tnum font-semibold text-white/90">{meta}</p>}
        </div>
      </div>
      <div className="px-4 pb-4 pt-3">
        {state === 'loading' ? (
          <p className="py-10 text-white/80" role="status">Loading your trips</p>
        ) : (
          <RouteLine
            key={`${from}-${to}`}
            from={<span className="block font-display text-2xl font-bold">{state === 'empty' ? 'Where you are' : from}</span>}
            to={<span className="block font-display text-2xl font-bold">{state === 'empty' ? 'Where to?' : to}</span>}
          />
        )}
        {action && <div className="mt-4 flex flex-wrap gap-3">{action}</div>}
      </div>
    </section>
  );
}
