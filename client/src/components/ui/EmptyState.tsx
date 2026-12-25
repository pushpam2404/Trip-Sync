import type { ComponentType, ReactNode } from 'react';

/** An empty list: an open stretch of road with the next step written beside it. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="side-road flex min-h-80 flex-col items-start justify-center gap-3 py-10">
      <Icon className="size-8" />
      <h2 className="t-title">{title}</h2>
      <p className="max-w-md text-lg text-ink-soft">{children}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
