import type { ReactNode } from 'react';
import { formatDistance } from '../../services/mapService';
import type { DriveStep } from './driveSteps';
import { StepIcon } from './StepList';

interface DriveSignProps {
  title: string;
  step?: DriveStep;
  /** The step after this one. */
  then?: DriveStep;
  metres: number;
  /** False without a GPS fix, when distances are measured from where the route starts. */
  live: boolean;
  /** Shown while there is no turn to show. */
  waiting: ReactNode;
}

/** The overhead sign: the next turn, readable in one glance, and the one after it. */
export function DriveSign({ title, step, then, metres, live, waiting }: DriveSignProps) {
  return (
    <header className="drive-sign on-dark">
      <h1 className="sr-only">{title}</h1>
      <div className="gantry">
        <div className="gantry-board">
          {step ? (
            <>
              <StepIcon step={step} className="drive-sign-arrow" strokeWidth={3} />
              <div className="min-w-0 flex-1" aria-live="polite">
                <p className="drive-sign-distance tnum">
                  {formatDistance(metres)}{' '}
                  {!live && <span className="drive-sign-from">from the start</span>}
                </p>
                <p className="drive-sign-road">{step.text}</p>
              </div>
              {then && (
                <p className="drive-sign-then tnum">
                  Then
                  <StepIcon step={then} className="size-6 shrink-0" strokeWidth={3} />
                  <span className="sr-only">{then.text}</span>
                  {step.distance > 0 && <span>after {formatDistance(step.distance)}</span>}
                </p>
              )}
            </>
          ) : waiting}
        </div>
      </div>
    </header>
  );
}
