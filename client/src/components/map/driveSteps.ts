import type { Maneuver, RouteResult } from '../../services/mapService';
import type { LatLng } from '../../types';
import { placeParts } from '../road/placeNames';

export interface DriveStep {
  kind: 'start' | 'turn' | 'stop' | 'arrive';
  text: string;
  /** Set for a stop and for the destination. */
  place?: string;
  maneuver: Maneuver;
  location: LatLng;
  /** Road after this step, in metres. */
  distance: number;
}

/** The step where each stop is reached, or nothing if the route's legs do not match the stops. */
export const stopSteps = (route: RouteResult, stops: number): Array<number> => {
  // The router ends every leg with a zero-length arrival step.
  const arrivals = route.steps.flatMap((step, i) => (step.distance === 0 ? [i] : []));
  return arrivals.length === stops + 1 ? arrivals.slice(0, stops) : [];
};

/** Route steps in driver's words, with stops and the destination named instead of read as turns. */
export const toDriveSteps = (route: RouteResult, stops: Array<{ name: string }>, origin: string, destination: string): Array<DriveStep> => {
  const last = route.steps.length - 1;
  const stopAt = new Map(stopSteps(route, stops.length).map((step, i) => [step, stops[i].name]));

  return route.steps.map((step, i) => {
    const base = { maneuver: step.maneuver, location: step.location, distance: step.distance };
    const stop = stopAt.get(i);
    if (stop !== undefined) { return { ...base, kind: 'stop', place: stop, text: `Stop at ${stop}` }; }
    if (i === last && step.distance === 0) { return { ...base, kind: 'arrive', place: destination, text: `Arrive at ${placeParts(destination).name}` }; }
    if (i === 0) { return { ...base, kind: 'start', text: `Start from ${placeParts(origin).name}` }; }
    return { ...base, kind: 'turn', text: step.instruction };
  });
};
