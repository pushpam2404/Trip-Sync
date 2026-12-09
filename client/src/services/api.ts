import axios from 'axios';

import { config } from '../config';
import { readToken } from '../lib/storage';

export const UNAUTHORIZED_EVENT = 'tripsync:unauthorized';

const api = axios.create({
  baseURL: config.apiUrl,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = readToken();
  if (token) { config.headers.Authorization = `Bearer ${token}`; }
  return config;
});

// An expired or revoked token comes back as 401 on a request that carried it.
// A wrong password on /auth/login is also a 401, but that request had no token.
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401 && error.config?.headers?.Authorization) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Pulls the server's message out of an axios error, with a fallback. */
export const errorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const serverMessage = error.response?.data?.message;
    if (typeof serverMessage === 'string' && serverMessage) { return serverMessage; }
    if (!error.response) { return 'Cannot reach the server. Check your connection and try again.'; }
  }
  return fallback;
};

export default api;
