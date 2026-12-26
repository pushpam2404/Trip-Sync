import { useEffect, useRef, useState } from 'react';
import { findLayers, rest, wakeLayers } from './depth';
import { glide } from './glide';
import { plant } from './planting';
import type { Planted } from './planting';
import { setReading, START } from './reading';
import { carTransform, poseAt, rideFrames, shadowTransform } from './ride';
import { playByScroll } from './scrollPlay';
import { headingAt, kmAt, roadAt, roadPieces, yOfKm } from './roadShape';
import type { Anchor, KmPost, Piece } from './roadShape';

export interface Bend {
  y: number;
  turn: 'left' | 'right';
}

export interface Trip {
  anchors: Array<Anchor>;
  posts: Array<KmPost>;
  bends: Array<Bend>;
  pieces: Array<Piece>;
  stones: Array<{ km: number; x: number; y: number }>;
  /** Stretches with a centre line. It stops wherever words cross it. */
  dashed: Array<{ top: number; bottom: number }>;
  fields: Array<{ name: string; y: number }>;
  trees: Array<Planted>;
  width: number;
  height: number;
  park: number;
  towns: Array<{ el: HTMLElement; y: number }>;
}

const isWide = () => matchMedia('(min-width: 1024px)').matches;
/** The window without counting on a phone's address bar, which comes and goes as you scroll. */
const viewport = () => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight });
/** Where the car sits in the window while you scroll. */
const carLine = () => viewport().height * (isWide() ? 0.66 : 0.73);
const PICTURED = '.field, .seam, .sea-wall, .planted, .rail, .ridge';

const numbers = (value: string | undefined) => (value ?? '').split(',').map(Number);

function survey(page: HTMLElement): Trip {
  const width = page.clientWidth;
  const wide = isWide();
  const origin = page.getBoundingClientRect().top;
  const box = (el: Element) => {
    const rect = el.getBoundingClientRect();
    return { top: rect.top - origin, bottom: rect.bottom - origin, left: rect.left, right: rect.right };
  };

  const bends: Array<Bend> = [];
  const posts: Array<KmPost> = [];
  const anchors = [...page.querySelectorAll<HTMLElement>(wide ? '[data-road]' : '[data-road-phone]')].flatMap((el): Array<Anchor> => {
    const { top, bottom } = box(el);
    const [x, w] = numbers(wide ? el.dataset.road : el.dataset.roadPhone).map((part) => part * width);
    if (el.dataset.km) { posts.push({ y: top + (bottom - top) / 2, km: Number(el.dataset.km) }); }
    if (!el.dataset.bends) { return [{ top, bottom, x, w }]; }
    const xs = numbers(wide ? el.dataset.bends : el.dataset.bendsPhone);
    return xs.map((part, i) => {
      const y = top + ((bottom - top) * i) / (xs.length - 1);
      // Heading down the page, a bend at the right edge turns back to the driver's right.
      if (i > 0 && i < xs.length - 1) { bends.push({ y, turn: part > xs[i - 1] ? 'right' : 'left' }); }
      return { top: y, bottom: y, x: part * width, w };
    });
  });

  // The count starts where the car is parked, not at the top of the page.
  posts[0].y = carLine();
  const height = page.scrollHeight;
  const parkBox = box(page.querySelector('[data-park]') ?? page);
  const solids = [...page.querySelectorAll<HTMLElement>('[data-solid]')].map((el) => {
    // Words that stick to the window while the page moves need their whole column kept clear.
    const column = el.dataset.solid === 'column' && el.parentElement ? box(el.parentElement) : box(el);
    return { ...box(el), top: column.top, bottom: column.bottom };
  });
  const stone = wide ? { w: 88, h: 120 } : { w: 60, h: 92 };
  const stones = Array.from({ length: 16 }, (_, i) => 160 - i * 10).flatMap((km) => {
    const y = yOfKm(posts, km);
    const beside = [y - stone.h, y - stone.h / 2, y].map((at) => roadAt(anchors, at));
    const spots = [Math.min(...beside.map((r) => r.x - r.w / 2)) - stone.w - 10, Math.max(...beside.map((r) => r.x + r.w / 2)) + 10];
    const free = spots.find((x) => x > 4 && x + stone.w < width - 4 && !solids.some((s) => s.left < x + stone.w + 12 && s.right > x - 12 && s.top < y + 12 && s.bottom > y - stone.h - 12));
    return free === undefined || Math.abs(headingAt(anchors, y).x) > 0.8 ? [] : [{ km, x: free, y: y - stone.h }];
  });

  const land = [...page.querySelectorAll<HTMLElement>('[data-field]')].map((el) => ({ name: el.dataset.field ?? '', y: box(el).top }));
  // The sea ends where the road starts to leave the front.
  const fields = land.map((field, i) => (i === 1 ? { ...field, y: Math.min(field.y, anchors[0].bottom) } : field));
  const keepClear = [...solids, ...stones.map(({ x, y }) => ({ left: x, right: x + stone.w, top: y, bottom: y + stone.h }))];

  const words = [...page.querySelectorAll(wide ? '.start-title, .town-paint, .arrival-name' : '.start-title, .start-more, .town-paint, .arrival-name')].map(box);
  const dashed = [...words, { top: height }].map(({ top }, i) => ({ top: words[i - 1]?.bottom ?? 0, bottom: top }));

  return {
    anchors,
    posts,
    bends,
    stones,
    dashed,
    fields,
    trees: plant({ anchors, fields, keepClear, width, height, spare: viewport().height * 0.14 }),
    pieces: roadPieces(anchors, 0, height),
    width,
    height,
    park: (parkBox.top + parkBox.bottom) / 2,
    towns: [...page.querySelectorAll<HTMLElement>('.town-paint')].map((el) => ({ el, y: box(el).top })),
  };
}

