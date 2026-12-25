import { expect, test } from 'vitest';
import { plant } from './planting';

test('trees grow along the road but never over words, even once they have drifted', () => {
  const words = { left: 0, right: 500, top: 800, bottom: 1600 };
  const trees = plant({ anchors: [{ top: 0, bottom: 4000, x: 720, w: 400 }], fields: [{ name: 'dawn', y: 0 }, { name: 'ghat', y: 2000 }], keepClear: [words], width: 1440, height: 4000, spare: 120 });
  expect(trees.length).toBeGreaterThan(10);
  expect(trees.some((t) => t.x - t.size / 2 < words.right && t.y + t.size / 2 + 120 > words.top && t.y - t.size / 2 - 120 < words.bottom)).toBe(false);
  expect(trees.filter((t) => t.y > 2000).every((t) => t.field === 'ghat')).toBe(true);
});
