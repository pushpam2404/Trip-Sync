import type { SavedRoute, Theme, Trip, UserProfile } from '../types';

const KEYS = {
  user: 'tripsync-user',
  theme: 'tripsync-theme',
  trips: 'tripsync-trips',
  savedRoutes: 'tripsync-savedRoutes',
  chat: 'tripsync-chat',
} as const;

const SESSION_CLEAR_KEYS = [KEYS.user, KEYS.savedRoutes, KEYS.trips] as const;

function readRaw(key: string, getArea: () => Storage = () => localStorage): string | null {
  try {
    return getArea().getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string, getArea: () => Storage = () => localStorage): void {
  try {
    getArea().setItem(key, value);
  } catch {
    // storage unavailable (private mode or quota exceeded); in-memory state still works
  }
}

function removeKey(key: string, getArea: () => Storage = () => localStorage): void {
  try {
    getArea().removeItem(key);
  } catch {
    // ignore
  }
}

function readJson<T>(key: string, fallback: T, getArea: () => Storage = () => localStorage): T {
  try {
    const raw = getArea().getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readJsonArray<T>(key: string, getArea: () => Storage = () => localStorage): Array<T> {
  const parsed = readJson<unknown>(key, [], getArea);
  return Array.isArray(parsed) ? (parsed as Array<T>) : [];
}

function writeJson(key: string, value: unknown, getArea: () => Storage = () => localStorage): void {
  writeRaw(key, JSON.stringify(value), getArea);
}

export function readUser(): UserProfile | null {
  return readJson<UserProfile | null>(KEYS.user, null);
}

export function writeUser(user: UserProfile | null): void {
  if (user) { writeJson(KEYS.user, user); }
  else { removeKey(KEYS.user); }
}

export function readToken(): string | null {
  return readUser()?.token ?? null;
}

export function readTheme(): Theme {
  const stored = readRaw(KEYS.theme);
  if (stored === 'light' || stored === 'dark') { return stored; }
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function writeTheme(theme: Theme): void {
  writeRaw(KEYS.theme, theme);
}

export function readCachedTrips(): Array<Trip> {
  return readJsonArray<Trip>(KEYS.trips);
}

export function writeCachedTrips(trips: Array<Trip>): void {
  writeJson(KEYS.trips, trips);
}

export function readCachedRoutes(): Array<SavedRoute> {
  return readJsonArray<SavedRoute>(KEYS.savedRoutes);
}

export function writeCachedRoutes(routes: Array<SavedRoute>): void {
  writeJson(KEYS.savedRoutes, routes);
}

export function readChatCache<T>(): Array<T> {
  return readJsonArray<T>(KEYS.chat, () => sessionStorage);
}

export function writeChatCache(messages: unknown): void {
  writeJson(KEYS.chat, messages, () => sessionStorage);
}

export function clearSessionStorage(): void {
  SESSION_CLEAR_KEYS.forEach((key) => removeKey(key));
  removeKey(KEYS.chat, () => sessionStorage);
}
