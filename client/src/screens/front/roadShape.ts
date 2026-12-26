/** A stretch of page the road passes straight through: centre and width in px. */
export interface Anchor {
  top: number;
  bottom: number;
  x: number;
  w: number;
}

export interface KmPost {
  y: number;
  km: number;
}

export interface Span { top: number; bottom: number }

/**
 * One piece of road: a stroke through the hairpins, an outline everywhere else. Each path can be cut down to the
 * part that shows in a span of the page, since a browser goes over the whole of a path for every tile it paints.
 */
export interface Piece extends Span {
  width: number | null;
  line: (span?: Span) => string;
  outline: (inset: number, span?: Span) => string;
  /** Two bands along the edges, between one inset and another. */
  bands: (from: number, to: number, span?: Span) => string;
  /** Rounds off the inside of every hairpin, where the edge of a stroke comes to a needle point. */
  corners: (inset: number, round: number, span?: Span) => string;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Centre and width of the road at a height on the page. */
export function roadAt(anchors: Array<Anchor>, y: number) {
  let previous = anchors[0];
  for (const next of anchors) {
    if (y < next.top) {
      const gap = next.top - previous.bottom;
      const t = gap > 0 ? ease(Math.min(1, Math.max(0, (y - previous.bottom) / gap))) : 1;
      return { x: mix(previous.x, next.x, t), w: mix(previous.w, next.w, t) };
    }
    previous = next;
  }
  return { x: previous.x, w: previous.w };
}

/** Unit vector pointing down the road. */
export function headingAt(anchors: Array<Anchor>, y: number) {
  const dx = roadAt(anchors, y + 1).x - roadAt(anchors, y - 1).x;
  const length = Math.hypot(dx, 2);
  return { x: dx / length, y: 2 / length };
}

export function kmAt(posts: Array<KmPost>, y: number): number {
  let previous = posts[0];
  for (const next of posts) {
    if (y < next.y) { return next === previous ? next.km : mix(previous.km, next.km, (y - previous.y) / (next.y - previous.y)); }
    previous = next;
  }
  return previous.km;
}

/** The inverse of kmAt: where on the page a kilometre stone stands. */
export function yOfKm(posts: Array<KmPost>, km: number): number {
  const index = Math.max(1, posts.findIndex((post) => post.km <= km));
  const [a, b] = [posts[index - 1], posts[index]];
  return mix(a.y, b.y, (km - a.km) / (b.km - a.km));
}

const STEP = 8;
const ALL: Span = { top: -Infinity, bottom: Infinity };
const inside = <P extends { y: number }>(points: Array<P>, { top, bottom }: Span, spare: number) => points.filter(({ y }) => y >= top - spare && y <= bottom + spare);

/** Pieces overlap by this much so no land shows through the seams. */
const OVERLAP = 1;

/** Steeper than this (cosine from straight down) an even road is stroked, or it would look pinched in the hairpins. */
const HAIRPIN = 0.45;

const join = (points: Array<{ x: number; y: number }>) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;

interface Point { x: number; y: number }

/** Where segment ab crosses segment cd. */
function crossing(a: Point, b: Point, c: Point, d: Point): Point | null {
  const [abx, aby, cdx, cdy] = [b.x - a.x, b.y - a.y, d.x - c.x, d.y - c.y];
  const turn = abx * cdy - aby * cdx;
  if (turn === 0) { return null; }
  const t = ((c.x - a.x) * cdy - (c.y - a.y) * cdx) / turn;
  const u = ((c.x - a.x) * aby - (c.y - a.y) * abx) / turn;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + abx * t, y: a.y + aby * t } : null;
}

/**
 * The bends too tight for a line `reach` px from the centre to follow. `middle` keeps that distance from both
 * legs, so a circle about it touches the road's edge on either side.
 */
export function tightBends(points: Array<Point & { heading: Point }>, reach: number) {
  const bends: Array<{ middle: Point; legs: Array<Point> }> = [];
  for (let i = 1; i < points.length - 1; i++) {
    const [before, after] = [points[i].x - points[i - 1].x, points[i + 1].x - points[i].x];
    if (before === 0 || before * after > 0) { continue; }
    const inward = -Math.sign(before);
    const away = ({ x, y, heading }: Point & { heading: Point }) => {
      const across = Math.sign(heading.y) * inward;
      return { x: x + across * heading.y * reach, y: y - across * heading.x * reach };
    };
    const span = Math.min(i, points.length - 1 - i);
    const leg = (step: number) => Array.from({ length: span + 1 }, (_, n) => away(points[i + n * step]));
    const [up, down] = [leg(-1), leg(1)];
    const found = up.slice(1).flatMap((p, m) => down.slice(1).flatMap((q, n) => {
      const middle = crossing(up[m], p, down[n], q);
      return middle ? [{ middle, legs: points.slice(i - m - 1, i + n + 2) }] : [];
    })).at(-1);
    if (found) { bends.push(found); }
  }
  return bends;
}

