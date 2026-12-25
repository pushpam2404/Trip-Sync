import type { CSSProperties, ReactNode } from 'react';
import { devanagari } from '../../components/road/placeNames';

type Lane = readonly [centre: number, width: number];

interface StretchProps {
  /** Where the road runs past this stretch, as fractions of the page width. */
  road: Lane;
  phone?: Lane;
  km?: number;
  className?: string;
  children?: ReactNode;
}

/** On phones the road pulls back to a strip down the left while there is something to read. */
const STRIP: Lane = [0.075, 0.15];
const FULL: Lane = [0.5, 0.94];

const sides = ([centre, width]: Lane, prefix: string) => ({ [`--${prefix}l`]: `${(centre - width / 2) * 100}vw`, [`--${prefix}w`]: `${width * 100}vw` });

export function Stretch({ road, phone = STRIP, km, className = '', children }: StretchProps) {
  const style: CSSProperties = { ...sides(road, 'd'), ...sides(phone, 'p') };
  return (
    <div className={`stretch ${className}`} data-road={road.join(',')} data-road-phone={phone.join(',')} data-km={km} style={style}>
      {children}
    </div>
  );
}

/** A town's name lettered across the road as you drive in. */
export function Town({ name, road, km }: { name: string; road: Lane; km: number }) {
  return (
    <Stretch road={road} phone={FULL} km={km} className="town">
      <p className="town-paint on-tar">
        <span className="town-deva" lang="mr">{devanagari(name)}</span>
        <span className="town-latin">{name}</span>
      </p>
    </Stretch>
  );
}
