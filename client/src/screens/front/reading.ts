import { useSyncExternalStore } from 'react';

/** What the overhead sign needs to know. */
export interface Reading {
  km: number;
  bend: { turn: 'left' | 'right'; metres: number } | null;
  /** Hairpins behind you. */
  turned: number;
}

export const START: Reading = { km: 170, bend: null, turned: 0 };

let now = START;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function setReading(next: Reading) {
  if (next.km === now.km && next.turned === now.turned && next.bend?.metres === now.bend?.metres && next.bend?.turn === now.bend?.turn) { return; }
  now = next;
  for (const listener of listeners) { listener(); }
}

/** Re-renders only what shows the picked value, not the whole page, as the car drives. */
export const useReading = <T,>(pick: (reading: Reading) => T): T => useSyncExternalStore(subscribe, () => pick(now));