/** Lays the road past everything marked data-road, then sets the car driving along it as the page scrolls. */
export function useDrive() {
  const page = useRef<HTMLElement>(null);
  const car = useRef<HTMLDivElement>(null);
  const [trip, setTrip] = useState<Trip | null>(null);

  useEffect(() => {
    const el = page.current;
    if (!el) { return; }
    const measure = () => setTrip(survey(el));
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    void document.fonts.ready.then(measure);
    return () => { observer.disconnect(); setReading(START); };
  }, []);

  // The first screen's pictures come first. The rest follow once it is up, so none is still on its way when you reach it.
  useEffect(() => {
    const el = page.current;
    if (!el || !trip || el.dataset.awake) { return; }
    const first = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) { if (isIntersecting) { target.toggleAttribute('data-near', true); } }
    });
    for (const pictured of el.querySelectorAll(PICTURED)) { first.observe(pictured); }
    const wake = () => { el.dataset.awake = 'true'; first.disconnect(); };
    let timer = 0;
    const settle = () => { timer = window.setTimeout(wake, 800); };
    if (document.readyState === 'complete') { settle(); } else { window.addEventListener('load', settle, { once: true }); }
    window.addEventListener('scroll', wake, { once: true, passive: true });
    return () => {
      first.disconnect();
      clearTimeout(timer);
      window.removeEventListener('load', settle);
      window.removeEventListener('scroll', wake);
    };
  }, [trip]);

  useEffect(() => {
    const el = page.current;
    const vehicle = car.current;
    const shadow = vehicle?.querySelector<HTMLElement>('.vehicle-shadow');
    if (!el || !vehicle || !shadow || !trip) { return; }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const view = viewport();
    const line = carLine();
    const end = Math.max(1, document.documentElement.scrollHeight - view.height);

    // With reduced motion the car stays parked in Mumbai and only the sign keeps count.
    const pose = poseAt(trip, line, still ? 0 : window.scrollY);
    vehicle.style.position = still ? 'absolute' : '';
    vehicle.style.transform = carTransform(pose);
    shadow.style.transform = shadowTransform(pose);
    const frames = still ? null : rideFrames(trip, line, end);
    const ride = frames ? [playByScroll(vehicle, frames.car, end), playByScroll(shadow, frames.shadow, end)] : [];
    const layers = still ? [] : findLayers(el);

    let frame = 0;
    const drive = () => {
      frame = 0;
      const scroll = window.scrollY;
      wakeLayers(layers, scroll, end, view);
      for (const { seek } of ride) { seek(scroll); }
      for (const { playing } of layers) { playing?.seek(scroll); }

      const reached = Math.min(trip.park, line + scroll);
      for (const town of trip.towns) { town.el.toggleAttribute('data-lit', reached > town.y - 220); }
      const km = Math.round(kmAt(trip.posts, reached));
      vehicle.toggleAttribute('data-night', km < 50);
      const index = trip.bends.findIndex((bend) => bend.y > reached);
      const next = trip.bends.at(index);
      const near = index !== -1 && next && reached > trip.bends[0].y - 500;
      setReading({
        km,
        bend: near ? { turn: next.turn, metres: Math.max(50, Math.round((next.y - reached) / 50) * 50) } : null,
        turned: index === -1 ? trip.bends.length : index,
      });
    };
    const request = () => { frame ||= requestAnimationFrame(drive); };
    drive();
    window.addEventListener('scroll', request, { passive: true });
    const stopGliding = still ? () => undefined : glide(drive);
    return () => {
      stopGliding();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      for (const { stop } of ride) { stop(); }
      for (const layer of layers) { rest(layer); }
    };
  }, [trip]);

  return { page, car, trip };
}
