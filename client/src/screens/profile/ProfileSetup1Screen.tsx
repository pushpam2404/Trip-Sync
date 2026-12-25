import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { FieldError } from '../../components/ui/FieldError';
import { CarIcon, BikeIcon } from '../../components/ui/icons';

function Counter({
  label,
  icon: Icon,
  value,
  onChange,
}: {
  label: string;
  icon: typeof CarIcon;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-4 py-3">
      <span className="flex items-center gap-3 font-semibold">
        <Icon className="size-5 text-ink-soft" aria-hidden="true" />
        {label}
      </span>
      <div className="flex items-center gap-1" role="group" aria-label={label}>
        <button
          type="button"
          className="btn btn-outline size-11 p-0! text-xl"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value === 0}
          aria-label={`Fewer ${label.toLowerCase()}`}
        >
          &minus;
        </button>
        <output className="tnum w-10 text-center font-display text-xl font-bold" aria-live="polite">{value}</output>
        <button
          type="button"
          className="btn btn-outline size-11 p-0! text-xl"
          onClick={() => onChange(Math.min(10, value + 1))}
          aria-label={`More ${label.toLowerCase()}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function ProfileSetup1Screen() {
  const { startProfileSetup, hasPendingSignup } = useAuth();
  const [name, setName] = useState('');
  const [twoWheelers, setTwoWheelers] = useState(0);
  const [fourWheelers, setFourWheelers] = useState(0);
  const [touched, setTouched] = useState(false);

  // Reloading in the middle of sign-up clears the password from memory, so start over.
  if (!hasPendingSignup) { return <Navigate to="/signup" replace />; }

  const trimmed = name.trim();
  const canContinue = trimmed.length >= 2;
  const totalVehicles = twoWheelers + fourWheelers;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (canContinue) { startProfileSetup({ name: trimmed, numTwoWheelers: twoWheelers, numFourWheelers: fourWheelers }); }
  };

  return (
    <AuthLayout
      title="Your name"
      subtitle="Add vehicles now if you want, or leave them at 0 and add them later in Account."
      back={{ to: '/signup', label: 'Back' }}
      step={{ current: 2, total: 3 }}
      vehicleMode={fourWheelers === 0 && twoWheelers > 0 ? '2W' : '4W'}
    >
      <form onSubmit={submit} className="space-y-6" noValidate>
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
            aria-invalid={touched && !canContinue}
            aria-describedby={touched && !canContinue ? 'name-error' : undefined}
          />
          <FieldError id="name-error">{touched && !canContinue && 'Enter your name, at least 2 letters.'}</FieldError>
        </div>
        <fieldset>
          <legend className="field-label">Vehicles (optional)</legend>
          <div className="rows border-y border-line-strong/40">
            <Counter label="Cars" icon={CarIcon} value={fourWheelers} onChange={setFourWheelers} />
            <Counter label="Bikes and scooters" icon={BikeIcon} value={twoWheelers} onChange={setTwoWheelers} />
          </div>
          <p className="field-hint">
            {totalVehicles > 0
              ? `Next, add the registration ${totalVehicles === 1 ? 'number' : 'numbers'} or skip them.`
              : 'Leave at 0 to finish without adding vehicles.'}
          </p>
        </fieldset>
        <button type="submit" className="btn btn-primary btn-block">
          {totalVehicles > 0 ? 'Next: number plates' : 'Next: finish'}
        </button>
      </form>
    </AuthLayout>
  );
}
