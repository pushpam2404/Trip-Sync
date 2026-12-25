import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTrips } from '../contexts/TripContext';
import { m, AnimatePresence } from '../components/ui/motion';
import { ListSkeleton } from '../components/ui/Skeleton';
import { Notice } from '../components/ui/Notice';
import { useStartTrip } from '../hooks/useStartTrip';
import type { Trip } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { Sheet } from '../components/ui/Sheet';
import { RouteTurnoff } from './RouteTurnoff';
import { Plate } from '../components/ui/Plate';
import { HistoryIcon, TrashIcon, PeopleIcon, PinIcon, CarIcon, BikeIcon, TrainIcon, WalkIcon } from '../components/ui/icons';
import '../styles/routes.css';

const MODE_ICON = { '4W': CarIcon, '2W': BikeIcon, train: TrainIcon, walking: WalkIcon } as const;

function dateValue(date: string) {
  const value = new Date(`${date} 00:00`).getTime();
  return Number.isNaN(value) ? 0 : value;
}

function TripItem({ trip, onRepeat, onRemove }: { trip: Trip; onRepeat: () => void; onRemove: () => void }) {
  const ModeIcon = MODE_ICON[trip.mode] ?? CarIcon;
  return (
    <m.li
      className="routes-entry history-entry"
      exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, transition: { duration: 0.18 } }}
      style={{ overflow: 'hidden' }}
    >
      <div className="history-date-line">
        <time>{trip.date}</time>
        {trip.duration && <span>Route estimate {trip.duration}</span>}
      </div>
      <RouteTurnoff action="Drive again" to={trip.to} detail={`from ${trip.from}`} onClick={onRepeat} aria-label={`Drive again from ${trip.from} to ${trip.to}`} />
      <div className="history-detail">
        <div className="history-facts">
          {trip.vehicleNumber ? <Plate reg={trip.vehicleNumber} /> : <ModeIcon className="size-5" aria-label={trip.mode} />}
          <span className="inline-flex items-center gap-1.5">
            <PeopleIcon className="size-4" aria-hidden="true" />
            {trip.travelers} traveller{trip.travelers === 1 ? '' : 's'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PinIcon className="size-4" aria-hidden="true" />
            {trip.stops} stop{trip.stops === 1 ? '' : 's'}
          </span>
        </div>
        <div className="routes-actions">
          <button type="button" className="icon-btn icon-btn-danger" onClick={onRemove} aria-label={`Delete trip from ${trip.from} to ${trip.to}`}>
            <TrashIcon className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </m.li>
  );
}

export default function HistoryScreen() {
  const { trips, removeTrip, clearTrips, isLoading, loadError, reload } = useTrips();
  const startTrip = useStartTrip();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const orderedTrips = useMemo(() => trips
    .map((trip, index) => ({ trip, index }))
    .sort((a, b) => dateValue(b.trip.date) - dateValue(a.trip.date) || a.index - b.index)
    .map(({ trip }) => trip), [trips]);

  return (
    <div className="routes-screen mx-auto w-full max-w-5xl px-4 pb-10 pt-4 sm:px-8 sm:pt-8">
      <PageHeader
        title="Trip history"
        action={
          trips.length > 0 ? (
            <button type="button" className="btn btn-quiet btn-sm text-danger" onClick={() => setConfirmOpen(true)}>
              Clear all
            </button>
          ) : undefined
        }
      >
        {trips.length > 0 ? 'Your latest drives, with their recorded route estimates.' : undefined}
      </PageHeader>

      {isLoading && trips.length === 0 ? (
        <div className="side-road routes-state"><ListSkeleton rows={3} label="Loading trip history" /></div>
      ) : loadError ? (
        <div className="side-road routes-state">
          <Notice action={<button type="button" className="btn btn-outline btn-sm" onClick={() => { void reload(); }}>Try again</button>}>{loadError}</Notice>
        </div>
      ) : trips.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No trips logged yet"
          action={<Link to="/sakha?tab=route" className="btn btn-primary">Start a trip</Link>}
        >
          When you end a trip on the map screen, it appears here with its route, vehicle and travellers.
        </EmptyState>
      ) : (
        <ul className="side-road turnoffs routes-list history-list">
          <AnimatePresence initial={false}>
            {orderedTrips.map((trip) => (
              <TripItem key={trip.id} trip={trip} onRepeat={() => startTrip(trip.from, trip.to)} onRemove={() => { void removeTrip(trip.id); }} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <Sheet open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Clear trip history?">
        <p className="mb-5 text-ink-soft">This deletes all {trips.length} logged trips. It cannot be undone.</p>
        <div className="flex gap-3 pb-1">
          <button type="button" className="btn btn-outline flex-1" onClick={() => setConfirmOpen(false)}>Keep them</button>
          <button
            type="button"
            className="btn btn-danger flex-1"
            onClick={() => {
              void clearTrips();
              setConfirmOpen(false);
            }}
          >
            Delete all
          </button>
        </div>
      </Sheet>
    </div>
  );
}
