import type { ComponentProps, ReactNode } from 'react';
import { ArrowRightIcon } from '../ui/icons';

/** A saved route, or any one-tap destination, as a side street off the road. Use inside `.turnoffs`. */
export function TurnOff({ to, detail, ...button }: { to: string; detail?: ReactNode } & Omit<ComponentProps<'button'>, 'children' | 'className'>) {
  return (
    <button type="button" className="turnoff" {...button}>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-xl font-bold leading-tight">{to}</span>
        {detail && <span className="block truncate text-sm font-medium opacity-85">{detail}</span>}
      </span>
      <ArrowRightIcon className="size-6" aria-hidden="true" />
    </button>
  );
}
