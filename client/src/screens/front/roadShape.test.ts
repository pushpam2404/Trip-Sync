import { expect, test } from 'vitest';
import { headingAt, kmAt, roadAt, roadPieces, yOfKm } from './roadShape';

const anchors = [{ top: 0, bottom: 100, x: 50, w: 40 }, { top: 200, bottom: 300, x: 150, w: 20 }];
const posts = [{ y: 0, km: 170 }, { y: 100, km: 145 }, { y: 300, km: 0 }];

test('the road holds straight beside a stop and bends only between stops', () => {
  expect(roadAt(anchors, 60)).toEqual({ x: 50, w: 40 });
  expect(roadAt(anchors, 150)).toEqual({ x: 100, w: 30 });
  expect(headingAt(anchors, 50)).toEqual({ x: 0, y: 1 });
  expect(roadPieces(anchors, 0, 300).map((piece) => piece.width)).toEqual([null, null, null]);
});

test('only an even road thrown across the page is stroked, so hairpins keep their width', () => {
  const hairpin = [{ top: 0, bottom: 0, x: 0, w: 20 }, { top: 100, bottom: 100, x: 400, w: 20 }];
  expect(roadPieces(hairpin, 0, 100).map((piece) => piece.width)).toEqual([20]);
});

test('kilometres count down and stones stand where the count says', () => {
  expect(kmAt(posts, 50)).toBe(157.5);
  expect(kmAt(posts, 999)).toBe(0);
  expect(kmAt(posts, yOfKm(posts, 90))).toBeCloseTo(90);
});

test('the inside of a hairpin is a circle that touches both legs, and a gentle bend is left alone', () => {
  const bend = (width: number) => [{ top: 0, bottom: 0, x: 0, w: width }, { top: 300, bottom: 300, x: 900, w: width }, { top: 600, bottom: 600, x: 0, w: width }];
  const [tight] = roadPieces(bend(60), 0, 600).map((piece) => piece.corners(0, 40));
  expect(tight).toMatch(/A40\.0 40\.0 0 0 0 /u);
  expect(tight.split('Z')).toHaveLength(2);
  const wide = [{ top: 0, bottom: 0, x: 0, w: 20 }, { top: 900, bottom: 900, x: 100, w: 20 }, { top: 1800, bottom: 1800, x: 0, w: 20 }];
  expect(roadPieces(wide, 0, 1800)[0].corners(0, 10)).toBe('');
});
