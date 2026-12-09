import type { Response } from 'express';
import User from '../models/User';
import type { IVehicle } from '../models/User';
import type { AuthRequest, AuthUser } from '../types';
import { HttpError } from '../middleware/errorHandler';
import { requireUser } from '../middleware/authMiddleware';
import { signToken } from '../utils/token';
import { normalizePhone } from '../utils/phone';

const publicUser = (user: AuthUser) => ({
    _id: user._id.toString(),
    name: user.name,
    phone: user.phone,
    twoWheelers: user.twoWheelers,
    fourWheelers: user.fourWheelers,
});

interface RegisterBody {
    name: string;
    phone?: unknown;
    password: string;
    twoWheelers?: Array<IVehicle>;
    fourWheelers?: Array<IVehicle>;
}

interface ProfileBody {
    name?: string;
    twoWheelers?: Array<IVehicle>;
    fourWheelers?: Array<IVehicle>;
}

// POST /api/auth/signup
export const registerUser = async (req: AuthRequest<RegisterBody>, res: Response) => {
    const { name, password, twoWheelers, fourWheelers } = req.body;
    const phone = normalizePhone(req.body.phone);
    if (!phone) { throw new HttpError(400, 'Please enter a valid 10-digit Indian mobile number'); }

    if (await User.exists({ phone })) {
        throw new HttpError(409, 'An account with this phone number already exists');
    }

    const user = await User.create({
        name,
        phone,
        password,
        twoWheelers: twoWheelers || [],
        fourWheelers: fourWheelers || [],
    });

    res.status(201).json({ ...publicUser(user), token: signToken(user._id.toString()) });
};

// POST /api/auth/login
export const loginUser = async (req: AuthRequest<{ phone?: unknown; password?: unknown }>, res: Response) => {
    const phone = normalizePhone(req.body.phone);
    const user = phone ? await User.findOne({ phone }) : null;
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!user || !password || !(await user.matchPassword(password))) {
        throw new HttpError(401, 'Invalid phone or password');
    }

    res.json({ ...publicUser(user), token: signToken(user._id.toString()) });
};

// PATCH /api/auth/profile (protected)
export const updateProfile = async (req: AuthRequest<ProfileBody>, res: Response) => {
    const user = requireUser(req);
    const { name, twoWheelers, fourWheelers } = req.body;

    if (name !== undefined) { user.name = name; }
    if (twoWheelers !== undefined) { user.twoWheelers = twoWheelers; }
    if (fourWheelers !== undefined) { user.fourWheelers = fourWheelers; }
    await user.save();

    res.json(publicUser(user));
};
