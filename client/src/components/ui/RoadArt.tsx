import { Vehicle } from '../road/Vehicle';

interface RoadArtProps {
  className?: string;
  /** Current stage (1-based) in a multi-stage setup flow. */
  stage?: number;
  totalStages?: number;
  /** Which vehicle waits on the starting tarmac. */
  vehicleMode?: '4W' | '2W';
}

const STOP_POSITIONS: ReadonlyArray<number> = [20, 50, 80];

/**
 * Overhead starting road strip. On login the vehicle waits behind the white
 * start bar; during signup and profile setup it moves up to the active stop.
 */
export function RoadArt({ className = '', stage, totalStages, vehicleMode = '4W' }: RoadArtProps) {
  const isFlow = stage !== undefined && totalStages !== undefined && totalStages > 1;
  const clamped = isFlow ? Math.min(Math.max(stage, 1), totalStages) : 1;
  const stops = isFlow
    ? Array.from({ length: totalStages }, (_, i) => {
        const position = totalStages === 3 ? STOP_POSITIONS[i] : 20 + (i / (totalStages - 1)) * 60;
        const stepNum = i + 1;
        const state = stepNum < clamped ? 'done' : stepNum === clamped ? 'current' : 'next';
        return { position, state, stepNum };
      })
    : [];

  const vehicleBottom = isFlow ? stops[clamped - 1].position - 10 : 12;

  return (
    <div className={`road-art ${className}`} aria-hidden="true">
      {isFlow ? (
        stops.map((stop) => (
          <span
            key={stop.stepNum}
            className="road-art-stop"
            data-state={stop.state}
            style={{ bottom: `${stop.position}%` }}
          />
        ))
      ) : (
        <>
          <span className="road-art-bar" style={{ bottom: '32%' }} />
          <span className="road-art-paint" style={{ bottom: '25%' }}>START</span>
        </>
      )}
      <div className="road-art-vehicle" style={{ bottom: `${vehicleBottom}%` }}>
        <Vehicle mode={vehicleMode} />
      </div>
    </div>
  );
}
