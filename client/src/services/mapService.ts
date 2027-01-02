/**
 * Place search, geocoding and driving directions via OpenStreetMap services (Nominatim, Photon, Open-Meteo, OSRM).
 * Every function returns an empty result instead of throwing. Data © OpenStreetMap contributors.
 */
import axios from 'axios';
import polyline from '@mapbox/polyline';
import type { LatLng, NearbyPlace, PlaceSuggestion } from '../types';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const PHOTON = 'https://photon.komoot.io/api/';
const OPEN_METEO = 'https://geocoding-api.open-meteo.com/v1/search';
const OSRM = 'https://router.project-osrm.org/route/v1/driving';
/** West, south, east, north: India, used to keep results in the country. */
const INDIA_BBOX = [68, 6, 98, 37] as const;

interface PhotonFeature {
  properties?: { name?: string; city?: string; state?: string };
  geometry?: { coordinates?: [number, number] };
}

interface PhotonResponse {
  features?: Array<PhotonFeature>;
}

interface OpenMeteoRow {
  name: string;
  admin1?: string;
  admin2?: string;
  latitude: number;
  longitude: number;
  population?: number;
}

interface OpenMeteoResponse {
  results?: Array<OpenMeteoRow>;
}

interface NominatimPlace {
  lat: string;
  lon: string;
  name?: string;
  display_name?: string;
}

interface OsrmManeuver {
  type?: string;
  modifier?: string;
  location?: Array<number>;
  instruction?: string;
}

interface OsrmStep {
  name?: string;
  distance?: number;
  instruction?: string;
  location?: Array<number>;
  maneuver?: OsrmManeuver;
}

interface OsrmLeg {
  distance?: number;
  duration?: number;
  steps?: Array<OsrmStep>;
}

export interface OsrmRoute {
  distance?: number;
  duration?: number;
  geometry?: unknown;
  legs?: Array<OsrmLeg>;
}

interface OsrmResponse {
  routes?: Array<OsrmRoute>;
}

// Nominatim allows one request a second: queue calls and space them out.
let nominatimQueue: Promise<unknown> = Promise.resolve();
let lastNominatimCall = 0;
const nominatim = <T>(path: string, params: Record<string, string | number>): Promise<T> => {
  const run = async () => {
    const wait = lastNominatimCall + 1100 - Date.now();
    if (wait > 0) { await new Promise((r) => { setTimeout(r, wait); }); }
    lastNominatimCall = Date.now();
    // The public server is sometimes slow for a few seconds; one retry covers it.
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await axios.get<T>(`${NOMINATIM}${path}`, { params: { format: 'jsonv2', ...params }, timeout: 15_000 });
        return res.data;
      } catch (error) {
        if (attempt >= 1) { throw error; }
        await new Promise((r) => { setTimeout(r, 1100); });
        lastNominatimCall = Date.now();
      }
    }
  };
  const next = nominatimQueue.then(run, run);
  nominatimQueue = next.catch(() => undefined);
  return next;
};

/** Short address from a Nominatim display name: the parts after the place name, up to four. */
const shortAddress = (displayName = '', name = ''): string =>
  displayName
    .split(', ')
    .filter((part, i) => !(i === 0 && part === name))
    .filter((part) => !/^\d{6}$/.test(part) && part !== 'India')
    .slice(0, 4)
    .join(', ');

/** Places found by nearby search, kept so a picked row needs no second lookup. */
const knownPlaces = new Map<string, { name: string; address: string; lat: number; lng: number }>();

// ─── Distance ───

