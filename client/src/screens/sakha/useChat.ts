import { useEffect, useState } from 'react';
import { sendMessageToSakha } from '../../services/aiService';
import { readChatCache, writeChatCache } from '../../lib/storage';
import type { ChatMessage } from '../../types';

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Namaste, I’m Sakha. Tell me where you’re starting and where you’re going, and I’ll set up the route. You can also ask about petrol, food or the weather.',
};

// The conversation survives moving to another screen and back, but not closing the tab.
const readSavedChat = (): Array<ChatMessage> => {
  const saved = readChatCache();
  return saved.length > 0 ? saved : [WELCOME];
};

let messageCounter = 0;
const nextId = () => `m${Date.now()}-${messageCounter++}`;

export function useChat(onDemo: (demo: boolean) => void) {
  const [messages, setMessages] = useState<Array<ChatMessage>>(readSavedChat);
  useEffect(() => {
    writeChatCache(messages);
  }, [messages]);
  const [sending, setSending] = useState(false);

  /** Sends `text` after `base`, the conversation it replies to. */
  const send = async (text: string, base: Array<ChatMessage> = messages) => {
    const message = text.trim();
    if (!message || sending) { return; }

    // Replies that failed are display-only, so they never go back to the model as history.
    // The server turns away more than 40 turns or 4000 characters in one, which would block a long chat for good.
    const history = base
      .flatMap(({ id, isError, role, text }) => (id === 'welcome' || isError ? [] : [{ role, text: text.slice(0, 4000) }]))
      .slice(-20);
    setMessages([...base, { id: nextId(), role: 'user', text: message }]);
    setSending(true);

    try {
      const reply = await sendMessageToSakha(message, history);
      if (reply.demo !== undefined) { onDemo(reply.demo); }
      setMessages((prev) => [...prev, { id: nextId(), role: 'model', text: reply.text, navigationIntent: reply.navigationIntent }]);
    } catch (error) {
      setMessages((prev) => [...prev, { id: nextId(), role: 'model', text: error instanceof Error ? error.message : String(error), isError: true }]);
    } finally {
      setSending(false);
    }
  };

  /** Asks the failed question again, replacing it and its error instead of adding a second copy. */
  const retry = (errorId: string) => {
    const at = messages.findIndex((msg) => msg.id === errorId);
    const question = messages[at - 1];
    if (question?.role !== 'user') { return; }
    void send(question.text, messages.filter((msg) => msg.id !== errorId && msg.id !== question.id));
  };

  return { messages, sending, send, retry };
}
