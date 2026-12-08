import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearSessionStorage,
  readCachedRoutes,
  readCachedTrips,
  readChatCache,
  readTheme,
  readToken,
  readUser,
  writeCachedRoutes,
  writeCachedTrips,
  writeChatCache,
  writeTheme,
  writeUser,
} from './storage';
import type { SavedRoute, Trip, UserProfile } from '../types';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('storage', () => {
  const originalLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const originalSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');

  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: createMemoryStorage(), configurable: true });
    Object.defineProperty(globalThis, 'sessionStorage', { value: createMemoryStorage(), configurable: true });
  });

  afterEach(() => {
    if (originalLocal) { Object.defineProperty(globalThis, 'localStorage', originalLocal); }
    if (originalSession) { Object.defineProperty(globalThis, 'sessionStorage', originalSession); }
  });

  it('round-trips user and token and clears them cleanly', () => {
    const user: UserProfile = {
      name: 'Asha',
      phone: '9876543210',
      twoWheelers: [],
      fourWheelers: [],
      token: 'jwt-123',
    };
    writeUser(user);
    expect(readUser()).toEqual(user);
    expect(readToken()).toBe('jwt-123');

    writeUser(null);
    expect(readUser()).toBeNull();
    expect(readToken()).toBeNull();
  });

  it('stores theme as a plain string and handles invalid values gracefully', () => {
    writeTheme('light');
    expect(globalThis.localStorage.getItem('tripsync-theme')).toBe('light');
    expect(readTheme()).toBe('light');

    globalThis.localStorage.setItem('tripsync-theme', 'bogus');
    expect(readTheme()).toBe('dark');
  });

  it('caches trips, routes and chat and clears session data together', () => {
    const trip: Trip = { id: 't1', from: 'Pune', to: 'Goa', date: '1 Jan 2026', travelers: 2, stops: 0, mode: '4W' };
    const route: SavedRoute = { id: 'r1', origin: 'Pune', destination: 'Goa' };
    writeCachedTrips([trip]);
    writeCachedRoutes([route]);
    writeChatCache([{ id: '1', role: 'user', text: 'hi' }]);
    writeUser({ name: 'Asha', phone: '9876543210', twoWheelers: [], fourWheelers: [], token: 'tok' });

    expect(readCachedTrips()).toEqual([trip]);
    expect(readCachedRoutes()).toEqual([route]);
    expect(readChatCache()).toEqual([{ id: '1', role: 'user', text: 'hi' }]);

    clearSessionStorage();
    expect(readUser()).toBeNull();
    expect(readCachedTrips()).toEqual([]);
    expect(readCachedRoutes()).toEqual([]);
    expect(readChatCache()).toEqual([]);
  });

  it('returns safe fallbacks on corrupted JSON', () => {
    globalThis.localStorage.setItem('tripsync-user', '{not-json');
    globalThis.localStorage.setItem('tripsync-trips', '"not-an-array"');
    expect(readUser()).toBeNull();
    expect(readToken()).toBeNull();
    expect(readCachedTrips()).toEqual([]);
  });
});
