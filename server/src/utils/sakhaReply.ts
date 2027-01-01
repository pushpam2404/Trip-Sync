import type { SakhaReply } from './sakhaDemo';

const NAV_TAG = /\[NAVIGATE:\s*([^|\]]+)\|\s*([^\]]+)\]/i;

/** Splits the model's raw text into what the chat shows and the route card it asked for. */
export const parseReply = (raw: string): SakhaReply => {
    const match = raw.match(NAV_TAG);
    const navigationIntent = match ? { origin: match[1].trim(), destination: match[2].trim() } : null;
    // The chat shows plain text, and the model sometimes adds bold despite the prompt.
    const text = raw.replace(NAV_TAG, '').replace(/\*\*/g, '').trim();
    return {
        text: text || (navigationIntent ? `Here’s your route from ${navigationIntent.origin} to ${navigationIntent.destination}.` : ''),
        navigationIntent,
    };
};
