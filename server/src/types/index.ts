import type { Request } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { HydratedDocument } from 'mongoose';
import type { IUser, UserMethods } from '../models/User';

export type AuthUser = HydratedDocument<IUser, UserMethods>;

/** Express request after the `protect` middleware has attached the user. */
export interface AuthRequest<TBody = unknown> extends Request<ParamsDictionary, unknown, TBody> {
    user?: AuthUser;
}
