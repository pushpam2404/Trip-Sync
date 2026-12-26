import { playByScroll } from './scrollPlay';
import type { Playing } from './scrollPlay';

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
  /** Set only while the layer is near the window, so the rest of the page costs nothing. */
  playing?: Playing;
}

/** How far a layer sits from its place when its middle is `fromCentre` below the middle of the window. */
export const drift = (fromCentre: number, depth: number) => fromCentre * (depth - 1);

export function findLayers(page: HTMLElement): Array<Layer> {
  return [...page.querySelectorAll<HTMLElement>('[data-depth], [data-across]')].map((el) => {
    const { top, height } = el.getBoundingClientRect();
    return { el, y: top + window.scrollY + height / 2, reach: height / 2, depth: Number(el.dataset.depth ?? 1), across: Number(el.dataset.across ?? 0) };
  });
}

export function rest(layer: Layer) {
  layer.playing?.stop();
  layer.playing = undefined;
  layer.el.style.translate = '';
}

/** Sets the layers near the window drifting with the scroll and rests the others. */
export function wakeLayers(layers: Array<Layer>, scroll: number, end: number, view: { width: number; height: number }) {
  for (const layer of layers) {
    const { el, y, reach, depth, across } = layer;
    const near = Math.abs(y - scroll - view.height / 2) < view.height * 1.5 + reach;
    if (near === Boolean(layer.playing)) { continue; }
    if (!near) { rest(layer); continue; }
    const at = (scrolled: number) => {
      const fromCentre = y - scrolled - view.height / 2;
      return `${(-(fromCentre / view.height) * across * view.width).toFixed(1)}px ${drift(fromCentre, depth).toFixed(1)}px`;
    };
    el.style.translate = at(scroll);
    layer.playing = playByScroll(el, [{ translate: at(0) }, { translate: at(end) }], end);
  }
}
