import type { NextFunction } from 'express';
import User from '../models/User';
import type { AuthRequest, AuthUser } from '../types';
import { HttpError } from './errorHandler';
import { verifyToken } from '../utils/token';

export interface ProtectRequest {
    headers: { authorization?: string };
    user?: AuthUser;
}

interface ProtectResponse {
    status(code: number): { json(body: unknown): void };
}

/** Returns the authenticated user attached by `protect`, or throws 401. */
export const requireUser = (req: AuthRequest): AuthUser => {
    if (!req.user) { throw new HttpError(401, 'Not authorized'); }
    return req.user;
};

/** Requires `Authorization: Bearer <jwt>` and attaches the matching user to the request. */
export const protect = async (req: ProtectRequest, res: ProtectResponse, next: NextFunction): Promise<void> => {
    const header = req.headers.authorization;
    const [scheme, token] = header ? header.split(' ') : [];

    if (scheme !== 'Bearer' || !token) {
        res.status(401).json({ success: false, message: 'Not authorized, no token' });
        return;
    }

    const userId = verifyToken(token);
    if (!userId) {
        res.status(401).json({ success: false, message: 'Not authorized, token failed' });
        return;
    }

    try {
        const user = await User.findById(userId).select('-password');
        if (!user) {
            res.status(401).json({ success: false, message: 'Not authorized, user no longer exists' });
            return;
        }
        req.user = user;
        next();
    } catch (error) {
        next(error);
    }
};
