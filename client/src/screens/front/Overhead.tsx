import { Link } from 'react-router-dom';
import { LogoMark } from '../../components/ui/Logo';
import { TurnLeftIcon, TurnRightIcon } from '../../components/ui/icons';
import { devanagari } from '../../components/road/placeNames';
import { TOWNS } from './towns';
import { DemoButton } from './DemoButton';
import { useReading } from './reading';

function Place({ name, km }: { name: string; km: number }) {
  return (
    <span className="sign-place">
      <span className="sign-names">
        <span className="font-deva" lang="mr">{devanagari(name)}</span>
        <span>{name}</span>
      </span>
      <span className="tnum sign-km">{km} <small>km</small></span>
    </span>
  );
}

/** The one overhead sign. It hangs over the whole drive and says what is ahead. */
export function Overhead() {
  const { km, bend } = useReading((reading) => reading);
  const next = TOWNS.find((town) => town.km < km && town.km > 0);
  const Turn = bend?.turn === 'left' ? TurnLeftIcon : TurnRightIcon;
  return (
    <header className="overhead on-dark">
      <Link to="/" className="overhead-logo" aria-label="TripSync">
        <LogoMark className="size-9" />
        <span className="hidden font-display text-xl font-extrabold sm:inline">TripSync</span>
      </Link>
      <div className="overhead-board" data-start={km > 166} aria-hidden="true">
        {km === 0 ? (
          <span className="sign-names sign-arrived"><span className="font-deva" lang="mr">नाशिक</span><span>Nashik</span></span>
        ) : bend ? (
          <span className="sign-turn"><Turn className="size-8" strokeWidth={3} /><span className="tnum">{bend.metres} m</span></span>
        ) : (
          <>
            {next && <Place name={next.name} km={km - next.km} />}
            <Place name="Nashik" km={km} />
          </>
        )}
      </div>
      <nav className="overhead-links" aria-label="Account">
        <Link to="/login" className="overhead-signin">Sign in</Link>
        {km <= 163 && <DemoButton className="btn btn-primary overhead-demo" quiet={km === 0} />}
      </nav>
    </header>
  );
}
