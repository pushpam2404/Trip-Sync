import { devanagari, placeParts } from './placeNames';

/** Kilometre stone for a place. Pass km only when the app really knows the distance. */
export function KmStone({ place, km, cap, className = '' }: { place: string; km?: number; cap?: string; className?: string }) {
  const { name } = placeParts(place);
  const local = devanagari(name);
  return (
    <span className={`stone ${className}`}>
      <span className="stone-cap">{cap}</span>
      {local && <span className="stone-place" lang="mr">{local}</span>}
      {km !== undefined && <span className="stone-km tnum">{km}</span>}
      <span className="stone-latin">{name}</span>
    </span>
  );
}
