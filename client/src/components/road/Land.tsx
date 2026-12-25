import { Tree } from './Tree';
import type { TreeKind } from './Tree';

type Spot = readonly [left: number, top: number, size: number, kind: TreeKind];

const GROVE: Array<Spot> = [[12, 24, 7, 'wide'], [70, 16, 5, 'round'], [84, 58, 8, 'wide'], [38, 72, 6, 'round'], [22, 92, 5, 'round']];

/**
 * Open country beside the road, seen from above. For parts of a screen with nothing to read:
 * never put words on it. `trees` are placed by their middle, in percent, and sized in rem.
 */
export function Land({ kind = 'plots', trees = GROVE, className = '' }: { kind?: 'plots' | 'contours'; trees?: Array<Spot>; className?: string }) {
  return (
    <div className={`land ${className}`} aria-hidden="true">
      <div className="land-ground"><div className={`land-grain land-${kind}`} /></div>
      {trees.map(([left, top, size, tree]) => (
        <span key={`${left}-${top}`} className="land-tree" style={{ left: `${left}%`, top: `${top}%`, width: `${size}rem`, height: `${size}rem` }}>
          <Tree kind={tree} />
        </span>
      ))}
    </div>
  );
}
