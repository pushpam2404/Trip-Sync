import { headingAt, roadAt } from './roadShape';
import type { Anchor } from './roadShape';

interface Route { anchors: Array<Anchor>; park: number; width: number }

const LANE = 0.24;
const STEP = 16;
/** The vehicle is drawn in a 100 x 179 box; its shadow's box is this much larger, and the shadow falls this far. */
const THROW = { x: -0.078 * 265.9, y: -0.072 * 324.9 };

/** Where the car is in the window when the page has scrolled this far, for a car held `line` px down it. */
export function poseAt({ anchors, park, width }: Route, line: number, scroll: number) {
  const y = Math.min(park, line + scroll);
  const road = roadAt(anchors, y);
  const heading = headingAt(anchors, y);
  // A wide road is measured straight across the page, so it is narrower on the slant; the hairpins keep their width.
  const slant = road.w > width * 0.18 ? heading.y : 1;
  const size = Math.min(150, Math.max(22, road.w * 0.17 * slant));
  const lane = road.w * LANE * slant * slant;
  // Between 90 and 270, so it never jumps from 180 to -180 on the way through straight down.
  const turn = ((Math.atan2(heading.x, -heading.y) * 180) / Math.PI + 360) % 360;
  return { x: road.x + heading.y * lane, y: y - scroll - heading.x * lane, turn, scale: size / 100 };
}

type Pose = ReturnType<typeof poseAt>;

export const carTransform = ({ x, y, turn, scale }: Pose) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;

/** On a bend the shadow swings round the car to stay on the side away from the sun. */
export const shadowTransform = ({ turn }: Pose) => {
  const bend = turn - 180;
  return `rotate(${(-bend).toFixed(2)}deg) translate(${THROW.x.toFixed(1)}px, ${THROW.y.toFixed(1)}px) rotate(${bend.toFixed(2)}deg) translate(${(-THROW.x).toFixed(1)}px, ${(-THROW.y).toFixed(1)}px)`;
};

/** The whole drive as keyframes over `end` px of scrolling. */
export function rideFrames(route: Route, line: number, end: number) {
  const stops = Array.from({ length: Math.ceil(end / STEP) }, (_, i) => i * STEP);
  // Where it parks and where the page stops need a frame of their own, or the car would cut the corner.
  const scrolls = [...new Set([...stops, Math.min(end, Math.max(0, route.park - line)), end])].sort((a, b) => a - b);
  const poses = scrolls.map((scroll) => ({ offset: scroll / end, pose: poseAt(route, line, scroll) }));
  return {
    car: poses.map(({ offset, pose }) => ({ offset, transform: carTransform(pose) })),
    shadow: poses.map(({ offset, pose }) => ({ offset, transform: shadowTransform(pose) })),
  };
}
