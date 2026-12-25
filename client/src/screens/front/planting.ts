import type { TreeKind } from '../../components/road/Tree';
import { roadAt } from './roadShape';
import type { Anchor } from './roadShape';

export interface Box { left: number; right: number; top: number; bottom: number }
export interface Planted { x: number; y: number; size: number; depth: number; kind: TreeKind; pick: number; field: string }

const KINDS = new Map<string, Array<TreeKind>>([
  ['dawn', ['palm']],
  ['morning', ['round', 'palm', 'wide']],
  ['noon', ['wide', 'round']],
  ['ghat', ['round', 'wide', 'round']],
  ['dusk', ['wide', 'round']],
]);

/** The same page always grows the same trees. */
const chance = (seed: number) => { const n = Math.sin(seed * 127.1) * 43_758.5453; return n - Math.floor(n); };

interface Site { anchors: Array<Anchor>; fields: Array<{ name: string; y: number }>; keepClear: Array<Box>; width: number; height: number; spare: number }

/**
 * Trees along both edges of the road, leaning over it, and loose ones on the open land.
 * They drift against the page, so `spare` is how far one may wander before it would cover words or a button.
 */
export function plant({ anchors, fields, keepClear, width, height, spare }: Site): Array<Planted> {
  const wide = width >= 1024;
  const step = wide ? 150 : 210;
  // The shadow falls to the right, about 0.4 of a crown past it.
  const clear = (tree: Box) => !keepClear.some((b) => b.left < tree.right + (tree.right - tree.left) * 0.4 && b.right > tree.left && b.top < tree.bottom + spare && b.bottom > tree.top - spare);
  return Array.from({ length: Math.floor(height / step) }, (_, i) => i).flatMap((i) => {
    const size = (wide ? 130 : 84) * (1 + chance(i + 1) * 1.1) * Math.min(1.35, Math.max(1, width / 1700));
    const y = i * step + chance(i + 7) * step * 0.6;
    const beside = [y - size / 2, y, y + size / 2].map((at) => roadAt(anchors, at));
    const left = Math.min(...beside.map((r) => r.x - r.w / 2));
    const right = Math.max(...beside.map((r) => r.x + r.w / 2));
    const verge = i % 3 < 2;
    const onLeft = chance(i + 3) < 0.5;
    const room = onLeft ? left : width - right;
    if (!verge && room < size) { return []; }
    const lean = size * (0.22 + chance(i + 5) * 0.12);
    const along = verge ? size / 2 - lean : size / 2 + chance(i + 11) * (room - size * 0.6);
    const x = onLeft ? left - along : right + along;
    const tree = { left: x - size / 2, right: x + size / 2, top: y - size / 2, bottom: y + size / 2 };
    if (tree.right < 0 || tree.left > width || !clear(tree)) { return []; }
    const field = fields.filter((f) => f.y <= y).at(-1)?.name ?? 'dawn';
    const kinds = KINDS.get(field) ?? ['round'];
    return [{ x, y, size, depth: verge ? 1.16 + chance(i + 9) * 0.12 : 1.05, kind: kinds[i % kinds.length], pick: i, field }];
  });
}
