import { RoadPaint } from '../../components/road/Road';
import { placeParts } from '../../components/road/placeNames';
import { m, AnimatePresence } from '../../components/ui/motion';

/**
 * The route so far: the destination, the stay and the places, filled in as they are chosen.
 * The list doubles as the progress indicator, so it stays in step order in the DOM and is flipped in CSS.
 */
export function PlanRoad({ step, destination, stay, places }: { step: number; destination: string; stay: string; places: Array<string> }) {
  const current = (n: number) => (step === n ? 'step' as const : undefined);
  return (
    <ol className="plan-road" aria-label="Progress">
      <li aria-current={current(1)} className={`plan-to ${destination ? '' : 'plan-unset'}`}>
        <span className="sr-only">Destination:</span>
        <RoadPaint stone={!!destination}>{destination || 'Where to?'}</RoadPaint>
      </li>
      <li aria-current={current(2)} className="plan-stay">
        {stay ? (
          <m.p key={stay} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <span className="plan-kicker">stay at</span> {placeParts(stay).name}
          </m.p>
        ) : (
          <p className="plan-slot">Your stay</p>
        )}
      </li>
      <li aria-current={current(3)} className="plan-places">
        {places.length > 0 ? (
          <ul aria-label="Saved from this stay">
            <AnimatePresence initial={false}>
              {places.map((name) => (
                <m.li key={name} initial={{ opacity: 0, x: 48 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 48 }} transition={{ duration: 0.22, ease: [0.22, 0.8, 0.2, 1] }}>
                  {placeParts(name).name}
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <p className="plan-slot">Places to see</p>
        )}
      </li>
    </ol>
  );
}
