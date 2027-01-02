import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useStartTrip } from '../../hooks/useStartTrip';
import { CURRENT_LOCATION, fillCurrentLocation } from '../../services/location';
import { m, AnimatePresence } from '../../components/ui/motion';
import { placeParts } from '../../components/road/placeNames';
import { Notice } from '../../components/ui/Notice';
import { SendIcon, NavigateIcon } from '../../components/ui/icons';
import type { ChatMessage } from '../../types';
import { FIRST_QUESTIONS } from './questions';
import { useOnline } from './useOnline';
import type { useChat } from './useChat';

export function Chat({ chat }: { chat: ReturnType<typeof useChat> }) {
  const { messages, sending, send, retry } = chat;
  const [input, setInput] = useState('');
  const online = useOnline();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [messages, sending]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!online || sending || !input.trim()) { return; }
    void send(input);
    setInput('');
  };

  // Only the newest reply can offer the yellow start line; earlier ones step back.
  const latest = messages.at(-1);

  return (
    <section id="panel-chat" role="tabpanel" aria-labelledby="tab-chat" className="flex min-h-0 flex-1 flex-col">
      <div className="sk-log" role="log" aria-live="polite" aria-label="Conversation with Sakha">
        <ul className="sk-turns">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              // Sakha leans in from the passenger side; your words come up the driver's lane.
              <m.li
                key={msg.id}
                initial={{ opacity: 0, x: msg.role === 'user' ? 0 : -24, y: msg.role === 'user' ? 16 : 0 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 0.8, 0.2, 1] }}
              >
                <Turn message={msg} live={msg === latest} onRetry={online && !sending && msg === latest ? () => retry(msg.id) : undefined} />
              </m.li>
            ))}
          </AnimatePresence>
          {sending && (
            <li className="sk-reply sk-waiting" aria-label="Sakha is typing">
              <span className="sk-dashes" aria-hidden="true" />
              Sakha is replying
            </li>
          )}
        </ul>

        {messages.length === 1 && (
          <div className="sk-first">
            <h2>Try asking</h2>
            <ul>
              {FIRST_QUESTIONS.map(({ ask }) => (
                <li key={ask}>
                  <button type="button" disabled={!online} onClick={() => { void send(ask); }}>{ask}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {!online && (
        <p className="sk-offline" role="status">You’re offline, so Sakha can’t reply. Your message will stay here.</p>
      )}
      <form onSubmit={onSubmit} className="sk-composer">
        <label htmlFor="sakha-input" className="sr-only">Message Sakha</label>
        <input
          id="sakha-input"
          className="input flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message Sakha"
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" className="btn btn-primary sk-send" disabled={!input.trim() || sending || !online} aria-label="Send message">
          <SendIcon className="size-5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

function Turn({ message, live, onRetry }: { message: ChatMessage; live: boolean; onRetry?: () => void }) {
  const startTrip = useStartTrip();
  const intent = message.navigationIntent;
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async (origin: string, destination: string) => {
    setError(null);
    setLocating(true);
    try {
      startTrip(await fillCurrentLocation(origin), destination);
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : String(error_));
    } finally {
      setLocating(false);
    }
  };

  if (message.role === 'user') {
    return (
      <p className="sk-you">
        <span className="sr-only">You: </span>
        {message.text}
      </p>
    );
  }
  if (message.isError) {
    return (
      <div className="sk-reply sk-failed" role="alert">
        <p>{message.text}</p>
        {onRetry && <button type="button" className="btn btn-outline btn-sm mt-2" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  return (
    <>
      <div className="sk-reply">
        <p className="sk-name">Sakha</p>
        {message.text.split(/\n{2,}/).map((para, i) => (
          <p key={i} className="whitespace-pre-wrap">{para}</p>
        ))}
      </div>
      {error && <Notice>{error}</Notice>}
      {intent && (
        <button type="button" className={`start-line sk-go ${live ? '' : 'sk-past'}`} disabled={locating} onClick={() => { void go(intent.origin, intent.destination); }}>
          <span className="min-w-0">
            <span className="block break-words">{intent.origin === CURRENT_LOCATION ? 'Your location' : placeParts(intent.origin).name} to {placeParts(intent.destination).name}</span>
            <span className="block font-sans text-base font-semibold">{locating ? 'Finding your location' : 'Start navigation'}</span>
          </span>
          <NavigateIcon className="size-7 shrink-0" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
