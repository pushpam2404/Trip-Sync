import type { Response } from 'express';
import Trip from '../models/Trip';
import type { TRAVEL_MODES } from '../models/Trip';
import type { AuthRequest } from '../types';
import { HttpError } from '../middleware/errorHandler';
import { requireUser } from '../middleware/authMiddleware';

interface TripStopBody {
    location?: { lat?: number; lng?: number };
    name?: string;
    stopover?: boolean;
}

interface TripBody {
    origin: string;
    destination: string;
    startDate: string | Date;
    startTime: string;
    vehicle?: string;
    stops?: Array<TripStopBody>;
    travelers?: number;
    duration?: string;
    mode?: (typeof TRAVEL_MODES)[number];
}

const pickTripFields = (body: TripBody) => {
    const { origin, destination, startDate, startTime, vehicle, stops, travelers, duration, mode } = body;
    return { origin, destination, startDate, startTime, vehicle, stops, travelers, duration, mode };
};

// POST /api/trips
export const createTrip = async (req: AuthRequest<TripBody>, res: Response) => {
    const trip = await Trip.create({ ...pickTripFields(req.body), userId: requireUser(req)._id });
    res.status(201).json(trip);
};

// GET /api/trips
export const getTrips = async (req: AuthRequest, res: Response) => {
    const trips = await Trip.find({ userId: requireUser(req)._id }).sort({ createdAt: -1 });
    res.json(trips);
};

// PUT /api/trips/:id
export const updateTrip = async (req: AuthRequest<TripBody>, res: Response) => {
    const trip = await Trip.findOneAndUpdate(
        { _id: req.params.id, userId: requireUser(req)._id },
        pickTripFields(req.body),
        { new: true, runValidators: true },
    );
    if (!trip) { throw new HttpError(404, 'Trip not found'); }
    res.json(trip);
};

// DELETE /api/trips/:id
export const deleteTrip = async (req: AuthRequest, res: Response) => {
    const trip = await Trip.findOneAndDelete({ _id: req.params.id, userId: requireUser(req)._id });
    if (!trip) { throw new HttpError(404, 'Trip not found'); }
    res.json({ message: 'Trip removed' });
};

// DELETE /api/trips
export const clearTrips = async (req: AuthRequest, res: Response) => {
    const result = await Trip.deleteMany({ userId: requireUser(req)._id });
    res.json({ message: 'Trips removed', deleted: result.deletedCount });
};
