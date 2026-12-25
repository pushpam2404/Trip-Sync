import type { ComponentProps, ReactNode } from 'react';
import { ArrowRightIcon } from '../components/ui/icons';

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
