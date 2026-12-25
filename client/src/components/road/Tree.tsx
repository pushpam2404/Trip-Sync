import type { CSSProperties } from 'react';

export type TreeKind = 'palm' | 'round' | 'wide';

/** A tree from above, filling its box with the crown; the shadow falls outside it. `pick` chooses between two of each kind. */
export function Tree({ kind, pick = 0 }: { kind: TreeKind; pick?: number }) {
  const crown: CSSProperties & Record<'--crown', string> = { '--crown': `var(--${kind}-${(pick % 2) + 1})` };
  return <span className="tree" style={crown} aria-hidden="true" />;
}
