import { useEffect, useState } from 'react';
import type { LatLng, NearbyPlace, WaypointStop } from '../../types';
import { calculateDistance, formatDistance, getPlaceDetails, searchNearbyPlaces } from '../../services/mapService';
import { Sheet } from '../ui/Sheet';
import { PlaceInput } from '../ui/PlaceInput';
import { Spinner } from '../ui/Spinner';
import { Notice } from '../ui/Notice';
import '../../styles/drive.css';
import { FuelIcon, FoodIcon, AtmIcon, ChargerIcon, ArrowLeftIcon } from '../ui/icons';

const CATEGORIES = [
  { label: 'Petrol', keyword: 'Petrol Pumps', icon: FuelIcon },
  { label: 'Food', keyword: 'Restaurants', icon: FoodIcon },
  { label: 'ATM', keyword: 'ATMs', icon: AtmIcon },
  { label: 'EV charging', keyword: 'EV Charging', icon: ChargerIcon },
];

interface AddStopSheetProps {
  open: boolean;
  onClose: () => void;
  /** Where to search around. Null when the device location is not known yet. */
  around: LatLng | null;
  /** What `around` is, in words: "you", or the place the route starts from. */
  near: string;
  onAdd: (stop: WaypointStop) => void;
}

export function AddStopSheet({ open, onClose, around, near, onAdd }: AddStopSheetProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [results, setResults] = useState<Array<NearbyPlace & { metres: number }> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setCategory(null);
      setResults(null);
      setError(null);
    }
  }, [open]);

  const search = async (label: string, keyword: string) => {
    if (!around) {
      setError('Your location is not available yet, so there is nothing to search around.');
      return;
    }
    setError(null);
    setCategory(label);
    setResults(null);
    const places = await searchNearbyPlaces(keyword, around);
    const sorted = places
      .map((p) => ({ ...p, metres: calculateDistance(around, p) }))
      .sort((a, b) => a.metres - b.metres);
    if (sorted.length === 0) { setError(`No ${label.toLowerCase()} places found nearby.`); }
    setResults(sorted);
  };

  const addFromSuggestion = async (placeId: string) => {
    const details = await getPlaceDetails(placeId);
    if (!details) {
      setError('Could not load that place. Pick another one.');
      return;
    }
    onAdd({ name: details.name, lat: details.lat, lng: details.lng });
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Add a stop">
      {category === null ? (
        <div className="space-y-5 pb-1">
          {error && <Notice>{error}</Notice>}
          <PlaceInput label="Search for a place" value={query} onChange={setQuery} onSelect={(s) => { void addFromSuggestion(s.placeId); }} placeholder="Name of a town, hotel, dhaba" />
          <div className="side-road add-stop-road">
            <h3 className="t-heading mb-3">Or pick what you need nearby</h3>
            <div className="turnoffs">
              {CATEGORIES.map(({ label, keyword, icon: Icon }) => (
                <button key={label} type="button" className="turnoff" onClick={() => { void search(label, keyword); }}>
                  <Icon className="size-7" aria-hidden="true" />
                  <span className="font-display text-xl font-bold">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="pb-1">
          <button
            type="button"
            className="btn btn-quiet mb-2 -ml-4"
            onClick={() => {
              setCategory(null);
              setResults(null);
              setError(null);
            }}
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            All categories
          </button>
          <h3 className="t-title mb-3">{category} near {near}</h3>
          {results === null && <div className="py-8"><Spinner label="Searching" /></div>}
          {error && <Notice tone="info">{error}</Notice>}
          <ul className="road-list">
            {results?.map((place) => (
              <li key={place.id}>
                <span className="road-list-paint tnum">{formatDistance(place.metres)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{place.name}</span>
                  {place.address && <span className="block truncate text-sm text-ink-soft">{place.address}</span>}
                </span>
                <button
                  type="button"
                  className="btn btn-outline"
                  aria-label={`Add ${place.name}`}
                  onClick={() => {
                    onAdd({ name: place.name, lat: place.lat, lng: place.lng });
                    onClose();
                  }}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}
