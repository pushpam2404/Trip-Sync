/** Time constant of the glide: a wheel notch is all but done in a third of a second. */
const EASE_MS = 60;

/** The next position on the way from `at` to `to`, the same path whatever the screen's frame rate. */
export function glideStep(at: number, to: number, elapsed: number) {
  const next = to + (at - to) * Math.exp(-elapsed / EASE_MS);
  return Math.abs(to - next) < 0.5 ? to : next;
}

const LINE = 40;

/**
 * Eases wheel and trackpad scrolling on computers and calls `onMove` in the same frame. Touch, keys, the scroll bar,
 * links and find-in-page stay the browser's own: whenever something else moves the page, the glide lets go.
 */
export function glide(onMove: () => void) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) { return () => undefined; }
  let to = 0;
  let at = 0;
  let last = 0;
  let frame = 0;
  const letGo = () => { cancelAnimationFrame(frame); frame = 0; };
  const step = (time: number) => {
    // Browsers round the position to a device pixel; further off than that, someone else has moved the page.
    if (Math.abs(window.scrollY - at) > 2) { letGo(); return; }
    at = glideStep(at, to, Math.min(50, Math.max(0, time - last)));
    last = time;
    window.scrollTo({ top: at, behavior: 'instant' });
    onMove();
    frame = at === to ? 0 : requestAnimationFrame(step);
  };
  const wheel = (event: WheelEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) { return; }
    event.preventDefault();
    const { scrollHeight, clientHeight } = document.documentElement;
    const unit = [1, LINE, clientHeight][event.deltaMode];
    if (!frame) {
      // Carries on from the exact place the last glide ended, or a slow finger's part pixels would be rounded away.
      if (Math.abs(window.scrollY - to) > 1) { to = window.scrollY; }
      at = to;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
    to = Math.min(scrollHeight - clientHeight, Math.max(0, to + event.deltaY * unit));
  };
  window.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('keydown', letGo);
  window.addEventListener('pointerdown', letGo);
  return () => {
    letGo();
    window.removeEventListener('wheel', wheel);
    window.removeEventListener('keydown', letGo);
    window.removeEventListener('pointerdown', letGo);
  };
}
