/**
 * Rule-based stand-in for Sakha, used when the server has no GEMINI_API_KEY.
 * It is deterministic and only knows a handful of request shapes, so replies
 * are labelled as demo output in the UI. The return shape matches the real path.
 */
export interface SakhaReply {
    text: string;
    navigationIntent: { origin: string; destination: string } | null;
}

const titleCase = (value: string) =>
    value
        .trim()
        .replace(/[.,!?]+$/g, '')
        .replace(/\s+/g, ' ')
        .split(' ')
        .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
        .join(' ');

// "from Pune to Goa", "take me from Pune to Goa", "Pune to Goa", "route Pune -> Goa"
const ROUTE_PATTERNS: Array<RegExp> = [
    /\bfrom\s+(.+?)\s+(?:to|towards?|->)\s+(.+)$/i,
    /^(?:plan|navigate|drive|route|trip|go|take me)?\s*(?:a\s+)?(?:trip\s+|route\s+|drive\s+)?(.+?)\s+(?:to|->)\s+(.+)$/i,
];

const VERBS = /^(take me|take|me|navigate|drive|go|route|trip|plan|directions?)$/i;
const TRAILING_NOISE = /\s+(?:this|next|on|by|for|with|please|tomorrow|today|tonight|weekend|via|using)\b.*$/i;

export const extractRoute = (message: string): { origin: string; destination: string } | null => {
    for (const pattern of ROUTE_PATTERNS) {
        const match = message.trim().match(pattern);
        if (!match) { continue; }
        const origin = titleCase(match[1].replace(/^(?:me|a|the)\s+/i, ''));
        const destination = titleCase(match[2].replace(TRAILING_NOISE, ''));
        if (VERBS.test(origin)) { continue; }
        if (origin && destination && origin.length <= 60 && destination.length <= 60) {
            return { origin, destination };
        }
    }
    return null;
};

const TOPICS: Array<{ test: RegExp; text: string }> = [
    {
        test: /\b(petrol|fuel|diesel|gas station|pump)s?\b/i,
        text: 'I can’t search petrol pumps in demo mode. Once you’re navigating, tap Add stop and choose Petrol to see the nearest ones. On long highways, fill up when you’re at half a tank, because there are fewer pumps on ghat sections.',
    },
    {
        test: /\b(food|restaurant|eat|dhaba|chai|breakfast|lunch|dinner|cafe)s?\b/i,
        text: 'I can’t look up restaurants in demo mode. While you’re navigating, tap Add stop and choose Food to see what’s close. Dhabas with trucks parked outside are usually a good bet, because the food doesn’t sit around for long.',
    },
    {
        test: /\b(atm|cash|bank)s?\b/i,
        text: 'I can’t search ATMs in demo mode. While you’re navigating, tap Add stop and choose ATM for the closest ones. Keep some cash for tolls and small towns, and take it out before you reach the hills.',
    },
    {
        test: /\b(ev|charging|charger|electric)\b/i,
        text: 'I can’t tell which chargers are free in demo mode. While you’re navigating, tap Add stop and choose EV charging to see what’s nearby. Try to charge before you drop under 20 percent, and check the station is open before you take a detour.',
    },
    {
        test: /\b(weather|rain|monsoon|forecast|temperature|fog)\b/i,
        text: 'I don’t have weather data in demo mode. Check the IMD forecast or your phone’s weather app before you leave. In the monsoon, start early because ghat roads take longer. In winter, expect fog on the north Indian plains before 9 am.',
    },
    {
        test: /\b(toll|fastag)\b/i,
        text: 'I can’t work out tolls in demo mode. Keep your FASTag topped up. The map may suggest the old highway, and its tolls can be different from the expressway.',
    },
    {
        test: /\b(hotel|stay|resort|homestay|lodge)s?\b/i,
        text: 'For stays, open Plan and enter a destination. You can pick a hotel near it or type one you’ve already booked. Any places you add after that are saved as routes from your stay.',
    },
];

const GREETING = /^(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening))\b/i;

export const demoReply = (rawMessage: string): SakhaReply => {
    const message = rawMessage.trim();

    const route = extractRoute(message);
    if (route) {
        return {
            text: `Here’s a route from ${route.origin} to ${route.destination}. I’m in demo mode, so I can’t tell you the distance, time or stops. Tap Start navigation and TripSync will work them out from the map.`,
            navigationIntent: route,
        };
    }

    const topic = TOPICS.find((t) => t.test.test(message));
    if (topic) { return { text: topic.text, navigationIntent: null }; }

    if (/\b(take me|navigate|directions?|route)\b/i.test(message)) {
        return {
            text: 'Where are you starting from, and where do you want to go? Type it like "take me from Pune to Mahabaleshwar" and I’ll set up the route.',
            navigationIntent: null,
        };
    }

    if (GREETING.test(message)) {
        return {
            text: 'Namaste. I’m the demo version of Sakha. Try "take me from Mumbai to Lonavala", or ask about petrol, food, ATMs, EV charging, stays or weather.',
            navigationIntent: null,
        };
    }

    return {
        text: 'I’m in demo mode, so I only understand a few things. Try "take me from Pune to Goa", or ask about petrol pumps, food stops, ATMs, EV charging, stays, tolls or weather.',
        navigationIntent: null,
    };
};
