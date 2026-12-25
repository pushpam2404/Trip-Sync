import { describe, expect, it } from 'vitest';
import type { RouteResult } from '../../services/mapService';
import { toDriveSteps } from './driveSteps';

const step = (instruction: string, distance: number) => ({ instruction, distance, maneuver: 'straight' as const, location: { lat: 19, lng: 73 } });
const route = (steps: RouteResult['steps']): RouteResult => ({ distance: 0, duration: 0, path: [], steps });

describe('toDriveSteps', () => {
  const twoLegs = route([step('Turn left', 250), step('Turn slight right onto NH 160', 900), step('Continue', 0), step('Turn straight onto NH 160', 400), step('Turn right', 0)]);

  it('names the start, the stop and the destination', () => {
    const steps = toDriveSteps(twoLegs, [{ name: 'Igatpuri' }], 'Mumbai, Maharashtra', 'Nashik, Maharashtra');
    expect(steps.map((s) => s.text)).toEqual(['Start from Mumbai', 'Bear right onto NH 160', 'Stop at Igatpuri', 'Go straight onto NH 160', 'Arrive at Nashik']);
  });

  it('does not guess where stops are when the legs do not match them', () => {
    const steps = toDriveSteps(twoLegs, [], 'Mumbai', 'Nashik');
    expect(steps.map((s) => s.kind)).toEqual(['start', 'turn', 'turn', 'turn', 'arrive']);
  });
});
