import { reverseGeocode } from './mapService';

export const CURRENT_LOCATION = 'Current Location';

/** Asks the browser for the user's position and turns it into an address. Throws with a message fit to show. */
export async function getCurrentAddress(): Promise<string> {
  if (!navigator.geolocation) {
    throw new Error('This browser can’t share your location. Type the place instead.');
  }

  let position: GeolocationPosition;
  try {
    position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000 });
    });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 1) {
      throw new Error('Location is blocked. Allow it in your browser’s site settings, or type the place instead.', { cause: error });
    }
    throw new Error('Couldn’t get your location. Check that it’s turned on, or type the place instead.', { cause: error });
  }

  const address = await reverseGeocode(position.coords.latitude, position.coords.longitude);
  if (!address) { throw new Error('Couldn’t find an address for your location. Type the place instead.'); }
  return address;
}

/** Leaves a typed place alone and swaps "Current Location" for the user's address. */
export const fillCurrentLocation = async (place: string): Promise<string> => (place === CURRENT_LOCATION ? getCurrentAddress() : place);
