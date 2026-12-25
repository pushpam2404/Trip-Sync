import { expect, test } from 'vitest';
import { pickHomeTrip } from './homeTrip';
import type { Trip } from '../types';

const trip = (id: string, date: string): Trip => ({ id, date, from: 'a', to: 'b', travelers: 1, stops: 0, mode: '4W' });
const now = new Date('2026-12-25T10:00:00');

test('soonest upcoming trip wins, else the latest past one', () => {
  const past = [trip('old', '3 Jan 2026'), trip('recent', '12 Dec 2026')];
  expect(pickHomeTrip([...past, trip('later', '9 Feb 2027'), trip('soon', '28 Dec 2026')], now)).toMatchObject({ trip: { id: 'soon' }, upcoming: true });
  expect(pickHomeTrip(past, now)).toMatchObject({ trip: { id: 'recent' }, upcoming: false });
  expect(pickHomeTrip([], now)).toBeNull();
});
