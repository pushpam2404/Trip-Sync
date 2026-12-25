import type { TravelMode } from '../../types';
import { TrainIcon, WalkIcon } from '../ui/icons';

/** What you are travelling in, from above, pointing up the road. */
export function Vehicle({ mode }: { mode: TravelMode }) {
  if (mode === 'train' || mode === 'walking') {
    const Icon = mode === 'train' ? TrainIcon : WalkIcon;
    return <Icon className="vehicle vehicle-body h-auto" strokeWidth={1.5} aria-hidden="true" />;
  }
  return (
    <svg viewBox="0 0 84 150" className="vehicle" aria-hidden="true">
      <g className="vehicle-body">
        <path className="beam" d={mode === '4W' ? 'M16 12 L-22 -130 H106 L68 12 Z' : 'M38 12 L10 -120 H74 L46 12 Z'} />
        {mode === '4W' ? (
          <>
            <path d="M6 44h8v24H6zM70 44h8v24h-8zM6 104h8v24H6zM70 104h8v24h-8z" fill="#0c0e10" />
            <path d="M22 8h40l12 14v112l-8 10H18l-8-10V22z" fill="#d7dcd8" />
            <path d="M18 50h48l-6 18H24zM24 122h36l5 12H19z" fill="#14181c" />
            <path d="M24 68h36v54H24z" fill="#f6f7f4" />
            <path d="M15 72l5 2v44l-5 4zM69 72l-5 2v44l5 4z" fill="#14181c" />
            <path d="M15 20l6-7h8v7zM69 20l-6-7h-8v7z" fill="#fff1b8" />
            <path d="M14 136h12v6H18zM70 136H58v6h8z" fill="#c8261c" />
          </>
        ) : (
          <>
            <path d="M38 8h8v32h-8zM38 108h8v34h-8z" fill="#0c0e10" />
            <path d="M18 40l24-8 24 8v7l-24-6-24 6z" fill="#87938d" />
            <path d="M34 44h16l5 26-7 46H36l-7-46z" fill="#d7dcd8" />
            <path d="M34 76h16l-3 36H37z" fill="#14181c" />
            <path d="M37 32h10v7H37z" fill="#fff1b8" />
            <path d="M37 116h10v6H37z" fill="#c8261c" />
          </>
        )}
      </g>
    </svg>
  );
}
