import { useEffect, useState } from 'react';
import { calculateDistance, resolvePlace, searchNearbyPlaces } from '../../services/mapService';
import type { NearbyPlace } from '../../types';

/** A search result with its straight-line distance from the destination, when that could be located. */
export type RankedPlace = NearbyPlace & { metres?: number };

/** Looks up places of one kind around a destination, nearest first; ignores the result if the inputs changed meanwhile. */
export function useNearby(active: boolean, destination: string, keyword: string) {
  const [found, setFound] = useState<{ key: string; places: Array<RankedPlace> }>({ key: '', places: [] });
  const [attempt, setAttempt] = useState(0);
  const key = `${keyword}|${destination}|${attempt}`;

  useEffect(() => {
    if (!active || !destination) { return; }
    let cancelled = false;
    void (async () => {
      const coords = await resolvePlace(destination);
      const results = await searchNearbyPlaces(keyword, coords ?? undefined, 5000, destination);
      if (cancelled) { return; }
      const places: Array<RankedPlace> = results.slice(0, 15).map((place) => ({ ...place, metres: coords ? calculateDistance(coords, place) : undefined }));
      places.sort((a, b) => (a.metres ?? 0) - (b.metres ?? 0));
      setFound({ key, places });
    })();
    return () => {
      cancelled = true;
    };
  }, [active, destination, keyword, key]);

  const current = found.key === key;
  return {
    places: current ? found.places : [],
    loading: active && !current,
    failed: current && found.places.length === 0,
    retry: () => setAttempt((n) => n + 1),
  };
}
