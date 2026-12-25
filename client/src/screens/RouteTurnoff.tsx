import type { ComponentProps, ReactNode } from 'react';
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
