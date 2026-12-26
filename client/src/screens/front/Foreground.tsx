import { memo } from 'react';
import { Tree } from '../../components/road/Tree';
import type { Planted } from './planting';

/** What stands taller than the road: it passes over the car, and faster than the tarmac does. */
export const Foreground = memo(({ trees }: { trees: Array<Planted> }) => (
  <div className="foreground" aria-hidden="true">
    {trees.map(({ x, y, size, depth, kind, pick, field }) => (
      <div key={pick} data-depth={depth} className={`planted leaf-${field}`} style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}>
        <Tree kind={kind} pick={pick} />
      </div>
    ))}
  </div>
));
Foreground.displayName = 'Foreground';

const PALMS = [
  { left: '-4vw', top: '58vh', size: '20vw', depth: 1.3 },
  { left: '6vw', top: '88vh', size: '13vw', depth: 1.5 },
  { left: '87vw', top: '8vh', size: '17vw', depth: 1.35 },
  { left: '83vw', top: '78vh', size: '24vw', depth: 1.6 },
];

/** Palms along the Mumbai seafront, near enough to hang over the road you start on. */
export function Shore() {
  return (
    <div className="shore leaf-dawn" aria-hidden="true">
      {PALMS.map(({ left, top, size, depth }, i) => (
        <div key={left} data-depth={depth} className="planted" style={{ left, top, width: size, height: size }}><Tree kind="palm" pick={i} /></div>
      ))}
    </div>
  );
}

/** The Mumbai to Nashik railway climbs the same ghat. Scrolling runs the train; the car goes under it. */
export function RailBridge() {
  return (
    <div className="rail" data-solid aria-hidden="true">
      <div className="rail-deck" />
      <div className="train" data-across="0.9">
        {Array.from({ length: 6 }, (_, i) => <span key={i} className="coach" />)}
        <span className="coach loco" />
      </div>
      <div className="rail-wire" />
    </div>
  );
}

/** The top of the ghat slides over the whole window. You go in on the green side and come out at sunset. */
export function Ridge() {
  return (
    <div className="ridge" data-solid aria-hidden="true">
      <div className="ridge-forest" data-depth="1.05" />
      <div className="ridge-crest" data-depth="1.28" />
      <div className="ridge-trees" data-depth="1.6" />
    </div>
  );
}
