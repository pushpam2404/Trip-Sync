import { Land } from '../components/road/Land';
import { Vehicle as VehicleArt } from '../components/road/Vehicle';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useUI } from '../contexts/UIContext';
import type { UserProfile, Vehicle } from '../types';
import { FieldError } from '../components/ui/FieldError';
import { PageHeader } from '../components/ui/PageHeader';
import { ArrowLeftIcon, CarIcon, BikeIcon, TrashIcon, PlusIcon, SunIcon, MoonIcon, LogoutIcon } from '../components/ui/icons';

type Kind = 'twoWheelers' | 'fourWheelers';
type Draft = Pick<UserProfile, 'name' | 'twoWheelers' | 'fourWheelers'>;

const KINDS: Array<{ key: Kind; label: string; icon: typeof CarIcon }> = [
  { key: 'fourWheelers', label: 'Cars', icon: CarIcon },
  { key: 'twoWheelers', label: 'Bikes and scooters', icon: BikeIcon },
];

export default function AccountScreen() {
  const { user, saveProfile, handleLogout } = useAuth();
  const { theme, setTheme } = useUI();

  const [draft, setDraft] = useState<Draft>(() => ({
    name: user?.name ?? '',
    twoWheelers: user?.twoWheelers.map((v) => ({ ...v })) ?? [],
    fourWheelers: user?.fourWheelers.map((v) => ({ ...v })) ?? [],
  }));
  const [newKind, setNewKind] = useState<Kind>('fourWheelers');
  const [newReg, setNewReg] = useState('');
  const [saving, setSaving] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  if (!user) { return null; }

  const dirty = JSON.stringify(draft) !== JSON.stringify({ name: user.name, twoWheelers: user.twoWheelers, fourWheelers: user.fourWheelers });

  const edit = (next: Partial<Draft>) => {
    setStatus(null);
    setDraft((d) => ({ ...d, ...next }));
  };

  const discard = () => {
    setStatus(null);
    setAttempted(false);
    setDraft({
      name: user.name,
      twoWheelers: user.twoWheelers.map((v) => ({ ...v })),
      fourWheelers: user.fourWheelers.map((v) => ({ ...v })),
    });
  };

  const addVehicle = (event: FormEvent) => {
    event.preventDefault();
    const regNumber = newReg.trim().toUpperCase();
    if (!regNumber) { return; }
    const vehicle: Vehicle = { id: `${newKind === 'twoWheelers' ? 'tw' : 'fw'}-${Date.now()}`, regNumber };
    edit({ [newKind]: [...draft[newKind], vehicle] });
    setNewReg('');
  };

  const nameError =
    draft.name.trim().length < 2 || !/^[a-zA-Z\s]+$/.test(draft.name.trim())
      ? 'Use at least 2 letters. Numbers and symbols are not allowed.'
      : null;
  const hasEmptyReg = [...draft.twoWheelers, ...draft.fourWheelers].some((v) => !v.regNumber.trim());

  const save = async () => {
    setAttempted(true);
    if (nameError || hasEmptyReg) {
      setStatus({ ok: false, text: 'Fix the highlighted fields and save again.' });
      return;
    }
    setSaving(true);
    const result = await saveProfile({ ...draft, name: draft.name.trim() });
    setSaving(false);
    setStatus(result.success ? { ok: true, text: 'Saved.' } : { ok: false, text: result.message ?? 'Could not save your changes.' });
  };

  return (
    <div className="side-road flex min-h-dvh flex-col bg-bg">
      <div className="w-full flex-1 px-4 pb-12 pt-4 pt-safe sm:px-8 lg:px-12">
        <Link
          to="/"
          className="mb-2 inline-flex min-h-11 items-center gap-2 font-semibold text-ink-soft hover:text-ink"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Back to home
        </Link>

        <PageHeader title="Account" />

        <div className="account-grid space-y-9 pt-1 lg:space-y-0">
          <section aria-labelledby="acc-vehicles" className="space-y-6">
            <h2 id="acc-vehicles" className="t-title">Vehicles</h2>

            <div className="garage space-y-6">
              {KINDS.map(({ key, label, icon: Icon }) => (
                <div key={key}>
                  <h3 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold text-ink">
                    <Icon className="size-5 text-ink-soft" aria-hidden="true" />
                    <span>{label}</span>
                    <span className="tnum text-sm font-semibold text-ink-muted">({draft[key].length})</span>
                  </h3>
                  {draft[key].length === 0 ? (
                    <div className="bays"><p className="bay bay-empty">None added.</p></div>
                  ) : (
                    <ul className="bays">
                      {draft[key].map((v) => {
                        const invalid = attempted && !v.regNumber.trim();
                        return (
                          <li key={v.id} className="bay">
                            <VehicleArt mode={key === 'twoWheelers' ? '2W' : '4W'} />
                            <div className="flex items-center gap-2">
                              <div className="plate-input flex-1" data-invalid={invalid ? 'true' : undefined}>
                                <input
                                  value={v.regNumber}
                                  onChange={(e) => edit({ [key]: draft[key].map((x) => (x.id === v.id ? { ...x, regNumber: e.target.value.toUpperCase() } : x)) })}
                                  aria-label={`Registration number, ${label.toLowerCase()}`}
                                  aria-invalid={invalid}
                                  aria-describedby={invalid ? `reg-${v.id}-err` : undefined}
                                  maxLength={20}
                                />
                              </div>
                              <button
                                type="button"
                                className="icon-btn icon-btn-danger shrink-0"
                                onClick={() => edit({ [key]: draft[key].filter((x) => x.id !== v.id) })}
                                aria-label={`Remove ${v.regNumber || 'vehicle'}`}
                              >
                                <TrashIcon className="size-5" />
                              </button>
                            </div>
                            <FieldError id={`reg-${v.id}-err`}>{invalid && 'Enter the registration number, or remove this vehicle.'}</FieldError>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={addVehicle} className="space-y-4 border-t border-line-strong/40 pt-6">
              <p className="t-heading">Add a vehicle</p>
              <div className="segmented max-w-xs" role="group" aria-label="Vehicle type">
                <button type="button" aria-pressed={newKind === 'fourWheelers'} onClick={() => setNewKind('fourWheelers')}>Car</button>
                <button type="button" aria-pressed={newKind === 'twoWheelers'} onClick={() => setNewKind('twoWheelers')}>Bike</button>
              </div>
              <div className="flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-stretch">
                <div className="plate-input flex-1">
                  <input
                    value={newReg}
                    onChange={(e) => setNewReg(e.target.value.toUpperCase())}
                    placeholder="MH 12 AB 1234"
                    aria-label="New registration number"
                    maxLength={20}
                  />
                </div>
                <button type="submit" className="btn btn-outline shrink-0 self-start sm:self-auto" disabled={!newReg.trim()}>
                  <PlusIcon className="size-4" aria-hidden="true" />
                  Add
                </button>
              </div>
            </form>
          </section>

          <div className="space-y-9">
            <section aria-labelledby="acc-profile" className="space-y-4 border-t border-line-strong/40 pt-8 lg:border-0 lg:pt-0">
              <h2 id="acc-profile" className="t-title">Profile</h2>
              <div className="max-w-md">
                <label htmlFor="acc-name" className="field-label">Full name</label>
                <input
                  id="acc-name"
                  className="input"
                  value={draft.name}
                  onChange={(e) => edit({ name: e.target.value })}
                  autoComplete="name"
                  maxLength={50}
                  aria-invalid={attempted && !!nameError}
                  aria-describedby={attempted && nameError ? 'acc-name-error' : undefined}
                />
                <FieldError id="acc-name-error">{attempted && nameError}</FieldError>
              </div>
              <div>
                <p className="field-label">Phone</p>
                <p className="tnum font-display text-lg font-semibold text-ink">{user.phone}</p>
                <p className="field-hint">Your phone number is your login, so it cannot be changed here.</p>
              </div>
            </section>

            <section aria-labelledby="acc-theme" className="space-y-3 border-t border-line-strong/40 pt-8">
              <h2 id="acc-theme" className="t-title">Appearance</h2>
              <div className="segmented max-w-xs">
                <button type="button" aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>
                  <span className="inline-flex items-center justify-center gap-2"><SunIcon className="size-4" aria-hidden="true" />Light</span>
                </button>
                <button type="button" aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>
                  <span className="inline-flex items-center justify-center gap-2"><MoonIcon className="size-4" aria-hidden="true" />Dark</span>
                </button>
              </div>
            </section>

            <section aria-labelledby="acc-session" className="border-t border-line-strong/40 pt-8">
              <h2 id="acc-session" className="t-title mb-3">Session</h2>
              <button type="button" className="btn btn-danger" onClick={handleLogout}>
                <LogoutIcon className="size-4" aria-hidden="true" />
                Sign out
              </button>
            </section>
          </div>
        </div>
      </div>

      <Land className="account-land" trees={[[8, 50, 9, 'wide'], [22, 30, 6, 'round'], [37, 70, 8, 'round'], [55, 40, 10, 'wide'], [74, 68, 7, 'round'], [90, 36, 10, 'wide']]} />

      <div className="account-savebar pb-safe">
        <div className="flex w-full flex-wrap items-center gap-3 px-4 pt-3 sm:flex-nowrap sm:gap-4 sm:px-8 lg:px-12">
          <p className={`min-w-0 flex-1 text-sm font-medium ${status && !status.ok ? 'text-danger' : 'text-ink-muted'}`} role="status">
            {status ? status.text : dirty ? 'Unsaved changes.' : 'All changes saved.'}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {dirty && (
              <button type="button" className="btn btn-quiet" onClick={discard} disabled={saving}>
                Undo
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={() => { void save(); }} disabled={!dirty || saving}>
              {saving && <span className="spinner" aria-hidden="true" />}
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
