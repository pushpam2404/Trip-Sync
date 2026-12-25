import { useEffect, useRef, useState } from 'react';
import { findLayers, moveLayers } from './depth';
import { plant } from './planting';
import type { Planted } from './planting';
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

/** What the overhead sign needs to know. */
export interface Reading {
  km: number;
  bend: { turn: 'left' | 'right'; metres: number } | null;
  /** Hairpins behind you. */
  turned: number;
}

/** Where the car sits in the window while you scroll. */
const carLine = () => window.innerHeight * (window.innerWidth >= 1024 ? 0.66 : 0.73);
const LANE = 0.24;
const PICTURED = '.field, .seam, .sea-wall, .planted, .rail, .ridge';

const numbers = (value: string | undefined) => (value ?? '').split(',').map(Number);

function survey(page: HTMLElement): Trip {
  const width = page.clientWidth;
  const wide = width >= 1024;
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
    trees: plant({ anchors, fields, keepClear, width, height, spare: window.innerHeight * 0.14 }),
    pieces: roadPieces(anchors, 0, height),
    width,
    height,
    park: (parkBox.top + parkBox.bottom) / 2,
    towns: [...page.querySelectorAll<HTMLElement>('.town-paint')].map((el) => ({ el, y: box(el).top })),
  };
}

/** Lays the road past everything marked data-road, then moves the car along it as the page scrolls. */
export function useDrive() {
  const page = useRef<HTMLElement>(null);
  const car = useRef<HTMLDivElement>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [reading, setReading] = useState<Reading>({ km: 170, bend: null, turned: 0 });

  useEffect(() => {
    const el = page.current;
    if (!el) { return; }
    const measure = () => setTrip(survey(el));
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, []);

  // Pictures download as you come near them: only the first screen at first, then well ahead once you scroll.
  useEffect(() => {
    const el = page.current;
    if (!el || !trip) { return; }
    const watch = (margin: string) => {
      const near = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) { target.toggleAttribute('data-near', true); near.unobserve(target); }
        }
      }, { rootMargin: margin });
      for (const pictured of el.querySelectorAll(PICTURED)) { near.observe(pictured); }
      return near;
    };
    let near = watch('0px');
    const lookAhead = () => { near.disconnect(); near = watch('100% 0px'); };
    window.addEventListener('scroll', lookAhead, { once: true, passive: true });
    return () => { near.disconnect(); window.removeEventListener('scroll', lookAhead); };
  }, [trip]);

  useEffect(() => {
    const el = page.current;
    const vehicle = car.current;
    if (!el || !vehicle || !trip) { return; }
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const layers = still.matches ? [] : findLayers(el);
    let frame = 0;
    const drive = () => {
      frame = 0;
      const top = el.getBoundingClientRect().top;
      moveLayers(layers, top);
      const line = carLine();
      const reached = Math.min(trip.park, line - top);
      // With reduced motion the car stays parked in Mumbai and only the sign keeps count.
      const y = still.matches ? Math.min(line, trip.park) : Math.max(line * 0.5, reached);
      const road = roadAt(trip.anchors, y);
      const heading = headingAt(trip.anchors, y);
      // A wide road is measured straight across the page, so it is narrower on the slant; the hairpins keep their width.
      const slant = road.w > window.innerWidth * 0.18 ? heading.y : 1;
      const size = Math.min(150, Math.max(22, road.w * 0.17 * slant));
      const lane = road.w * LANE * slant * slant;
      const x = road.x + heading.y * lane;
      const screenY = y + top - heading.x * lane;
      const turn = (Math.atan2(heading.x, -heading.y) * 180) / Math.PI;
      vehicle.style.setProperty('--bend', `${(((turn + 360) % 360) - 180).toFixed(1)}deg`);
      vehicle.style.transform = `translate3d(${x.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) rotate(${turn.toFixed(2)}deg) scale(${(size / 100).toFixed(3)})`;

      for (const town of trip.towns) { town.el.toggleAttribute('data-lit', reached > town.y - 220); }

      const km = Math.round(kmAt(trip.posts, reached));
      const index = trip.bends.findIndex((bend) => bend.y > reached);
      const turned = index === -1 ? trip.bends.length : index;
      const next = trip.bends.at(index === -1 ? trip.bends.length : index);
      const near = next && reached > trip.bends[0].y - 500;
      const metres = next ? Math.max(50, Math.round((next.y - reached) / 50) * 50) : 0;
      setReading((old) => {
        const bend = near ? { turn: next.turn, metres } : null;
        return old.km === km && old.bend?.metres === bend?.metres && old.turned === turned && Boolean(old.bend) === Boolean(bend) ? old : { km, bend, turned };
      });
    };
    const request = () => { frame ||= requestAnimationFrame(drive); };
    drive();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
    };
  }, [trip]);

  return { page, car, trip, reading };
}