export function roadPieces(anchors: Array<Anchor>, from: number, to: number): Array<Piece> {
  const cuts = [from, ...anchors.flatMap((a) => [a.top, a.bottom]), to].filter((y, i, all) => y >= from && y <= to && (i === 0 || y > all[i - 1]));
  const spans: Array<{ start: number; end: number; steady: boolean }> = [];
  for (let i = 1; i < cuts.length; i++) {
    const [start, end] = [cuts[i - 1], cuts[i]];
    const steady = Math.abs(roadAt(anchors, start).w - roadAt(anchors, end - 0.01).w) < 0.5;
    const last = spans.at(-1);
    if (steady && last?.steady) { last.end = end; } else { spans.push({ start, end, steady }); }
  }
  return spans.map(({ start, end, steady }) => {
    const count = Math.max(1, Math.ceil((end - start) / STEP));
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const y = mix(start - OVERLAP, end + OVERLAP, i / count);
      return { y, ...roadAt(anchors, y), heading: headingAt(anchors, y) };
    });
    // Measured straight across the page: square to the road, the inside of a tight bend would fold over itself.
    const side = (shown: typeof points, inset: number, sign: number) =>
      shown.map((p) => ({ x: p.x + sign * (p.w / 2 - inset / p.heading.y), y: p.y }));
    const width = steady && points.some((p) => p.heading.y < HAIRPIN) ? points[0].w : null;
    const bends = new Map<number, ReturnType<typeof tightBends>>();
    const bendsAt = (reach: number) => {
      const found = bends.get(reach) ?? tightBends(points, reach);
      bends.set(reach, found);
      return found;
    };
    return {
      top: start,
      bottom: end,
      width,
      // Cut a road's width outside the span, so the rounded ends stay out of it.
      line: (span = ALL) => join(inside(points, span, points[0].w * 2)),
      corners: (inset, round, span = ALL) => {
        if (width === null) { return ''; }
        const reach = width / 2 + round;
        const radius = round + inset;
        return bendsAt(reach).filter(({ legs }) => inside(legs, span, reach).length > 0).map(({ middle, legs }) => {
          const touch = (p: Point) => ({ x: middle.x + ((p.x - middle.x) / reach) * radius, y: middle.y + ((p.y - middle.y) / reach) * radius });
          const [from, to] = [touch(legs[0]), touch(legs[legs.length - 1])];
          const sweep = middle.x < legs[legs.length >> 1].x ? 0 : 1;
          return `${join([from, ...legs, to])}A${radius.toFixed(1)} ${radius.toFixed(1)} 0 0 ${sweep} ${from.x.toFixed(1)} ${from.y.toFixed(1)}Z`;
        }).join('');
      },
      bands: (from, to, span = ALL) => {
        const shown = inside(points, span, STEP * 2);
        return [1, -1].map((sign) => `${join([...side(shown, from, sign), ...side(shown, to, sign).reverse()])}Z`).join('');
      },
      outline: (inset, span = ALL) => {
        const shown = inside(points, span, STEP * 2);
        return `${join([...side(shown, inset, 1), ...side(shown, inset, -1).reverse()])}Z`;
      },
    };
  });
}

/** The centre line as separate dashes, each `dash` px long: one dashed stroke down the whole page is slow to paint. */
export function centreDashes(anchors: Array<Anchor>, spans: Array<Span>, dash: number, gap: number): Array<Span & { d: string }> {
  const at = (y: number): Point => ({ x: roadAt(anchors, y).x, y });
  return spans.flatMap(({ top, bottom }) => {
    const dashes: Array<Span & { d: string }> = [];
    let points = [at(top)];
    let gone = 0;
    // Even steps along the road, not down the page, or the dashes would stretch in the hairpins.
    for (let y = top; y <= bottom; y += 3 * headingAt(anchors, y).y) {
      const p = at(y);
      const last = points[points.length - 1];
      gone += Math.hypot(p.x - last.x, p.y - last.y);
      if (gone > dash + gap) { points = [p]; gone = 0; continue; }
      if (gone > dash) {
        if (points.length > 1) { dashes.push({ top: points[0].y, bottom: last.y, d: join(points) }); }
        points = [p];
        continue;
      }
      points.push(p);
    }
    return dashes;
  });
}
