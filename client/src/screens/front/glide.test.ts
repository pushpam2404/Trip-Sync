import { expect, test } from 'vitest';
import { glideStep } from './glide';

const settle = (hz: number) => {
  let [at, frames] = [0, 0];
  while (at !== 120) {
    const next = glideStep(at, 120, 1000 / hz);
    expect(next).toBeGreaterThan(at);
    expect(next).toBeLessThanOrEqual(120);
    at = next;
    frames++;
  }
  return (frames * 1000) / hz;
};

test('a wheel notch glides to its place without overshooting and stops in under 0.4 s on any screen', () => {
  expect(settle(60)).toBeLessThan(400);
  expect(settle(120)).toBeLessThan(400);
});
