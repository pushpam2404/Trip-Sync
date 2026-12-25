import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigation } from '../contexts/NavigationContext';
import { CURRENT_LOCATION, getCurrentAddress } from '../services/location';
import { useStartTrip } from './useStartTrip';

/** From and to, "my location" turned into an address, then on to choosing a vehicle. */
export function useRouteForm() {
  const { origin, destination, setOrigin, setDestination } = useNavigation();
  const startTrip = useStartTrip();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    setError(null);
    const places = [origin.trim(), destination.trim()];
    if (places.includes('')) {
      setError('Enter both a starting point and a destination.');
      return;
    }
    setBusy(true);
    try {
      const [from, to] = await Promise.all(places.map((place) => (place === CURRENT_LOCATION ? getCurrentAddress() : place)));
      startTrip(from, to);
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : String(error_));
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void go();
  };

  return { origin, destination, setOrigin, setDestination, busy, error, submit };
}
