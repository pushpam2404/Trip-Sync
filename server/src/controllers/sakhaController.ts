import type { Response } from 'express';
import { ApiError, GoogleGenAI } from '@google/genai';
import type { Content } from '@google/genai';
import type { AuthRequest } from '../types';
import { HttpError } from '../middleware/errorHandler';
import { demoReply } from '../utils/sakhaDemo';
import { parseReply } from '../utils/sakhaReply';

const SYSTEM_PROMPT = `You are Sakha, a helpful, friendly road-trip co-pilot in the TripSync app, for travellers in India.
You help plan itineraries, find stays, suggest local food stops, petrol pumps, ATMs, and good routes.
Keep your tone warm and practical, and use what you know about Indian roads and travel conditions.
Write plain text without markdown, in at most 60 words unless the user asks for more detail.

You have no live data: no weather, traffic, road closures, prices or opening hours. Say so when asked, then give general advice, such as what a season is usually like.
Do not name a specific hotel, restaurant, dhaba or petrol pump, because you cannot check that it exists. Suggest towns, stretches of highway and local dishes instead, and tell the user to tap Add stop on the TripSync navigation screen to find places nearby.
Only help with travel. Politely steer anything else back to the trip.

If the user explicitly asks to go somewhere, start a trip, plan a route, or navigate, end your reply with a navigation tag in exactly this format: [NAVIGATE: Origin | Destination]
Origin and Destination are city names or specific places. Example: [NAVIGATE: Mumbai | Pune]
Do not put any other formatting inside the brackets. Use at most one tag per message, and only when the destination is clear.
Origin is where the user said they are starting from, now or earlier in the chat. Never guess it or pick a town near the destination. If they have not said, write exactly Current Location as the Origin, like [NAVIGATE: Current Location | Pune], and tell them the route starts from where they are now.`;

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
// Each model has its own free quota, so the second can answer when the first is busy or used up.
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
// Two attempts have to fit in Vercel's 60 second limit.
const ATTEMPT_TIMEOUT_MS = 20_000;

let client: GoogleGenAI | null = null;
const getClient = (apiKey: string) => {
    client ??= new GoogleGenAI({ apiKey });
    return client;
};

const generate = async (apiKey: string, model: string, contents: Array<Content>) => {
    const response = await getClient(apiKey).models.generateContent({
        model,
        contents,
        config: {
            systemInstruction: SYSTEM_PROMPT,
            maxOutputTokens: 1024,
            abortSignal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS),
        },
    });
    return response.text || '';
};

const isDemo = () => !process.env.GEMINI_API_KEY;

// GET /api/sakha: lets the UI show a "Demo mode" badge before the first message.
export const sakhaStatus = async (_req: AuthRequest, res: Response) => {
    res.json({ demo: isDemo() });
};

interface SakhaBody {
    message: string;
    history?: Array<{ role: 'user' | 'model'; text: string }>;
}

// POST /api/sakha
export const chatWithSakha = async (req: AuthRequest<SakhaBody>, res: Response) => {
    const { message, history = [] } = req.body;

    const contents = [
        ...history.slice(-20).map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        { role: 'user', parts: [{ text: message }] },
    ];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        res.json({ ...demoReply(message), demo: true });
        return;
    }

    let replyText: string;
    try {
        replyText = await generate(apiKey, process.env.GEMINI_MODEL || DEFAULT_MODEL, contents).catch((error: unknown) => {
            console.warn(`Gemini request failed, trying ${FALLBACK_MODEL}:`, error);
            return generate(apiKey, FALLBACK_MODEL, contents);
        });
    } catch (error) {
        console.error('Gemini request failed:', error);
        if (error instanceof ApiError && error.status === 429) {
            throw new HttpError(503, 'Sakha has reached its free limit for now. Try again later.');
        }
        throw new HttpError(502, 'Sakha couldn’t reach the AI service. Try again in a minute.');
    }

    if (!replyText) {
        throw new HttpError(502, 'Sakha didn’t send a reply. Try asking another way.');
    }

    res.json({ ...parseReply(replyText), demo: false });
};
