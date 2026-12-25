/** How far along the route the driver is. Pure, so the awkward roads can be tested without driving them. */
import { calculateDistance } from '../../services/mapService';
import type { RouteResult } from '../../services/mapService';
import type { LatLng } from '../../types';

export interface Fix extends LatLng {
  /** Metres the reading may be out by. */
  accuracy: number;
}

export interface Track {
  path: Array<LatLng>;
  /** Metres driven at each point of the path. */
  along: Array<number>;
  /** Metres driven at each step of the route. */
  stepAt: Array<number>;
}

export interface Progress {
  /** Metres driven, or null until the driver has been seen on the route. */
  along: number | null;
  /** The last reading was on the route. */
  onRoute: boolean;
  /** Readings in a row well away from the route. */
  astray: number;
  /** Somewhere further along or back that the last readings agree on. */
  jump: { along: number; seen: number } | null;
}

export const NOT_STARTED: Progress = { along: null, onRoute: false, astray: 0, jump: null };

const ON_ROUTE = 50;
const ASTRAY = 100;
const READINGS = 4;
/** What one reading can plausibly move you by. Anything more has to be seen a few times first. */
const BACK = 30;
const AHEAD = 300;
const REROUTE_GAP_MS = 30_000;
const METRES_PER_DEGREE = 111_320;

interface Near { along: number; away: number }

/** Every place where the route comes closest to a point, one for each time it passes. */
function passes({ path, along }: Pick<Track, 'path' | 'along'>, point: LatLng): Array<Near> {
  const eastScale = Math.cos((point.lat * Math.PI) / 180) * METRES_PER_DEGREE;
  const flat = path.map((p) => ({ x: (p.lng - point.lng) * eastScale, y: (p.lat - point.lat) * METRES_PER_DEGREE }));
  const near = flat.slice(1).map((b, i): Near => {
    const a = flat[i];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.min(1, Math.max(0, -(a.x * dx + a.y * dy) / length));
    return { along: along[i] + t * (along[i + 1] - along[i]), away: Math.hypot(a.x + t * dx, a.y + t * dy) };
  });
  return near.filter((n, i) => n.away <= (near[i - 1]?.away ?? Infinity) && n.away < (near[i + 1]?.away ?? Infinity));
}

const best = (options: Array<Near>, cost: (option: Near) => number) =>
  options.reduce<Near | undefined>((found, option) => (found && cost(found) <= cost(option) ? found : option), undefined);

export function measureTrack({ path, steps }: RouteResult): Track {
  const along = [0];
  for (let i = 1; i < path.length; i++) { along.push(along[i - 1] + calculateDistance(path[i - 1], path[i])); }
  const end = along[along.length - 1];
  const stepAt: Array<number> = [];
  for (const [i, step] of steps.entries()) {
    const before = stepAt[i - 1] ?? 0;
    // A turn may sit where the route passes twice. The length of the step before says which time is meant.
    const expected = i === 0 ? 0 : before + steps[i - 1].distance;
    const found = best(passes({ path, along }, step.location).filter((n) => n.away < ON_ROUTE && n.along >= before - 1), (n) => n.away + Math.abs(n.along - expected));
    stepAt.push(Math.min(end, Math.max(before, found?.along ?? expected)));
  }
  return { path, along, stepAt };
}

export function advance(progress: Progress, track: Track, fix: Fix): Progress {
  const all = passes(track, fix);
  const away = Math.min(...all.map((n) => n.away));
  const near = all.filter((n) => n.away <= ON_ROUTE);

  if (near.length === 0) {
    const farOff = away > Math.max(ASTRAY, fix.accuracy * 2);
    return { ...progress, onRoute: false, jump: null, astray: farOff ? progress.astray + 1 : 0 };
  }

  const here = progress.along;
  if (here === null) {
    // On a round trip the start and the end are the same place: begin at the start.
    const first = best(near.filter((n) => n.away < away + ON_ROUTE / 2), (n) => n.along);
    return { along: first?.along ?? 0, onRoute: true, astray: 0, jump: null };
  }

  const step = best(near.filter((n) => n.along >= here - BACK && n.along <= here + AHEAD), (n) => n.away + 0.2 * Math.abs(n.along - here));
  if (step) { return { along: Math.max(here, step.along), onRoute: true, astray: 0, jump: null }; }

  // Out of reach of the last reading: the signal was lost, or this one is wrong. Forward is likelier than back.
  const ahead = near.filter((n) => n.along > here);
  const far = best(ahead.length > 0 ? ahead : near, (n) => Math.abs(n.along - here));
  if (!far) { return progress; }
  const agrees = progress.jump !== null && Math.abs(far.along - progress.jump.along) < AHEAD;
  const seen = agrees && progress.jump ? progress.jump.seen + 1 : 1;
  return seen >= READINGS - 1
    ? { along: far.along, onRoute: true, astray: 0, jump: null }
    : { ...progress, onRoute: true, astray: 0, jump: { along: far.along, seen } };
}

/** The next thing to do: the first step not yet behind the driver. */
export function nextStep(track: Track, along: number): number {
  const last = track.stepAt.length - 1;
  const next = track.stepAt.findIndex((at, i) => i > 0 && at + 10 > along);
  return next === -1 ? Math.max(0, last) : next;
}

/**
 * The stops still to come. One is done with when it is behind you on the road, or when you have pulled in at it.
 * `stopAt` is how far along each one is, where the route says.
 */
export const stopsAhead = <Stop extends LatLng>(stops: Array<Stop>, stopAt: Array<number>, along: number, fix: LatLng): Array<Stop> =>
  stops.filter((stop, i) => {
    const at = stopAt.at(i) ?? along;
    return at + 10 >= along && !(calculateDistance(stop, fix) < 60 && at - along < 500);
  });

export interface Reroute { at: number; from: LatLng }

/** For a driver who has clearly left the route, and has moved on since the last new one. */
export const shouldReroute = (astray: number, fix: LatLng, last: Reroute | null, now: number): boolean =>
  astray >= READINGS
  && (last === null || (now - last.at >= REROUTE_GAP_MS && calculateDistance(last.from, fix) > ASTRAY));
