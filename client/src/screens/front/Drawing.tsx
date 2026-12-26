import { Fragment, memo } from 'react';
import { KmStone } from '../../components/road/KmStone';
import { centreDashes } from './roadShape';
import type { Span } from './roadShape';
import type { Trip } from './useDrive';
import gravelThick from '../../assets/scenery/gravel-thick.webp';
import gravelThin from '../../assets/scenery/gravel-thin.webp';
import tar from '../../assets/scenery/tar-day.webp';
import tarDense from '../../assets/scenery/tar-day-2x.webp';
import wornWhite from '../../assets/scenery/worn-white.webp';
import wornYellow from '../../assets/scenery/worn-yellow.webp';

const SURFACES = [['tar', window.devicePixelRatio > 1 ? tarDense : tar, 640], ['thin', gravelThin, 256], ['thick', gravelThick, 256], ['white', wornWhite, 256], ['yellow', wornYellow, 256]] as const;

/** How long the land takes to go dark, in px. */
const NIGHTFALL = 520;
/** The road is drawn in strips this tall, so the browser never has to work through the whole of it at once. */
const STRIP = 700;

/** The land and the road, drawn once per layout. The car is moved separately. */
export const Drawing = memo(({ trip }: { trip: Trip }) => {
  const { width, height, pieces, fields, stones, dashed, anchors } = trip;
  const [start] = anchors;
  const [kerb, line, verge] = width >= 1024 ? [10, 4, 26] : [5, 3, 12];
  const round = verge * 1.7;
  /** `to` leaves out what the next layer covers: painting tar under tar is most of the work on a phone. */
  const layer = (name: string, inset: number, span: Span, to?: number) =>
    pieces.map((piece, i) => {
      // A stroke's rounded ends reach half its width past the piece.
      const reach = (piece.width ?? 0) / 2 + verge + 2;
      if (to === inset || piece.bottom + reach < span.top || piece.top - reach > span.bottom) { return null; }
      return piece.width === null
        ? <path key={i} className={`${name} is-shape`} d={to === undefined ? piece.outline(inset, span) : piece.bands(inset, to, span)} />
        : (
          <Fragment key={i}>
            <path className={name} d={piece.line(span)} strokeWidth={piece.width - 2 * inset} />
            <path className={`${name} is-shape`} d={piece.corners(inset, round, span)} />
          </Fragment>
        );
    });
  /** The rounded end of a stroke lies over the next piece, which then has to be tarred again. */
  const stroked = (span: Span) => pieces.some(({ width: even, top, bottom }) => even !== null && bottom + even > span.top && top - even < span.bottom);
  const night = fields.find((field) => field.name === 'night')?.y ?? height;
  const dashes = width >= 1024 ? centreDashes(anchors, dashed, 36, 34) : centreDashes(anchors, dashed, 22, 22);
  // One px of overlap: phones have fractional pixels, and two edges that only just meet let the land through.
  const strips = Array.from({ length: Math.ceil(height / STRIP) }, (_, i) => ({ top: i * STRIP, bottom: Math.min(height, (i + 1) * STRIP + 1) }));

  return (
    <div className="drawing" aria-hidden="true">
      {fields.map((field, i) => (
        <Fragment key={field.name}>
          <div className={`field field-${field.name}`} style={{ top: field.y, height: (fields[i + 1]?.y ?? height) - field.y }}>
            <div className="ground" data-depth="0.8" />
          </div>
          {i > 0 && <div className={`seam seam-${field.name}`} style={{ top: field.y }} />}
        </Fragment>
      ))}
      <div className="sea-wall" style={{ top: 0, height: fields[1]?.y }}>
        <span style={{ right: width - start.x + start.w / 2 - 8 }} className="shore-left" />
        <span style={{ left: start.x + start.w / 2 - 8 }} className="shore-right" />
      </div>
      <svg className="road-surfaces">
        <defs>
          {SURFACES.map(([name, href, size]) => (
            <pattern key={name} id={`road-${name}`} width={size} height={size} patternUnits="userSpaceOnUse"><image href={href} width={size} height={size} /></pattern>
          ))}
          <linearGradient id="road-nightfall" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={night - NIGHTFALL / 2} y2={night + NIGHTFALL / 2}>
            <stop offset="0" stopColor="#060d0b" stopOpacity="0" />
            <stop offset="1" stopColor="#060d0b" stopOpacity="0.8" />
          </linearGradient>
        </defs>
      </svg>
      {strips.map((span) => (
        <svg key={span.top} className="road-drawing" style={{ top: span.top }} width={width} height={span.bottom - span.top} viewBox={`0 ${span.top} ${width} ${span.bottom - span.top}`}>
          {layer('road-gravel-thin', -verge, span, kerb)}
          {layer('road-gravel-thin', -verge * 0.6, span, kerb)}
          {layer('road-gravel-thick', -verge * 0.3, span, kerb)}
          {span.bottom > night - NIGHTFALL / 2 && layer('road-nightfall', -verge, span, kerb)}
          {layer('road-tar', 0, span)}
          {layer('road-edge', kerb, span, kerb + line)}
          {layer('road-tar', kerb + line, span, stroked(span) ? undefined : kerb + line)}
          {pieces.map((piece, i) => piece.width === null && piece.bottom > span.top && piece.top < span.bottom
            && <path key={i} className="road-wear" d={piece.bands(kerb * 6, kerb * 11, span)} />)}
          <path className="road-dash" d={dashes.filter(({ top, bottom }) => bottom > span.top && top < span.bottom).map(({ d }) => d).join('')} />
        </svg>
      ))}
      {stones.map(({ km, x, y }) => (
        <span key={km} className="roadside" style={{ left: x, top: y }}>
          <KmStone place="Nashik" km={km} cap={km <= 145 ? 'NH 160' : undefined} />
        </span>
      ))}
    </div>
  );
});
Drawing.displayName = 'Drawing';
