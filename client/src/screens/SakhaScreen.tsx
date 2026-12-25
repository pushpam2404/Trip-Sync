import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTrips } from '../contexts/TripContext';
import { useStartTrip } from '../hooks/useStartTrip';
import { getSakhaStatus } from '../services/aiService';
import { Land } from '../components/road/Land';
import { TurnOff } from '../components/road/TurnOff';
import { Chat } from './sakha/Chat';
import { QuickRoute } from './sakha/QuickRoute';
import { FIRST_QUESTIONS } from './sakha/questions';
import { useChat } from './sakha/useChat';
import { useOnline } from './sakha/useOnline';

export default function SakhaScreen() {
  // The tab lives in the URL, so back, forward and shared links land on the right one.
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'route' ? 'route' : 'chat';
  const setTab = (next: 'chat' | 'route') => setParams(next === 'route' ? { tab: 'route' } : {});
  const [demo, setDemo] = useState(false);
  const chat = useChat(setDemo);

  useEffect(() => {
    void getSakhaStatus().then((status) => setDemo(!!status?.demo));
  }, []);

  return (
    <div className="sakha">
      <div className="road-verge"><Land /></div>
      <div className="tarmac on-dark">
        <header className="gantry">
          <div className="gantry-board">
            <div className="min-w-0">
              <h1>Sakha</h1>
              <p className="sk-about">{demo ? 'Demo mode: built-in replies, no AI model' : 'An AI travel assistant'}</p>
            </div>
            <div className="sk-tabs" role="tablist" aria-label="Sakha modes">
              <button type="button" role="tab" id="tab-chat" aria-selected={tab === 'chat'} aria-controls="panel-chat" onClick={() => setTab('chat')}>
                Ask Sakha
              </button>
              <button type="button" role="tab" id="tab-route" aria-selected={tab === 'route'} aria-controls="panel-route" onClick={() => setTab('route')}>
                Get directions
              </button>
            </div>
          </div>
        </header>

        {/* Both stay mounted so switching tabs keeps the conversation and the form. */}
        <div className={tab === 'chat' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
          <Chat chat={chat} />
        </div>
        <div className={tab === 'route' ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
          <QuickRoute />
        </div>
      </div>
      {tab === 'chat' ? <FirstTurns send={chat.send} busy={chat.sending} /> : <SavedTurns />}
    </div>
  );
}

/** Wide screens: first questions as turnings off the road, always within reach. */
function FirstTurns({ send, busy }: { send: (text: string) => Promise<void>; busy: boolean }) {
  const online = useOnline();
  return (
    <aside className="sk-land side-road" aria-label="Questions to ask">
      <h2 className="t-heading mb-4">Try asking</h2>
      <ul className="turnoffs">
        {FIRST_QUESTIONS.map(({ ask, short, detail }) => (
          <li key={ask}>
            <TurnOff to={short} detail={detail} aria-label={ask} disabled={!online || busy} onClick={() => { void send(ask); }} />
          </li>
        ))}
      </ul>
      <Land />
    </aside>
  );
}

/** Wide screens: routes you have kept, beside the form that asks for a new one. */
function SavedTurns() {
  const { savedRoutes } = useTrips();
  const startTrip = useStartTrip();
  return (
    <aside className="sk-land side-road" aria-label="Saved routes">
      {savedRoutes.length > 0 && (
        <>
          <h2 className="t-heading mb-4">Or drive a saved route</h2>
          <ul className="turnoffs">
            {savedRoutes.slice(0, 5).map((route) => (
              <li key={route.id}>
                <TurnOff to={route.destination} detail={`from ${route.origin}`} onClick={() => startTrip(route.origin, route.destination)} />
              </li>
            ))}
          </ul>
        </>
      )}
      <Land />
    </aside>
  );
}
