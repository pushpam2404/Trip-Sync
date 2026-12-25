import type { ReactNode } from 'react';

/** Screen title on an overhead gantry sign, with the page action below it. */
export function PageHeader({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className="pb-5">
      <div className="gantry gantry-top">
        <div className="gantry-face">
          <h1 className="t-title">{title}</h1>
          {children && <p className="mt-1.5 max-w-prose text-white/90">{children}</p>}
        </div>
      </div>
      {action && <div className="mt-3 flex justify-end">{action}</div>}
    </header>
  );
}
