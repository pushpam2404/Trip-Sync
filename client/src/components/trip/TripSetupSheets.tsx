import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { useUI } from '../../contexts/UIContext';
import type { TravelMode, UserProfile, Vehicle } from '../../types';
import { Sheet } from '../ui/Sheet';
import { Plate } from '../ui/Plate';
import { Notice } from '../ui/Notice';
import { Vehicle as VehicleDrawing } from '../road/Vehicle';
import { EditIcon, CheckIcon, CloseIcon, NavigateIcon } from '../ui/icons';
import '../../styles/drive.css';

const MODES: Array<{ mode: TravelMode; label: string }> = [
  { mode: '4W', label: 'Car' },
  { mode: '2W', label: 'Bike' },
  { mode: 'train', label: 'Train' },
  { mode: 'walking', label: 'Walk' },
];

/**
 * Everything between "I want to go there" and the map, on one sheet: how you are
 * travelling, which vehicle, how many people. Filled in with the likely answers, so
 * most trips need only the start button.
 */
export function TripSetupSheets() {
  const { activeModal, setActiveModal } = useUI();
  const { origin, destination, startNavigation } = useNavigation();
  const { user, saveProfile } = useAuth();

  const [pickedMode, setPickedMode] = useState<TravelMode | null>(null);
  const [pickedVehicle, setPickedVehicle] = useState<string | null>(null); // vehicle id or 'other'
  const [otherReg, setOtherReg] = useState('');
  const [travelers, setTravelers] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mode = pickedMode ?? (user?.twoWheelers.length && !user.fourWheelers.length ? '2W' : '4W');
  const ownVehicle = mode === '4W' || mode === '2W';
  const listKey = mode === '2W' ? 'twoWheelers' : 'fourWheelers';
  const vehicles: Array<Vehicle> = user?.[listKey] ?? [];
  const selected = pickedVehicle ?? vehicles[0]?.id ?? 'other';

  const close = () => {
    setActiveModal(null);
    setPickedMode(null);
    setPickedVehicle(null);
    setOtherReg('');
    setTravelers(1);
    setEditingId(null);
    setError(null);
  };

  const pickMode = (next: TravelMode) => {
    setPickedMode(next);
    setPickedVehicle(null);
    setEditingId(null);
    setError(null);
  };

  const confirm = () => {
    if (!ownVehicle) {
      startNavigation({ from: origin, to: destination, mode, travelers: 1 });
      close();
      return;
    }
    const chosen = vehicles.find((v) => v.id === selected);
    const vehicleNumber = chosen ? chosen.regNumber : otherReg.trim().toUpperCase() || undefined;
    startNavigation({ from: origin, to: destination, mode, travelers, vehicleNumber });
    close();
  };

  const saveEdit = async () => {
    if (!user || !editingId) { return; }
    const reg = editDraft.trim().toUpperCase();
    if (!reg) { return; }
    const next: Pick<UserProfile, 'name' | 'twoWheelers' | 'fourWheelers'> = {
      name: user.name,
      twoWheelers: user.twoWheelers,
      fourWheelers: user.fourWheelers,
    };
    next[listKey] = user[listKey].map((v) => (v.id === editingId ? { ...v, regNumber: reg } : v));
    const result = await saveProfile(next);
    if (result.success) {
      setEditingId(null);
      setError(null);
    } else {
      setError(result.message ?? 'Could not save the vehicle.');
    }
  };

  return (
    <Sheet open={activeModal !== null} onClose={close} title="Start your trip" focusKey={activeModal ?? ''}>
      <p className="-mt-2 mb-4 text-lg break-words">
        {origin} to {destination}
      </p>
      <fieldset className="tarmac on-dark setup-road">
        <legend className="sr-only">How are you travelling?</legend>
        <div className="setup-lanes">
          {MODES.map(({ mode: value, label }) => (
            <label key={value} className="setup-lane">
              <input type="radio" name="travel-mode" className="sr-only" checked={mode === value} onChange={() => pickMode(value)} />
              <VehicleDrawing mode={value} />
              <span className="setup-lane-name">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {ownVehicle && (
        <div className="space-y-4 pt-5">
          <fieldset>
            <legend className="t-heading mb-1">{mode === '2W' ? 'Which bike?' : 'Which car?'}</legend>
            <div className="rows">
              {vehicles.map((v) => (
                <div key={v.id} className="flex min-h-14 items-center gap-3 py-1">
                  {editingId === v.id ? (
                    <>
                      <input
                        className="input flex-1 uppercase"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value.toUpperCase())}
                        aria-label="Registration number"
                        autoFocus
                      />
                      <button type="button" className="icon-btn" onClick={() => { void saveEdit(); }} aria-label="Save registration number">
                        <CheckIcon className="size-5" />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => setEditingId(null)} aria-label="Cancel editing">
                        <CloseIcon className="size-5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
                        <input
                          type="radio"
                          name="vehicle"
                          className="size-5 accent-[var(--accent)]"
                          checked={selected === v.id}
                          onChange={() => setPickedVehicle(v.id)}
                        />
                        <Plate reg={v.regNumber} />
                      </label>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit ${v.regNumber}`}
                        onClick={() => {
                          setEditingId(v.id);
                          setEditDraft(v.regNumber);
                        }}
                      >
                        <EditIcon className="size-5" />
                      </button>
                    </>
                  )}
                </div>
              ))}
              <div className="py-1">
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="vehicle"
                    className="size-5 accent-[var(--accent)]"
                    checked={selected === 'other'}
                    onChange={() => setPickedVehicle('other')}
                  />
                  <span className="font-semibold">{vehicles.length ? 'A different one' : 'Vehicle number, if you want it in your history'}</span>
                </label>
                {selected === 'other' && (
                  <input
                    className="input mt-2 uppercase"
                    value={otherReg}
                    onChange={(e) => setOtherReg(e.target.value.toUpperCase())}
                    placeholder="MH 12 AB 1234"
                    aria-label="Registration number"
                  />
                )}
              </div>
            </div>
          </fieldset>

          {error && <Notice>{error}</Notice>}

          <div className="flex items-center justify-between gap-4">
            <span className="t-heading" id="travelers-label">Travellers</span>
            <div className="flex items-center gap-1" role="group" aria-labelledby="travelers-label">
              <button
                type="button"
                className="btn btn-outline size-13 p-0! text-2xl"
                onClick={() => setTravelers((t) => Math.max(1, t - 1))}
                disabled={travelers <= 1}
                aria-label="Fewer travellers"
              >
                &minus;
              </button>
              <output className="tnum w-10 text-center font-display text-xl font-semibold" aria-live="polite">{travelers}</output>
              <button
                type="button"
                className="btn btn-outline size-13 p-0! text-2xl"
                onClick={() => setTravelers((t) => Math.min(20, t + 1))}
                aria-label="More travellers"
              >
                +
              </button>
            </div>
          </div>
        </div>
      )}

      <button type="button" className="start-line setup-start" onClick={confirm}>
        Start navigation
        <NavigateIcon className="size-7 shrink-0" aria-hidden="true" />
      </button>
    </Sheet>
  );
}
