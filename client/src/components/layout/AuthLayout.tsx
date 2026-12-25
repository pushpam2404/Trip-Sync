import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Land } from '../road/Land';
import { Logo } from '../ui/Logo';
import { RoadArt } from '../ui/RoadArt';
import { ArrowLeftIcon } from '../ui/icons';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Optional content anchored straight onto the road beside the form (e.g. demo turn-off streets). */
  side?: ReactNode;
  footer?: ReactNode;
  /** Back link target, shown above the title. */
  back?: { to: string; label: string };
  /** For multi-step flows, e.g. { current: 1, total: 2 }. */
  step?: { current: number; total: number };
  /** Labels for each step in the progress list. */
  stepLabels?: ReadonlyArray<string>;
  /** Vehicle waiting on the starting road. */
  vehicleMode?: '4W' | '2W';
}

const VERGE_TREES: ComponentProps<typeof Land>['trees'] = [[60, 14, 9, 'wide'], [10, 30, 6, 'round'], [80, 52, 7, 'round'], [35, 86, 11, 'wide']];

const DEFAULT_STEP_LABELS = ['Phone and password', 'Name and vehicles'];

/** Full-land starting-road layout: asphalt runs up the left, content sits directly on the land. */
export function AuthLayout({
  title,
  subtitle,
  children,
  side,
  footer,
  back,
  step,
  stepLabels = DEFAULT_STEP_LABELS,
  vehicleMode = '4W',
}: AuthLayoutProps) {
  const hasSide = !!side;

  return (
    <div className="auth-page" data-side={hasSide}>
      <div className="auth-verge"><Land trees={VERGE_TREES} /></div>
      <div className="auth-road-col on-dark" aria-hidden="true">
        <RoadArt stage={step?.current} totalStages={step?.total} vehicleMode={vehicleMode} />
      </div>

      <main className="auth-main pt-safe pb-safe">
        <div
          className="auth-content-wrap flex flex-1 flex-col justify-between py-6 lg:py-10"
          data-has-side={hasSide ? 'true' : undefined}
        >
          <div className={`flex flex-wrap items-center justify-between gap-4 ${hasSide ? 'lg:pl-10' : ''}`}>
            <Logo />
            {step && (
              <p className="tnum text-sm font-semibold text-ink-soft">
                Step {step.current} of {step.total}
              </p>
            )}
          </div>

          <div className={`my-auto py-8 lg:py-12 ${hasSide ? 'auth-grid lg:my-0 flex flex-col gap-8 lg:grid' : 'max-w-[30rem] lg:max-w-[34rem]'}`}>
            {hasSide && (
              <div className="lg:order-1">
                {side}
              </div>
            )}

            <div className={hasSide ? 'lg:order-2' : ''}>
              {back && (
                <Link
                  to={back.to}
                  className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-ink-soft hover:text-ink"
                >
                  <ArrowLeftIcon className="size-4" aria-hidden="true" />
                  {back.label}
                </Link>
              )}

              {step && (
                <ol className="setup-steps mb-5" aria-label="Setup progress">
                  {stepLabels.slice(0, step.total).map((label, index) => {
                    const num = index + 1;
                    const state = num < step.current ? 'done' : num === step.current ? 'current' : 'next';
                    return (
                      <li
                        key={label}
                        data-state={state}
                        aria-current={state === 'current' ? 'step' : undefined}
                      >
                        <span className="setup-step-dot" aria-hidden="true" />
                        <span>{label}</span>
                      </li>
                    );
                  })}
                </ol>
              )}

              <h1 className="t-display">{title}</h1>
              {subtitle && <p className="mt-3 max-w-md text-lg text-ink-soft">{subtitle}</p>}
              <div className="mt-7">{children}</div>
              {footer && <div className="mt-7 text-ink-soft">{footer}</div>}
            </div>
          </div>

          {hasSide && <Land className="auth-land" />}
          <p className={`text-sm text-ink-muted ${hasSide ? 'lg:pl-10' : ''}`}>
            Maps by Mappls. Built as a student project.
          </p>
        </div>
      </main>
    </div>
  );
}
