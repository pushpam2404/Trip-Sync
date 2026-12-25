import { memo } from 'react';
import { KmStone } from '../../components/road/KmStone';
import type { Trip } from './useDrive';

/** The land and the road, drawn once per layout. The car is moved separately. */
export const Drawing = memo(({ trip }: { trip: Trip }) => {
  const { width, height, pieces, fields, stones } = trip;
  const [kerb, line] = width >= 1024 ? [10, 4] : [5, 3];
  const slant = width * 0.05;
  const layer = (name: string, inset: number) =>
    pieces.map((piece, i) => piece.width === null
      ? <path key={i} className={`${name} is-shape`} d={piece.outline(inset)} />
      : <path key={i} className={name} d={piece.line} strokeWidth={piece.width - 2 * inset} />);

  return (
    <div className="drawing" aria-hidden="true">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {fields.map((field, i) => {
          const tilt = i % 2 ? slant : -slant;
          return <path key={field.name} className={`field field-${field.name}`} d={`M0 ${i ? field.y + tilt : 0}L${width} ${i ? field.y - tilt : 0}V${height}H0Z`} />;
        })}
        {layer('road-tar', 0)}
        {layer('road-edge', kerb)}
        {layer('road-tar', kerb + line)}
        <path className="road-dash" d={pieces.map((piece) => piece.line).join('')} />
      </svg>
      {stones.map(({ km, x, y }) => (
        <span key={km} className="roadside" style={{ left: x, top: y }}>
          <KmStone place="Nashik" km={km} cap={km <= 145 ? 'NH 160' : undefined} />
        </span>
      ))}
    </div>
  );
});
Drawing.displayName = 'Drawing';
