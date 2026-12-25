import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { PhoneField } from '../../components/ui/PhoneField';
import { PasswordField } from '../../components/ui/PasswordField';
import { Notice } from '../../components/ui/Notice';
import { ArrowRightIcon } from '../../components/ui/icons';

// Demo travellers created by server/src/scripts/seed-demo.ts. They are public on
// purpose (listed in the README) so anyone can look around without signing up.
const DEMO_PASSWORD = 'Demo@1234';
const DEMO_ACCOUNTS = [
  { phone: '9000000001', name: 'Aarav Mehta', rides: 'Car and scooter, Pune and Mumbai' },
  { phone: '9000000002', name: 'Diya Rao', rides: 'Motorcycle, Bengaluru and Coorg' },
  { phone: '9000000003', name: 'Kabir Singh', rides: 'Car, Delhi to Rajasthan' },
];

export default function LoginScreen() {
  const { handleLogin, isLoading } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [attempted, setAttempted] = useState(false);

  const tryDemo = async (demoPhone: string) => {
    setError('');
    const result = await handleLogin(demoPhone, DEMO_PASSWORD);
    if (!result.success) { setError(result.message ?? 'The demo account could not sign in. Please try again.'); }
  };

  const canSubmit = phone.length === 10 && password.length > 0 && !isLoading;
  const passwordError = attempted && password.length === 0 ? 'Enter your password.' : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!canSubmit) { return; }
    setError('');
    const result = await handleLogin(phone, password);
    if (!result.success) { setError(result.message ?? 'Login failed. Please try again.'); }
  };

  const demoTurnOffs = (
    <section aria-labelledby="demo-heading" className="on-dark">
      <div className="mb-4 lg:pl-8">
        <h2 id="demo-heading" className="t-title text-ink">Try a demo account</h2>
        <p className="mt-1 text-sm text-ink-soft">One tap signs you in, no password needed. Demo trips and vehicles are made up.</p>
      </div>
      <ul className="auth-turnoffs">
        {DEMO_ACCOUNTS.map((a) => (
          <li key={a.phone}>
            <button
              type="button"
              onClick={() => { void tryDemo(a.phone); }}
              disabled={isLoading}
              className="auth-turnoff"
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display text-lg font-bold leading-tight lg:text-3xl">{a.name}</span>
                  <span className="text-sm font-semibold text-accent">Demo</span>
                </span>
                <span className="block truncate text-sm opacity-85">{a.rides}</span>
              </span>
              <ArrowRightIcon className="auth-turnoff-arrow size-5 lg:size-6" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <AuthLayout
      title="Sign in"
      subtitle="See your trips, saved routes and vehicles."
      side={demoTurnOffs}
      footer={
        <p>
          New to TripSync?{' '}
          <Link to="/signup" className="font-semibold text-ink underline decoration-2 underline-offset-4">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={(event) => { void submit(event); }} className="space-y-4 lg:space-y-5" noValidate>
        {error && <Notice>{error}</Notice>}
        <PhoneField value={phone} onChange={setPhone} showError={attempted} />
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" error={passwordError} />
        <button type="submit" className="btn btn-primary btn-block" disabled={isLoading}>
          {isLoading ? <span className="spinner" aria-hidden="true" /> : null}
          {isLoading ? 'Signing in' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
