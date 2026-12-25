import type { ComponentProps, ReactNode } from 'react';
import { Land } from '../components/road/Land';
import { ArrowRightIcon } from '../components/ui/icons';

/** Clips only while leaving: clipped at rest, a turn-off loses the tarmac that joins it to the road. */
export const ROUTE_EXIT = { opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, overflow: 'hidden', transition: { duration: 0.18 } };

export function RouteTurnoff({ to, detail, action = 'Start', ...button }: { to: string; detail: ReactNode; action?: string } & Omit<ComponentProps<'button'>, 'children' | 'className'>) {
  return (
    <button type="button" className="routes-turnoff" {...button}>
      <span className="routes-turnoff-copy">
        <span className="routes-turnoff-name">{to}</span>
        <span className="routes-turnoff-origin">{detail}</span>
      </span>
      <span className="routes-turnoff-action">{action}</span>
      <ArrowRightIcon className="size-6 shrink-0" aria-hidden="true" />
    </button>
  );
}

/** Under a list, the road carries on through open country to the bottom of the screen. */
export function RoadOn() {
  return (
    <div className="road-on" aria-hidden="true">
      <Land trees={[[9, 40, 9, 'wide'], [24, 82, 6, 'round'], [36, 30, 6, 'round'], [45, 74, 9, 'wide'], [58, 38, 7, 'round'], [73, 66, 10, 'wide'], [88, 28, 7, 'round'], [96, 84, 9, 'wide']]} />
    </div>
  );
}
