import type { Maneuver } from '../../services/mapService';
import { formatDistance } from '../../services/mapService';
import type { LucideProps } from '../ui/icons';
import { TurnLeftIcon, TurnRightIcon, StraightIcon, UTurnIcon, MergeIcon, PinIcon } from '../ui/icons';
import type { DriveStep } from './driveSteps';

const MANEUVER_ICON: Record<Maneuver, typeof StraightIcon> = {
  left: TurnLeftIcon,
  right: TurnRightIcon,
  straight: StraightIcon,
  uturn: UTurnIcon,
  merge: MergeIcon,
};

export function StepIcon({ step, ...icon }: { step: DriveStep } & LucideProps) {
  const Icon = step.place ? PinIcon : MANEUVER_ICON[step.maneuver];
  return <Icon aria-hidden="true" {...icon} />;
}

/** Every direction from start to finish, arrows painted on a slim road. */
export function StepList({ steps, current }: { steps: Array<DriveStep>; current?: number }) {
  return (
    <ol className="road-list">
      {steps.map((step, i) => {
        const active = i === current;
        return (
          <li key={i} aria-current={active ? 'step' : undefined}>
            <span className="road-list-paint"><StepIcon step={step} className="size-7" strokeWidth={2.75} /></span>
            <span className={`min-w-0 flex-1 leading-snug break-words ${active ? 'font-bold' : ''}`}>{step.text}</span>
            {step.distance > 0 && <span className="tnum shrink-0 text-ink-soft">{formatDistance(step.distance)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
