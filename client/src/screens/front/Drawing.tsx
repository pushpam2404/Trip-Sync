import { Fragment, memo } from 'react';
import { KmStone } from '../../components/road/KmStone';
import type { Trip } from './useDrive';
import gravelThick from '../../assets/scenery/gravel-thick.webp';
import gravelThin from '../../assets/scenery/gravel-thin.webp';
import tar from '../../assets/scenery/tar-day.webp';
import tarDense from '../../assets/scenery/tar-day-2x.webp';
import wornWhite from '../../assets/scenery/worn-white.webp';
import wornYellow from '../../assets/scenery/worn-yellow.webp';

const SURFACES = [['tar', window.devicePixelRatio > 1 ? tarDense : tar, 640], ['thin', gravelThin, 256], ['thick', gravelThick, 256], ['white', wornWhite, 256], ['yellow', wornYellow, 256]] as const;

/** How far one country fades into the next under the trees between them, in px. */
const BLEND: Record<string, number> = { noon: 140, ghat: 140, dusk: 140, night: 520 };

/** The land and the road, drawn once per layout. The car is moved separately. */
export const Drawing = memo(({ trip }: { trip: Trip }) => {
  const { width, height, pieces, fields, stones, dashed, anchors } = trip;
  const [start] = anchors;
  const [kerb, line, verge] = width >= 1024 ? [10, 4, 26] : [5, 3, 12];
  const round = verge * 1.7;
  const layer = (name: string, inset: number) =>
    pieces.map((piece, i) => piece.width === null
      ? <path key={i} className={`${name} is-shape`} d={piece.outline(inset)} />
      : (
        <Fragment key={i}>
          <path className={name} d={piece.line} strokeWidth={piece.width - 2 * inset} />
          <path className={`${name} is-shape`} d={piece.corners(inset, round)} />
        </Fragment>
      ));
  const night = fields.find((field) => field.name === 'night')?.y ?? height;

  return (
    <div className="drawing" aria-hidden="true">
      {fields.map((field, i) => {
        const blend = BLEND[field.name] ?? 0;
        const top = field.y - blend / 2;
        const next = fields[i + 1];
        const end = next ? next.y + (BLEND[next.name] ?? 0) / 2 : height;
        return (
          <Fragment key={field.name}>
            <div className={`field field-${field.name}`} style={{ top, height: end - top, maskImage: blend ? `linear-gradient(transparent, #000 ${blend}px)` : undefined }}>
              <div className="ground" data-depth="0.8" />
            </div>
            {i > 0 && <div className={`seam seam-${field.name}`} style={{ top: field.y }} />}
          </Fragment>
        );
      })}
      <div className="sea-wall" style={{ top: 0, height: fields[1]?.y }}>
        <span style={{ right: width - start.x + start.w / 2 - 8 }} className="shore-left" />
        <span style={{ left: start.x + start.w / 2 - 8 }} className="shore-right" />
      </div>
      <svg className="road-drawing" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <defs>
          {SURFACES.map(([name, href, size]) => (
            <pattern key={name} id={`road-${name}`} width={size} height={size} patternUnits="userSpaceOnUse"><image href={href} width={size} height={size} /></pattern>
          ))}
          <linearGradient id="road-nightfall" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={night - BLEND.night / 2} y2={night + BLEND.night / 2}>
            <stop offset="0" stopColor="#060d0b" stopOpacity="0" />
            <stop offset="1" stopColor="#060d0b" stopOpacity="0.8" />
          </linearGradient>
          <clipPath id="road-dashed">
            {dashed.map(({ top, bottom }) => <rect key={top} y={top} width={width} height={bottom - top} />)}
          </clipPath>
        </defs>
        {layer('road-gravel-thin', -verge)}
        {layer('road-gravel-thin', -verge * 0.6)}
        {layer('road-gravel-thick', -verge * 0.3)}
        {layer('road-nightfall', -verge)}
        {layer('road-tar', 0)}
        {layer('road-edge', kerb)}
        {layer('road-tar', kerb + line)}
        {pieces.map((piece, i) => piece.width === null && <path key={i} className="road-wear" d={piece.outline(kerb * 6) + piece.outline(kerb * 11)} />)}
        <path className="road-dash" clipPath="url(#road-dashed)" d={pieces.map((piece) => piece.line).join('')} />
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
