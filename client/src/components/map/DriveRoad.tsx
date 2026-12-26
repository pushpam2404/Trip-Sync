import type { ReactNode } from 'react';
import { formatDistance } from '../../services/mapService';
import type { TravelMode } from '../../types';
import { KmStone } from '../road/KmStone';
import { RoadPaint } from '../road/Road';
import { placeParts } from '../road/placeNames';
import { Vehicle } from '../road/Vehicle';
import type { DriveStep } from './driveSteps';
import { StepIcon } from './StepList';

interface DriveRoadProps {
  /** Null while there is no route. */
  steps: Array<DriveStep> | null;
  current: number;
  metresToNext: number;
  metresLeft: number;
  destination: string;
  mode: TravelMode;
  /** Painted beside the vehicle. */
  here: ReactNode;
  /** What fills the road while there is no route. */
  children: ReactNode;
}

/** Each step with how far away it is, when the first is `metres` ahead. */
function withDistances(steps: Array<DriveStep>, metres: number) {
  let away = metres;
  return steps.map((step) => {
    const here = { step, away };
    away += step.distance;
    return here;
  });
}

/**
 * The road from where you are (bottom) to where you are going (top). Slim beside
 * the map it shows arrows and distances; given the whole width it spells them out.
 */
export function DriveRoad({ steps, current, metresToNext, metresLeft, destination, mode, here, children }: DriveRoadProps) {
  const ahead = withDistances(steps?.slice(current) ?? [], metresToNext);

  return (
    <section className="tarmac on-dark drive-road" aria-label="The road ahead">
      <div className="drive-end">
        <RoadPaint>{destination}</RoadPaint>
        <span aria-hidden="true">
          <KmStone place={placeParts(destination).name} cap={steps ? 'km left' : undefined} km={steps ? Math.ceil(metresLeft / 1000) : undefined} />
        </span>
      </div>
      {steps ? (
        // Keyed by turn, so the road moves up one step when a turn is behind you.
        <ol key={current} className="drive-ahead">
          {ahead.map(({ step, away }, i) => (
            <li key={i} aria-current={i === 0 ? 'step' : undefined}>
              <span className="drive-arrow">
                {step.kind === 'stop' && step.place
                  ? <span aria-hidden="true"><KmStone place={step.place} /></span>
                  : <StepIcon step={step} strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className="drive-distance tnum">{formatDistance(away)}</span>
                <span className="drive-wide leading-snug break-words">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      ) : children}
      <div className="drive-own">
        <Vehicle mode={mode} />
        <div className="drive-wide">{here}</div>
      </div>
    </section>
  );
}