/** Great-circle distance in metres. */
export const calculateDistance = (a: LatLng, b: LatLng): number => {
  const R = 6371e3;
  const phi1 = (a.lat * Math.PI) / 180;
  const phi2 = (b.lat * Math.PI) / 180;
  const dPhi = ((b.lat - a.lat) * Math.PI) / 180;
  const dLambda = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

export const formatDistance = (metres: number): string =>
  metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(metres < 10_000 ? 1 : 0)} km`;

export const formatDuration = (seconds: number): string => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) { return `${minutes} min`; }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
};

const BREAK_EVERY = 2 * 3600;
const BREAK_LENGTH = 15 * 60;

/** Rest stops for a drive: 15 minutes after every 2 hours, none on arrival. */
// shortcut: no overnight halt, add one if trips over a day's driving matter
export const breakSeconds = (driveSeconds: number): number =>
  Math.max(0, Math.ceil(driveSeconds / BREAK_EVERY) - 1) * BREAK_LENGTH;

// ─── Search ───

const plain = (text: string) => text.normalize('NFD').replaceAll(/[\u0300-\u036f]/g, '');

const remember = (name: string, address: string, lat: number, lng: number): PlaceSuggestion => {
  const placeId = `${lat},${lng}`;
  knownPlaces.set(placeId, { name, address, lat, lng });
  return { placeId, name, address, label: address ? `${name}, ${address}` : name };
};

/** Photon: good at partial names, landmarks and areas, but the public server is sometimes slow. */
const photonSuggestions = async (query: string): Promise<Array<PlaceSuggestion>> => {
  const res = await axios.get<PhotonResponse>(PHOTON, { params: { q: query, limit: 6, bbox: INDIA_BBOX.join(','), lang: 'en' }, timeout: 3500 });
  return (res.data?.features ?? []).map((f) => {
    const p = f.properties ?? {};
    const [lng, lat] = f.geometry?.coordinates ?? [0, 0];
    const name = p.name ?? p.city ?? query;
    return remember(name, [p.city !== name ? p.city : null, p.state].filter(Boolean).join(', '), lat, lng);
  });
};

/** Open-Meteo geocoding: fast towns and cities by name prefix, ranked here by population. */
const openMeteoSuggestions = async (query: string): Promise<Array<PlaceSuggestion>> => {
  const res = await axios.get<OpenMeteoResponse>(OPEN_METEO, { params: { name: query, count: 20, countryCode: 'IN', language: 'en' }, timeout: 4000 });
  const rows = res.data?.results ?? [];
  rows.sort((x, y) => (y.population ?? 0) - (x.population ?? 0));
  return rows.map((r) => remember(plain(r.name), [r.admin2, r.admin1].flatMap((part) => (part ? [plain(part)] : [])).join(', '), r.latitude, r.longitude));
};

export const getAutocompletePredictions = async (query: string): Promise<Array<PlaceSuggestion>> => {
  if (!query.trim()) { return []; }
  const [photon, meteo] = await Promise.allSettled([photonSuggestions(query), openMeteoSuggestions(query)]);
  const merged = [photon, meteo].flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  const seen = new Set<string>();
  return merged
    .filter((s) => {
      const key = s.label.toLowerCase();
      if (seen.has(key)) { return false; }
      seen.add(key);
      return true;
    })
    .slice(0, 6);
};

/** What to ask Nominatim for each category the screens use. */
const NEARBY_QUERY = new Map<string, { q: string; label: string }>([
  ['hotels and resorts', { q: 'hotel', label: 'Hotel' }],
  ['petrol pumps', { q: 'fuel', label: 'Petrol pump' }],
  ['restaurants', { q: 'restaurant', label: 'Restaurant' }],
  ['atms', { q: 'atm', label: 'ATM' }],
  ['ev charging', { q: 'charging station', label: 'EV charging' }],
  ['attraction', { q: 'attraction', label: 'Attraction' }],
]);

const boxAround = (c: LatLng, metres: number) => {
  const dLat = metres / 111_320;
  const dLng = metres / (111_320 * Math.cos((c.lat * Math.PI) / 180));
  return `${c.lng - dLng},${c.lat + dLat},${c.lng + dLng},${c.lat - dLat}`;
};

export const searchNearbyPlaces = async (
  keyword: string,
  location?: LatLng,
  radius = 5000,
  /** Place name to search near when there are no coordinates, such as the trip destination. */
  nearText = '',
): Promise<Array<NearbyPlace>> => {
  const { q, label } = NEARBY_QUERY.get(keyword.toLowerCase()) ?? { q: keyword, label: keyword };
  const toPlace = (r: NominatimPlace): NearbyPlace => {
    const lat = Number(r.lat);
    const lng = Number(r.lon);
    const name = r.name || label;
    const address = shortAddress(r.display_name, r.name);
    const id = `${lat},${lng}`;
    knownPlaces.set(id, { name, address, lat, lng });
    return { id, name, address, lat, lng };
  };
  try {
    if (!location) {
      if (!nearText.trim()) { return []; }
      const rows = await nominatim<Array<NominatimPlace>>('/search', { q: `${q} ${nearText}`, countrycodes: 'in', limit: 10 });
      return rows.map(toPlace);
    }
    // Widen the box once if the first one is nearly empty, as small towns often are.
    for (const metres of [radius, radius * 4]) {
      const rows = await nominatim<Array<NominatimPlace>>('/search', { q, viewbox: boxAround(location, metres), bounded: 1, limit: 12 });
      if (rows.length >= 3 || metres > radius) { return rows.map(toPlace); }
    }
    return [];
  } catch (error) {
    console.error('Nearby search failed:', error);
    return [];
  }
};

export const getPlaceDetails = async (
  placeId: string,
): Promise<{ name: string; address: string; lat: number; lng: number } | null> => {
  const known = knownPlaces.get(placeId);
  if (known) { return known; }
  const [lat, lng] = placeId.split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) { return null; }
  const name = (await reverseGeocode(lat, lng)) ?? 'Dropped pin';
  return { name, address: '', lat, lng };
};

/** Geocoded names, so a place asked for twice (a retry, a remount) costs one request. */
const geocoded = new Map<string, Promise<LatLng | null>>();

const geocodeAddress = (address: string): Promise<LatLng | null> => {
  const key = address.trim().toLowerCase();
  if (!key) { return Promise.resolve(null); }
  const cached = geocoded.get(key);
  if (cached) { return cached; }
  const lookup = nominatim<Array<NominatimPlace>>('/search', { q: address, countrycodes: 'in', limit: 1 })
    .then((rows) => (rows[0] ? { lat: Number(rows[0].lat), lng: Number(rows[0].lon) } : null))
    .catch((error: unknown) => {
      console.error('Geocoding failed:', error);
      geocoded.delete(key);
      return null;
    });
  geocoded.set(key, lookup);
  return lookup;
};

/** Coordinates for a typed place name. */
export const resolvePlace = async (text: string): Promise<LatLng | null> => {
  if (!text) { return null; }
  // Only a picked suggestion (its full label) is trusted; a bare name goes to Nominatim, which ranks the main place first.
  const known = [...knownPlaces.values()].find((p) => p.address && text === `${p.name}, ${p.address}`);
  if (known) { return { lat: known.lat, lng: known.lng }; }
  return geocodeAddress(text);
};

export const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
  try {
    const r = await nominatim<NominatimPlace>('/reverse', { lat, lon: lng, zoom: 16 });
    const address = shortAddress(r?.display_name);
    if (!address) { return null; }
    // A route from this address should start at the exact spot, not wherever a search for its text lands.
    geocoded.set(address.toLowerCase(), Promise.resolve({ lat, lng }));
    return address;
  } catch (error) {
    console.error('Reverse geocoding failed:', error);
    return null;
  }
};

// ─── Directions ───

export type Maneuver = 'left' | 'right' | 'straight' | 'uturn' | 'merge';

export interface RouteStep {
  instruction: string;
  maneuver: Maneuver;
  /** Where this manoeuvre happens. */
  location: LatLng;
  /** Length of the road segment that follows the manoeuvre, in metres. */
  distance: number;
}

export interface RouteResult {
  distance: number; // metres
  duration: number; // seconds
  path: Array<LatLng>;
  steps: Array<RouteStep>;
}

export const toManeuver = (type = '', modifier = ''): Maneuver => {
  const text = `${type} ${modifier}`.toLowerCase();
  if (text.includes('uturn') || text.includes('u-turn')) { return 'uturn'; }
  if (text.includes('merge')) { return 'merge'; }
  if (text.includes('left')) { return 'left'; }
  if (text.includes('right')) { return 'right'; }
  return 'straight';
};

const IN_INDIA = (p: LatLng) => p.lat > 5 && p.lat < 38 && p.lng > 66 && p.lng < 99;

/** Route geometry can be an encoded polyline (precision 5 or 6) or GeoJSON. */
export const decodeGeometry = (geometry: unknown): Array<LatLng> => {
  if (typeof geometry === 'string') {
    for (const precision of [5, 6]) {
      try {
        const points = polyline.decode(geometry, precision).map(([lat, lng]) => ({ lat, lng }));
        if (points.length > 1 && points.every((p, i) => i % 20 !== 0 || IN_INDIA(p))) { return points; }
      } catch {
        // try the next precision
      }
    }
  } else if (geometry && typeof geometry === 'object' && 'coordinates' in geometry && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates.flatMap((pair) =>
      Array.isArray(pair) && typeof pair[0] === 'number' && typeof pair[1] === 'number'
        ? [{ lat: pair[1], lng: pair[0] }]
        : [],
    );
  }
  return [];
};

/** OSRM's turn modifier as a driver would say it. */
const turnText = (modifier: string | undefined) => {
  if (!modifier) { return 'Continue'; }
  if (modifier === 'straight') { return 'Go straight'; }
  if (modifier === 'uturn') { return 'Make a U-turn'; }
  if (modifier.startsWith('slight ')) { return modifier.replace('slight', 'Bear'); }
  return `Turn ${modifier}`;
};

/** Turns one OSRM route into a RouteResult. Pure, so it can be tested without the network. */
export const parseRoute = (route: OsrmRoute | undefined, start: LatLng, end: LatLng): RouteResult | null => {
  if (!route) { return null; }

  const legs = route.legs ?? [];
  const rawSteps = legs.flatMap((leg) => leg.steps ?? []);
  const steps: Array<RouteStep> = rawSteps.map((s) => {
    const m = s.maneuver ?? {};
    const loc = m.location ?? s.location;
    const name = s.name ? ` onto ${s.name}` : '';
    return {
      instruction: (m.instruction ?? s.instruction ?? `${turnText(m.modifier)}${name}`).replaceAll(/<[^>]*>/g, ''),
      maneuver: toManeuver(m.type, m.modifier),
      location: { lat: loc?.[1] ?? 0, lng: loc?.[0] ?? 0 },
      distance: s.distance ?? 0,
    };
  });

  let path = decodeGeometry(route.geometry);
  if (path.length < 2) { path = [start, ...steps.map((s) => s.location), end]; }

  return {
    distance: route.distance ?? legs.reduce((sum, l) => sum + (l.distance ?? 0), 0),
    duration: route.duration ?? legs.reduce((sum, l) => sum + (l.duration ?? 0), 0),
    path,
    steps,
  };
};

export const getDirections = async (
  origin: string | LatLng,
  destination: string | LatLng,
  waypoints: Array<LatLng> = [],
): Promise<RouteResult | null> => {
  try {
    const start = typeof origin === 'string' ? await resolvePlace(origin) : origin;
    const end = typeof destination === 'string' ? await resolvePlace(destination) : destination;
    if (!start || !end) { return null; }

    const chain = [start, ...waypoints, end].map((p) => `${p.lng},${p.lat}`).join(';');
    const res = await axios.get<OsrmResponse>(`${OSRM}/${chain}`, {
      params: { overview: 'full', steps: 'true', geometries: 'polyline' },
      timeout: 15_000,
    });

    return parseRoute(res.data?.routes?.[0], start, end);
  } catch (error) {
    console.error('Directions failed:', error);
    return null;
  }
};
