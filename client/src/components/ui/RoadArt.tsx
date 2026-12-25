import { Vehicle } from '../road/Vehicle';

interface RoadArtProps {
  className?: string;
  /** Current stage (1-based) in a multi-stage setup flow. */
  stage?: number;
  totalStages?: number;
  /** Which vehicle waits on the starting tarmac. */
  vehicleMode?: '4W' | '2W';
}

/**
 * Overhead starting road strip. On login the vehicle waits behind the white
 * start bar; during signup and profile setup it moves up to the active stop.
 */
export function RoadArt({ className = '', stage, totalStages, vehicleMode = '4W' }: RoadArtProps) {
  const isFlow = stage !== undefined && totalStages !== undefined && totalStages > 1;
  const clamped = isFlow ? Math.min(Math.max(stage, 1), totalStages) : 1;
  const stops = isFlow
    ? Array.from({ length: totalStages }, (_, i) => {
        const position = 20 + (i / (totalStages - 1)) * 60;
        const stepNum = i + 1;
        const state = stepNum < clamped ? 'done' : stepNum === clamped ? 'current' : 'next';
        return { position, state, stepNum };
      })
    : [];

  const vehicleBottom = isFlow ? stops[clamped - 1].position - 6 : 17;

  return (
    <div className={`road-art ${className}`} aria-hidden="true">
      {isFlow ? (
        stops.map((stop) => (
          <span key={stop.stepNum} data-state={stop.state} className="road-art-step">
            <span className="road-art-stop" data-state={stop.state} style={{ bottom: `${stop.position}%` }} />
            <span className="road-art-number" style={{ bottom: `${stop.position}%` }}>{stop.stepNum}</span>
          </span>
        ))
      ) : (
        <>
          <span className="road-art-bar" style={{ bottom: '58%' }} />
          <span className="road-art-paint" style={{ bottom: '36%' }}>START</span>
        </>
      )}
      <div className="road-art-vehicle" style={{ bottom: `${vehicleBottom}%` }}>
        <Vehicle mode={vehicleMode} />
      </div>
    </div>
  );
}
