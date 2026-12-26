export interface Playing {
  seek: (scroll: number) => void;
  stop: () => void;
}

/**
 * Ties an animation to the page's scroll, from the top to `end` px. The browser runs it together with the scroll
 * itself, so what moves here never trails the road. Browsers without scroll timelines are told where they are by `seek`.
 */
export function playByScroll(el: HTMLElement, keyframes: Array<Keyframe>, end: number): Playing {
  if (typeof ScrollTimeline === 'function') {
    // In px, because the default range changes when a phone's address bar slides away.
    const animation = el.animate(keyframes, { fill: 'both', timeline: new ScrollTimeline({ source: document.documentElement }), rangeStart: '0px', rangeEnd: `${end}px` });
    return { seek: () => undefined, stop: () => animation.cancel() };
  }
  const animation = el.animate(keyframes, { fill: 'both', duration: end });
  animation.pause();
  animation.currentTime = window.scrollY;
  return { seek: (scroll) => { animation.currentTime = scroll; }, stop: () => animation.cancel() };
}
