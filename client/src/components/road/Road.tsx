import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { KmStone } from './KmStone';
import { Land } from './Land';
import { placeParts } from './placeNames';

const VERGE_TREES: ComponentProps<typeof Land>['trees'] = [[58, 45, 7.5, 'wide'], [8, 54, 5, 'round'], [84, 60, 5, 'round'], [30, 98, 8, 'wide']];

/**
 * A screen the road runs through. `children` sit on the tarmac under the one
 * overhead sign; `land` sits beside the road on wide screens, after it on phones.
 */
export function RoadScreen({ title, meta, children, land }: { title: string; meta?: ReactNode; children: ReactNode; land?: ReactNode }) {
  return (
    <div className="road-screen">
      <div className="road-verge"><Land trees={VERGE_TREES} /></div>
      <div className="tarmac on-dark">
        <header className="gantry">
          <div className="gantry-board">
            <h1>{title}</h1>
            {meta && <p className="tnum text-lg font-semibold">{meta}</p>}
          </div>
        </header>
        {children}
      </div>
      {land && (
        <div className="road-land">
          <div className="road-narrows" aria-hidden="true" />
          {land}
        </div>
      )}
    </div>
  );
}

/** Words painted across the tarmac, sized to the road. `stone` stands a kilometre stone beside them. */
export function RoadPaint({ children: text, stone = false }: { children: string; stone?: boolean }) {
  const { name, rest } = placeParts(text);
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
  // Short names fill the road on one line; long ones are sized to sit on two.
  const letters = Math.max(longestWord, name.length > 14 ? Math.ceil(name.length * 0.6) : name.length, 5);
  const size: CSSProperties & Record<'--letters', number> = { '--letters': letters };
  return (
    <div className="paint">
      <p>
        <span className="paint-name" style={size}>{name}</span>
        {rest && <span className="paint-rest">{rest}</span>}
      </p>
      {stone && <span aria-hidden="true"><KmStone place={name} /></span>}
    </div>
  );
}
