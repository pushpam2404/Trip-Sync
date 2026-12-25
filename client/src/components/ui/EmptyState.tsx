import type { ComponentType, ReactNode } from 'react';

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
    <div className="overflow-hidden rounded-lg bg-surface">
      {/* An empty stretch of road */}
      <div className="relative grid h-28 place-items-center bg-asphalt" aria-hidden="true">
        <span className="absolute inset-x-0 top-1/2 h-1 bg-[repeating-linear-gradient(to_right,var(--accent)_0_1.5rem,transparent_1.5rem_3rem)]" />
        <span className="relative grid size-14 place-items-center rounded-full border-4 border-danger bg-white text-[#14170f]">
          <Icon className="size-6" />
        </span>
      </div>
      <div className="flex flex-col items-start gap-3 p-5">
        <h2 className="t-heading text-xl">{title}</h2>
        <p className="max-w-md text-ink-soft">{children}</p>
        {action}
      </div>
    </div>
  );
}
