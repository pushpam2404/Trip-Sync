import type { ReactNode } from 'react';

/** Screen title, set large on the land. Screens with the road's overhead sign use that instead. */
export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 pb-6 pt-2">
      <div className="min-w-0">
        <h1 className="t-display">{title}</h1>
        {children && <p className="mt-2 max-w-prose text-lg text-ink-soft">{children}</p>}
      </div>
      {action}
    </header>
  );
}
