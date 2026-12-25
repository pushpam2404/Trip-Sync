import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { FieldError } from '../../components/ui/FieldError';
import { Notice } from '../../components/ui/Notice';
import { BikeIcon, CarIcon, CloseIcon, PlusIcon } from '../../components/ui/icons';

const MAX_VEHICLES = 10;

interface Row {
  id: number;
  kind: 'car' | 'bike';
  plate: string;
}

export default function ProfileSetupScreen() {
  const { completeProfileSetup, hasPendingSignup, isLoading } = useAuth();
  const [name, setName] = useState('');
  const [rows, setRows] = useState<Array<Row>>([]);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState('');

  // Reloading in the middle of sign-up clears the password from memory, so start over.
  if (!hasPendingSignup) { return <Navigate to="/signup" replace />; }

  const nameMissing = name.trim().length < 2;
  const add = (kind: Row['kind']) => setRows((old) => [...old, { id: (old.at(-1)?.id ?? 0) + 1, kind, plate: '' }]);
  const plates = (kind: Row['kind']) => rows.filter((row) => row.kind === kind && row.plate.trim() !== '').map((row) => row.plate);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (nameMissing || isLoading) { return; }
    setError('');
    const result = await completeProfileSetup({ name, fourWheelers: plates('car'), twoWheelers: plates('bike') });
    if (!result.success) { setError(result.message ?? 'Could not create your account.'); }
  };

  return (
    <AuthLayout
      title="Your name"
      subtitle="Vehicles are optional. You can add them any time in Account."
      back={{ to: '/signup', label: 'Back' }}
      step={{ current: 2, total: 2 }}
      vehicleMode={rows[0]?.kind === 'bike' ? '2W' : '4W'}
    >
      <form onSubmit={(event) => { void submit(event); }} className="space-y-6" noValidate>
        {error && <Notice>{error}</Notice>}
        <div>
          <label htmlFor="name" className="field-label">Full name</label>
          <input
            id="name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value.replaceAll(/[^a-zA-Z\s]/g, ''))}
            autoComplete="name"
            maxLength={50}
            placeholder="Asha Rao"
            onBlur={() => setTouched(true)}
            aria-invalid={touched && nameMissing}
            aria-describedby={touched && nameMissing ? 'name-error' : undefined}
          />
          <FieldError id="name-error">{touched && nameMissing && 'Enter your name, at least 2 letters.'}</FieldError>
        </div>
        <fieldset className="space-y-3">
          <legend className="field-label">Number plates (optional)</legend>
          {rows.map((row) => {
            const Icon = row.kind === 'car' ? CarIcon : BikeIcon;
            const label = row.kind === 'car' ? 'Car' : 'Bike or scooter';
            return (
              <div key={row.id} className="flex items-center gap-3">
                <Icon className="size-6 shrink-0 text-ink-soft" aria-hidden="true" />
                <div className="plate-input">
                  <input
                    autoFocus
                    value={row.plate}
                    onChange={(e) => setRows(rows.map((other) => (other === row ? { ...row, plate: e.target.value.toUpperCase() } : other)))}
                    placeholder="MH 12 AB 1234"
                    aria-label={`${label} number plate`}
                    maxLength={20}
                  />
                </div>
                <button type="button" className="icon-btn" aria-label={`Remove this ${label.toLowerCase()}`} onClick={() => setRows(rows.filter((other) => other !== row))}>
                  <CloseIcon className="size-5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
          {rows.length < MAX_VEHICLES && (
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-outline" onClick={() => add('car')}><PlusIcon className="size-4" aria-hidden="true" />Add a car</button>
              <button type="button" className="btn btn-outline" onClick={() => add('bike')}><PlusIcon className="size-4" aria-hidden="true" />Add a bike</button>
            </div>
          )}
        </fieldset>
        <button type="submit" className="btn btn-primary btn-block" disabled={isLoading}>
          {isLoading && <span className="spinner" aria-hidden="true" />}
          {isLoading ? 'Creating account' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
