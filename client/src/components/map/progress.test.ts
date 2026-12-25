import { describe, expect, it } from 'vitest';
import type { RouteResult } from '../../services/mapService';
import { NOT_STARTED, advance, measureTrack, nextStep, shouldReroute, stopsAhead } from './progress';
import type { Fix, Progress, Track } from './progress';

/** A point so many metres east and north of a corner in Nashik district. */
const at = (east: number, north: number, accuracy = 10): Fix => ({ lat: 20 + north / 111_195, lng: 73.8 + east / (111_195 * Math.cos((20 * Math.PI) / 180)), accuracy });

/** A route through corners, with a step at each one. */
const routeThrough = (...corners: Array<[number, number]>): RouteResult => {
  const path = corners.map(([e, n]) => at(e, n));
  const lengths = corners.map(([e, n], i) => (i + 1 < corners.length ? Math.hypot(corners[i + 1][0] - e, corners[i + 1][1] - n) : 0));
  const distance = lengths.reduce((a, b) => a + b, 0);
  return { path, distance, duration: distance / 10, steps: path.map((location, i) => ({ instruction: `${i}`, maneuver: 'straight', location, distance: lengths[i] })) };
};

const drive = (track: Track, fixes: Array<Fix>, from: Progress = NOT_STARTED) => fixes.reduce((p, fix) => advance(p, track, fix), from);
const shown = (track: Track, progress: Progress) => nextStep(track, progress.along ?? 0);

describe('a missed turn', () => {
  const track = measureTrack(routeThrough([0, 0], [1000, 0], [1000, 1000], [2000, 1000]));

  it('moves on when the turn is passed wide', () => {
    const before = drive(track, [at(0, 0), at(250, 0), at(500, 0), at(750, 0), at(900, 0)]);
    expect(shown(track, before)).toBe(1);
    expect(shown(track, drive(track, [at(960, 45), at(1045, 60), at(1040, 200)], before))).toBe(2);
  });

  it('catches up once a lost signal has come back for a few readings', () => {
    const lost = drive(track, [at(0, 0), at(200, 0)]);
    const back = drive(track, [at(1200, 1000)], lost);
    expect(shown(track, back)).toBe(1);
    expect(shown(track, drive(track, [at(1230, 1000), at(1260, 1000)], back))).toBe(3);
  });

  it('asks for a new route after several readings well off it, but only once the driver has moved on', () => {
    const off = [at(1200, 0), at(1300, 0), at(1400, 0), at(1500, 0)];
    const on = drive(track, [at(800, 0), at(1000, 0)]);
    expect(shouldReroute(drive(track, off.slice(0, 3), on).astray, off[2], null, 0)).toBe(false);
    const { astray } = drive(track, off, on);
    expect(shouldReroute(astray, off[3], null, 0)).toBe(true);
    expect(shouldReroute(astray, off[3], { at: 0, from: at(1200, 0) }, 10_000)).toBe(false);
    expect(shouldReroute(astray, off[3], { at: 0, from: at(1490, 0) }, 60_000)).toBe(false);
    expect(shouldReroute(astray, off[3], { at: 0, from: at(1200, 0) }, 60_000)).toBe(true);
  });
});

describe('a looping road', () => {
  // Up one side of a valley and back down the other, 30 m apart, then on over the start.
  const track = measureTrack(routeThrough([0, 0], [0, 2000], [30, 2000], [30, 0], [-500, 0]));

  it('does not mistake the way back for the way out', () => {
    const up = drive(track, [0, 200, 400, 600, 800, 1000].map((n) => at(12, n)));
    expect(up.along).toBeCloseTo(1000, -1);
    expect(shown(track, up)).toBe(1);
  });

  it('follows the way back without slipping to the way out', () => {
    const top = drive(track, Array.from({ length: 11 }, (_, i) => at(0, i * 200)));
    const down = drive(track, [2000, 1800, 1600, 1400, 1200, 1000].map((n) => at(17, n)), top);
    expect(down.along).toBeCloseTo(3030, -2);
    expect(shown(track, down)).toBe(3);
  });

  it('starts a round trip at its start', () => {
    const round = measureTrack(routeThrough([0, 0], [1000, 0], [1000, 1000], [0, 1000], [0, 0]));
    expect(shown(round, drive(round, [at(3, 2)]))).toBe(1);
    expect(round.stepAt.map(Math.round)).toEqual([0, 1000, 2000, 3000, 4000]);
  });
});

describe('stops', () => {
  const [petrol, lunch, chai] = [at(500, 20), at(1500, 0), at(2500, 0)];
  const track = measureTrack(routeThrough([0, 0], [500, 0], [1500, 0], [2500, 0], [4000, 0]));
  const [, ...stopAt] = track.stepAt;

  it('leaves out a stop that has been passed', () => {
    const here = at(1000, 0);
    const { along } = drive(track, [at(0, 0), at(250, 0), at(500, 0), at(750, 0), here]);
    expect(stopsAhead([petrol, lunch, chai], stopAt, along ?? 0, here)).toEqual([lunch, chai]);
  });

  it('leaves out a stop you have pulled in at', () => {
    expect(stopsAhead([petrol, lunch], stopAt, 480, at(490, 40))).toEqual([lunch]);
  });

  it('starts again from the road when a stop is added mid-drive', () => {
    const here = at(1000, 0);
    const again = measureTrack(routeThrough([1000, 0], [1500, 0], [1500, 700], [4000, 0]));
    const progress = drive(again, [here, at(1200, 0)]);
    expect(progress.along).toBeCloseTo(200, -1);
    expect(shown(again, progress)).toBe(1);
  });
});

describe('GPS noise', () => {
  const track = measureTrack(routeThrough([0, 0], [1000, 0], [1000, 1000]));

  it('never goes back for a jittery reading', () => {
    const progress = drive(track, [at(0, 0), at(250, 10), at(500, -20), at(485, 15), at(492, -30)]);
    expect(progress.along).toBeCloseTo(500, -1);
  });

  it('ignores one wild reading and a vague one', () => {
    const on = drive(track, [at(0, 0), at(250, 0)]);
    const wild = drive(track, [at(1000, 900), at(260, 0)], on);
    expect(wild.along).toBeCloseTo(260, -1);
    expect(drive(track, [at(300, 400), at(310, 5)], on).astray).toBe(0);
    expect(drive(track, Array.from({ length: 6 }, () => at(300, 400, 500)), on).astray).toBe(0);
  });
});
