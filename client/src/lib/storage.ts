import type { ChatMessage, SavedRoute, Theme, Trip, UserProfile, Vehicle } from '../types';

const KEYS = {
  user: 'tripsync-user',
  theme: 'tripsync-theme',
  trips: 'tripsync-trips',
  savedRoutes: 'tripsync-savedRoutes',
  chat: 'tripsync-chat',
} as const;

const SESSION_CLEAR_KEYS = [KEYS.user, KEYS.savedRoutes, KEYS.trips] as const;

const isRecord = (v: unknown): v is object => typeof v === 'object' && v !== null;

const isVehicle = (v: unknown): v is Vehicle =>
  isRecord(v) && 'id' in v && typeof v.id === 'string' && 'regNumber' in v && typeof v.regNumber === 'string';

const isUserProfile = (v: unknown): v is UserProfile =>
  isRecord(v) &&
  'name' in v &&
  typeof v.name === 'string' &&
  'phone' in v &&
  typeof v.phone === 'string' &&
  'twoWheelers' in v &&
  Array.isArray(v.twoWheelers) &&
  v.twoWheelers.every(isVehicle) &&
  'fourWheelers' in v &&
  Array.isArray(v.fourWheelers) &&
  v.fourWheelers.every(isVehicle) &&
  (!('token' in v) || v.token === undefined || typeof v.token === 'string');

const isTrip = (v: unknown): v is Trip =>
  isRecord(v) &&
  'id' in v &&
  typeof v.id === 'string' &&
  'from' in v &&
  typeof v.from === 'string' &&
  'to' in v &&
  typeof v.to === 'string' &&
  'date' in v &&
  typeof v.date === 'string' &&
  'travelers' in v &&
  typeof v.travelers === 'number' &&
  'stops' in v &&
  typeof v.stops === 'number' &&
  'mode' in v &&
  (v.mode === '4W' || v.mode === '2W' || v.mode === 'train' || v.mode === 'walking');

const isSavedRoute = (v: unknown): v is SavedRoute =>
  isRecord(v) &&
  'id' in v &&
  typeof v.id === 'string' &&
  'origin' in v &&
  typeof v.origin === 'string' &&
  'destination' in v &&
  typeof v.destination === 'string';

const isNavIntent = (v: unknown): v is { origin: string; destination: string } =>
  isRecord(v) && 'origin' in v && typeof v.origin === 'string' && 'destination' in v && typeof v.destination === 'string';

const isChatMessage = (v: unknown): v is ChatMessage =>
  isRecord(v) &&
  'id' in v &&
  typeof v.id === 'string' &&
  'role' in v &&
  (v.role === 'user' || v.role === 'model') &&
  'text' in v &&
  typeof v.text === 'string' &&
  (!('isError' in v) || v.isError === undefined || typeof v.isError === 'boolean') &&
  (!('navigationIntent' in v) || v.navigationIntent === undefined || v.navigationIntent === null || isNavIntent(v.navigationIntent));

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

function readJson<T>(key: string, fallback: T, guard: (value: unknown) => value is T, getArea: () => Storage = () => localStorage): T {
  try {
    const raw = getArea().getItem(key);
    if (!raw) { return fallback; }
    const parsed: unknown = JSON.parse(raw);
    return guard(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function readJsonArray<T>(key: string, guard: (item: unknown) => item is T, getArea: () => Storage = () => localStorage): Array<T> {
  const parsed = readJson(key, [], (v): v is Array<unknown> => Array.isArray(v), getArea);
  return parsed.filter(guard);
}

function writeJson(key: string, value: unknown, getArea: () => Storage = () => localStorage): void {
  writeRaw(key, JSON.stringify(value), getArea);
}

export function readUser(): UserProfile | null {
  return readJson<UserProfile | null>(KEYS.user, null, isUserProfile);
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
  return readJsonArray(KEYS.trips, isTrip);
}

export function writeCachedTrips(trips: Array<Trip>): void {
  writeJson(KEYS.trips, trips);
}

export function readCachedRoutes(): Array<SavedRoute> {
  return readJsonArray(KEYS.savedRoutes, isSavedRoute);
}

export function writeCachedRoutes(routes: Array<SavedRoute>): void {
  writeJson(KEYS.savedRoutes, routes);
}

export function readChatCache(): Array<ChatMessage> {
  return readJsonArray(KEYS.chat, isChatMessage, () => sessionStorage);
}

export function writeChatCache(messages: unknown): void {
  writeJson(KEYS.chat, messages, () => sessionStorage);
}

export function clearSessionStorage(): void {
  SESSION_CLEAR_KEYS.forEach((key) => removeKey(key));
  removeKey(KEYS.chat, () => sessionStorage);
}
