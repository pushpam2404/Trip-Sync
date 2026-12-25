/** A National Highway kilometre stone: route number, place in Devanagari, distance. */
export function KmStone({ place, latin, km, road = 'NH 160', small = false, className = '' }: {
  place: string;
  latin: string;
  km?: number;
  road?: string;
  small?: boolean;
  className?: string;
}) {
  return (
    <span className={`stone ${small ? 'stone-sm' : ''} ${className}`}>
      <span className="stone-cap">{road}</span>
      <span className="stone-place" lang="mr">{place}</span>
      {km !== undefined && <span className="stone-km tnum">{km}</span>}
      <span className="stone-latin">{latin}</span>
    </span>
  );
}
