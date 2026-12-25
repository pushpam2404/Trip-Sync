import type { Trip } from '../types';

export interface HomeTrip {
  trip: Trip;
  upcoming: boolean;
}

/** Home leads with the soonest trip still ahead, otherwise the most recent one behind. */
export function pickHomeTrip(trips: Array<Trip>, now: Date = new Date()): HomeTrip | null {
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  const byDate = trips.map((trip) => ({ trip, time: Date.parse(trip.date) })).sort((a, b) => a.time - b.time);
  const next = byDate.find((t) => t.time >= startOfTomorrow);
  if (next) { return { trip: next.trip, upcoming: true }; }
  const last = byDate.at(-1);
  return last ? { trip: last.trip, upcoming: false } : null;
}
