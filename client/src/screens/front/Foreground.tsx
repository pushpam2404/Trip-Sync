import { memo } from 'react';
import { Tree } from '../../components/road/Tree';
import type { Planted } from './planting';

/** What stands taller than the road: it passes over the car, and faster than the tarmac does. */
export const Foreground = memo(({ trees }: { trees: Array<Planted> }) => (
  <div className="foreground" aria-hidden="true">
    {trees.map(({ x, y, size, depth, kind, field }) => (
      <div key={y} data-depth={depth} className={`planted leaf-${field}`} style={{ left: x - size / 2, top: y - size / 2, width: size, height: size }}>
        <Tree kind={kind} />
      </div>
    ))}
  </div>
));
Foreground.displayName = 'Foreground';

const PALMS = [
  { left: '-4vw', top: '58vh', size: '20vw', depth: 1.3 },
  { left: '12vw', top: '84vh', size: '14vw', depth: 1.5 },
  { left: '87vw', top: '8vh', size: '17vw', depth: 1.35 },
  { left: '83vw', top: '78vh', size: '24vw', depth: 1.6 },
];

/** Palms along the Mumbai seafront, near enough to hang over the road you start on. */
export function Shore() {
  return (
    <div className="shore leaf-dawn" aria-hidden="true">
      {PALMS.map(({ left, top, size, depth }) => (
        <div key={left} data-depth={depth} className="planted" style={{ left, top, width: size, height: size }}><Tree kind="palm" /></div>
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
        <span className="coach loco" />
        {Array.from({ length: 7 }, (_, i) => <span key={i} className="coach" />)}
      </div>
      <div className="rail-wire" />
    </div>
  );
}

const RIDGES = [
  { depth: 1.05, d: 'M0 150C180 60 330 190 520 110S860 20 1050 120S1330 60 1440 130V900C1290 990 1120 860 930 930S560 1000 390 900S130 960 0 880Z' },
  { depth: 1.28, d: 'M0 330C150 260 300 380 470 290S800 210 980 310S1300 250 1440 320V760C1260 830 1130 700 960 770S600 820 430 730S150 790 0 720Z' },
  { depth: 1.6, d: 'M-40 500C100 450 240 540 400 470S720 420 900 490S1240 450 1480 500V640C1300 690 1150 610 980 650S640 690 460 620S170 670 -40 610Z' },
];

const RIDGE_TREES = [[4, 62, 11], [15, 30, 8], [27, 70, 9], [38, 38, 12], [52, 66, 8], [61, 32, 9], [73, 60, 13], [88, 36, 10]];

/** The top of the ghat slides over the whole window. You go in on the green side and come out at sunset. */
export function Ridge() {
  return (
    <div className="ridge" data-solid aria-hidden="true">
      {RIDGES.map(({ depth, d }, i) => (
        <svg key={depth} data-depth={depth} className={`ridge-${i + 1}`} viewBox="0 0 1440 1000" preserveAspectRatio="none">
          <path className="ridge-shadow" d={d} transform="translate(0 26)" />
          <path className="ridge-land" d={d} />
          <path className="ridge-line" d={d} transform="translate(0 42) scale(1 0.92)" />
          <path className="ridge-line" d={d} transform="translate(0 95) scale(1 0.82)" />
        </svg>
      ))}
      {RIDGE_TREES.map(([left, top, size], i) => (
        <div key={left} data-depth={1.3} className={`planted ${i % 2 ? 'leaf-ghat' : 'leaf-dusk'}`} style={{ left: `${left}%`, top: `${top}%`, width: `${size}vw`, height: `${size}vw` }}>
          <Tree kind={i % 3 ? 'round' : 'wide'} />
        </div>
      ))}
    </div>
  );
}
