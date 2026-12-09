import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { AuthRequest } from '../types';

/** Lets async handlers throw; Express 4 does not catch rejected promises on its own. */
export const asyncHandler =
    <TBody = unknown>(
        fn: (req: AuthRequest<TBody>, res: Response, next: NextFunction) => Promise<Response | void>,
    ): RequestHandler =>
    (req, res, next) => {
        fn(req, res, next).catch(next);
    };

export class HttpError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

export const notFound = (_req: Request, res: Response) => {
    res.status(404).json({ success: false, message: 'Route not found' });
};

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
        return res.status(err.status).json({ success: false, message: err.message });
    }
    if (typeof err === 'object' && err !== null) {
        const type = 'type' in err ? err.type : undefined;
        if (type === 'entity.too.large') {
            return res.status(413).json({ success: false, message: 'Request body too large' });
        }
        if (type === 'entity.parse.failed') {
            return res.status(400).json({ success: false, message: 'Malformed JSON body' });
        }
        if ('code' in err && err.code === 11_000) {
            return res.status(409).json({ success: false, message: 'That value is already in use' });
        }
    }
    console.error('Unhandled error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
};
