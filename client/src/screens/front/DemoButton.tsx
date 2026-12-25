import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/** Seeded by server/src/scripts/seed-demo.ts and listed in the README: a made-up traveller with trips to look at. */
const DEMO = { phone: '9000000001', password: 'Demo@1234' };

/** One tap into the app as the demo traveller. If that fails, the sign-in page has the other ways in. */
export function DemoButton({ className, quiet }: { className: string; quiet?: boolean }) {
  const { handleLogin } = useAuth();
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);

  const open = async () => {
    setOpening(true);
    const { success } = await handleLogin(DEMO.phone, DEMO.password);
    window.scrollTo(0, 0);
    if (!success) { void navigate('/login'); }
  };

  return (
    <button type="button" className={className} data-quiet={quiet} disabled={opening} onClick={() => { void open(); }}>
      {opening ? 'Opening the demo…' : 'Try the demo'}
    </button>
  );
}
