// Vercel entry point. The same Express app that `npm start` runs, wrapped in a
// function handler. The MongoDB connection is opened once per warm instance and
// reused, because a serverless function can be invoked many times per process.
import type { IncomingMessage, ServerResponse } from 'node:http';
import mongoose from 'mongoose';
import { createApp } from '../src/app';

const app = createApp();
let connecting: Promise<void> | null = null;

const connect = (): Promise<void> => {
    if (mongoose.connection.readyState === 1) { return Promise.resolve(); }
    if (!connecting) {
        const uri = process.env.MONGO_URI;
        if (!uri) { return Promise.reject(new Error('MONGO_URI is not set')); }
        connecting = mongoose
            .connect(uri, {
                serverSelectionTimeoutMS: 8000,
                maxPoolSize: 5,
            })
            .then(() => undefined)
            .catch((error: unknown) => {
                connecting = null;
                throw error;
            });
    }
    return connecting;
};

const sendJson = (res: ServerResponse, status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
};

export default async function handler(req: IncomingMessage, res: ServerResponse) {
    const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
    if (missing.length > 0) {
        console.error(`Missing required environment variables: ${missing.join(', ')}`);
        return sendJson(res, 500, { success: false, message: 'Server is not configured' });
    }

    const path = (req.url || '/').split('?')[0];
    if (path === '/') {
        return sendJson(res, 200, { success: true, message: 'TripSync API is running', version: '1.1.0' });
    }
    if (path !== '/health') {
        try {
            await connect();
        } catch (error) {
            console.error('MongoDB connection failed:', error instanceof Error ? error.message : error);
            return sendJson(res, 503, { success: false, message: 'Database unavailable' });
        }
    }

    app(req, res);
}
