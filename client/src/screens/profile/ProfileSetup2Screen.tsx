import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { FieldError } from '../../components/ui/FieldError';
import { Notice } from '../../components/ui/Notice';

function PlateInputs({
  title,
  values,
  onChange,
  showErrors,
}: {
  title: string;
  values: Array<string>;
  onChange: (next: Array<string>) => void;
  showErrors: boolean;
}) {
  if (values.length === 0) { return null; }
  return (
    <fieldset className="space-y-3">
      <legend className="field-label">{title}</legend>
      {values.map((value, i) => {
        const invalid = showErrors && value.trim() === '';
        return (
          <div key={i}>
            <input
              className="input uppercase"
              value={value}
              onChange={(e) => onChange(values.map((v, j) => (j === i ? e.target.value.toUpperCase() : v)))}
              placeholder="MH 12 AB 1234"
              aria-label={`${title}, vehicle ${i + 1} registration number`}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${title}-${i}-err` : undefined}
              maxLength={20}
            />
            <FieldError id={`${title}-${i}-err`}>{invalid && 'Enter the registration number, or skip this step.'}</FieldError>
          </div>
        );
      })}
    </fieldset>
  );
}

export default function ProfileSetup2Screen() {
  const { profileSetupData, hasPendingSignup, completeProfileSetup, isLoading } = useAuth();
  const [twoWheelers, setTwoWheelers] = useState<Array<string>>(() => Array.from({ length: profileSetupData?.numTwoWheelers ?? 0 }, () => ''));
  const [fourWheelers, setFourWheelers] = useState<Array<string>>(() => Array.from({ length: profileSetupData?.numFourWheelers ?? 0 }, () => ''));
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);

  if (!profileSetupData || !hasPendingSignup) { return <Navigate to="/signup" replace />; }

  const hasVehicles = twoWheelers.length + fourWheelers.length > 0;
  const allFilled = [...twoWheelers, ...fourWheelers].every((reg) => reg.trim() !== '');

  const finish = async (vehicles: { twoWheelers: Array<string>; fourWheelers: Array<string> }) => {
    setError('');
    const result = await completeProfileSetup(vehicles);
    if (!result.success) { setError(result.message ?? 'Could not create your account.'); }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (allFilled && !isLoading) { void finish({ twoWheelers, fourWheelers }); }
  };

  return (
    <AuthLayout
      title={hasVehicles ? 'Add your registration numbers' : 'You are all set'}
      subtitle={
        hasVehicles
          ? 'They appear in trip history and are offered when you start a trip.'
          : 'You did not add any vehicles. You can add them later from your account.'
      }
      back={{ to: '/profile/setup-1', label: 'Back' }}
      art={false}
      step={{ current: 3, total: 3 }}
    >
      <form onSubmit={submit} className="space-y-6" noValidate>
        {error && <Notice>{error}</Notice>}
        <PlateInputs title="Bikes and scooters" values={twoWheelers} onChange={setTwoWheelers} showErrors={attempted} />
        <PlateInputs title="Cars" values={fourWheelers} onChange={setFourWheelers} showErrors={attempted} />
        <div className="space-y-3">
          <button type="submit" className="btn btn-primary btn-block" disabled={isLoading}>
            {isLoading && <span className="spinner" aria-hidden="true" />}
            {isLoading ? 'Creating account' : 'Create account'}
          </button>
          {hasVehicles && (
            <button
              type="button"
              className="btn btn-quiet btn-block"
              disabled={isLoading}
              onClick={() => { void finish({ twoWheelers: [], fourWheelers: [] }); }}
            >
              Skip for now
            </button>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}
