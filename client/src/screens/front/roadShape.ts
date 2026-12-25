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

/** One piece of road: a stroke through the hairpins, an outline everywhere else. */
export interface Piece {
  line: string;
  width: number | null;
  outline: (inset: number) => string;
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
/** Pieces overlap by this much so no land shows through the seams. */
const OVERLAP = 1;

/** Steeper than this (cosine from straight down) an even road is stroked, or it would look pinched in the hairpins. */
const HAIRPIN = 0.45;

const join = (points: Array<{ x: number; y: number }>) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;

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
    const side = (inset: number, sign: number) =>
      points.map((p) => ({ x: p.x + sign * (p.w / 2 - inset / p.heading.y), y: p.y }));
    return {
      line: join(points),
      width: steady && points.some((p) => p.heading.y < HAIRPIN) ? points[0].w : null,
      outline: (inset) => `${join([...side(inset, 1), ...side(inset, -1).reverse()])}Z`,
    };
  });
}
