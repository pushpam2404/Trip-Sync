/** Things nearer than the road pass faster than it, things further away pass slower. */
export interface Layer {
  el: HTMLElement;
  /** Middle of the element on the page, before it is moved. */
  y: number;
  reach: number;
  /** 1 moves with the road, 0.8 is further down, 1.3 is nearer to you. */
  depth: number;
  /** Runs across the page instead, this many window widths per window height. */
  across: number;
}

/** How far a layer sits from its place when its middle is `fromCentre` below the middle of the window. */
export const drift = (fromCentre: number, depth: number) => fromCentre * (depth - 1);

export function findLayers(page: HTMLElement): Array<Layer> {
  const els = [...page.querySelectorAll<HTMLElement>('[data-depth], [data-across]')];
  for (const el of els) { el.style.translate = ''; }
  const origin = page.getBoundingClientRect().top;
  return els.map((el) => {
    const { top, height } = el.getBoundingClientRect();
    return { el, y: top - origin + height / 2, reach: height / 2, depth: Number(el.dataset.depth ?? 1), across: Number(el.dataset.across ?? 0) };
  });
}

export function moveLayers(layers: Array<Layer>, pageTop: number) {
  const { innerHeight, innerWidth } = window;
  for (const { el, y, reach, depth, across } of layers) {
    const fromCentre = y + pageTop - innerHeight / 2;
    const away = Math.abs(fromCentre) > innerHeight * 0.8 + reach;
    const x = -(fromCentre / innerHeight) * across * innerWidth;
    el.style.translate = away ? '' : `${x.toFixed(1)}px ${drift(fromCentre, depth).toFixed(1)}px`;
  }
}
