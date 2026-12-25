export type TreeKind = 'palm' | 'round' | 'wide';

/** The outline of a canopy from above: a ring of leafy lobes. */
function crown(lobes: number, radius: number, wobble: number) {
  const points = Array.from({ length: lobes }, (_, i) => {
    const angle = (i / lobes) * Math.PI * 2;
    const r = radius + wobble * Math.sin(i * 2.4);
    return [100 + r * Math.cos(angle), 100 + r * Math.sin(angle)].map((n) => n.toFixed(1)).join(' ');
  });
  const bulge = (radius * 0.62 * Math.PI * 2) / lobes;
  return `M${points[0]}${[...points.slice(1), points[0]].map((p) => `A${bulge.toFixed(1)} ${bulge.toFixed(1)} 0 0 1 ${p}`).join('')}Z`;
}

const FROND = 'M100 100C112 78 112 40 100 8C88 40 88 78 100 100Z';
const fronds = (count: number, from: number, size: number) =>
  Array.from({ length: count }, (_, i) => <path key={i} d={FROND} transform={`rotate(${from + (i * 360) / count + (i % 3) * 5} 100 100) translate(100 100) scale(${size}) translate(-100 -100)`} />);

const CROWNS = {
  round: [crown(11, 68, 6), crown(9, 45, 6), crown(7, 20, 4)],
  wide: [crown(15, 74, 9), crown(12, 52, 8), crown(8, 28, 6)],
};

/** A tree seen from above. It throws a hard shadow, so it reads as standing over whatever it covers. */
export function Tree({ kind }: { kind: TreeKind }) {
  return (
    <svg viewBox="0 0 200 200" className="tree" aria-hidden="true">
      {kind === 'palm' ? (
        <>
          <g className="tree-shadow" transform="translate(16 20)">{fronds(9, 0, 0.92)}</g>
          <g className="tree-low">{fronds(9, 0, 0.92)}</g>
          <g className="tree-high">{fronds(7, 24, 0.62)}</g>
          <circle cx="100" cy="100" r="7" className="tree-low" />
        </>
      ) : (
        <>
          <path className="tree-shadow" d={CROWNS[kind][0]} transform="translate(18 22)" />
          <path className="tree-low" d={CROWNS[kind][0]} />
          <path className="tree-high" d={CROWNS[kind][1]} transform="translate(-7 -8)" />
          <path className="tree-top" d={CROWNS[kind][2]} transform="translate(-14 -16)" />
        </>
      )}
    </svg>
  );
}
