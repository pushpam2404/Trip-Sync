import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { PhoneField } from '../../components/ui/PhoneField';
import { PasswordField } from '../../components/ui/PasswordField';
import { CheckIcon, DotIcon } from '../../components/ui/icons';

const RULES = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'A number', test: (p: string) => /[0-9]/.test(p) },
  { label: 'A special character', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function SignUpScreen() {
  const { handleSignup } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const allMet = RULES.every((rule) => rule.test(password));
  const [attempted, setAttempted] = useState(false);
  const canSubmit = phone.length === 10 && allMet;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (canSubmit) { handleSignup(phone, password); }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="You’ll sign in with your phone number. Your name and vehicles come next."
      back={{ to: '/login', label: 'Back to sign in' }}
      step={{ current: 1, total: 2 }}
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ink underline decoration-2 underline-offset-4">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <PhoneField value={phone} onChange={setPhone} showError={attempted} />
        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="Create a password"
          describedBy="password-rules"
          error={attempted && !allMet ? 'Your password is missing something from the list below.' : null}
        />
        <ul id="password-rules" className="grid gap-1.5 sm:grid-cols-2" aria-label="Password requirements">
          {RULES.map((rule) => {
            const met = rule.test(password);
            return (
              <li key={rule.label} className={`flex items-center gap-2 text-sm font-medium ${met ? 'text-route-ink' : 'text-ink-muted'}`}>
                {met ? <CheckIcon className="size-4 shrink-0" aria-hidden="true" /> : <DotIcon className="mx-0.5 size-3 shrink-0" aria-hidden="true" />}
                {rule.label}
                <span className="sr-only">{met ? ', done' : ', still needed'}</span>
              </li>
            );
          })}
        </ul>
        <button type="submit" className="btn btn-primary btn-block">
          Next: your name and vehicles
        </button>
      </form>
    </AuthLayout>
  );
}
