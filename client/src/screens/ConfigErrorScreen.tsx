import { Logo } from '../components/ui/Logo';
import { PageHeader } from '../components/ui/PageHeader';
import '../styles/account.css';

/** Shown instead of the app when a required build variable is missing. */
export default function ConfigErrorScreen({ missing }: { missing: Array<string> }) {
  return (
    <div className="side-road min-h-dvh bg-bg">
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-4 py-10 sm:px-8 lg:pl-12">
        <Logo />
        <div className="barrier px-0!" role="alert">
          <div className="mt-5">
            <PageHeader title="TripSync is not configured">
              This build is missing {missing.length === 1 ? 'a required setting' : 'required settings'}, so it cannot reach its server.
            </PageHeader>
          </div>
        </div>
        <ul className="rows rounded-[var(--radius-control)] border-2 border-line-strong bg-surface px-4">
          {missing.map((name) => (
            <li key={name} className="py-3">
              <code className="font-semibold text-ink">{name}</code>
              <p className="t-meta mt-1">
                The base URL of the TripSync API, for example <code>https://your-api.onrender.com/api</code>.
              </p>
            </li>
          ))}
        </ul>
        <p className="text-ink-soft">
          Set it in <code>client/.env.local</code> for development, or in the Vercel project settings for production, then rebuild. The variable is read at build time.
        </p>
      </main>
    </div>
  );
}
