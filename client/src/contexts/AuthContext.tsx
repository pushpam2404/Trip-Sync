/**
 * AuthContext: session, sign-up flow and the signed-in user's profile.
 */
import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { UserProfile, ProfileSetupData, Vehicle, VehicleRegistrationData } from '../types';
import { normalizePhone } from '../utils/phone';
import api, { UNAUTHORIZED_EVENT, errorMessage } from '../services/api';
import { clearSessionStorage, readUser, writeUser } from '../lib/storage';

type Result = { success: boolean; message?: string };

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  handleLogin: (phone: string, password: string) => Promise<Result>;
  /** Step 1 of sign-up: keeps the credentials in memory and moves on to profile setup. */
  handleSignup: (phone: string, password: string) => Result;
  handleLogout: () => void;
  /** Saves name and vehicles to the server and updates the local copy. */
  saveProfile: (draft: Pick<UserProfile, 'name' | 'twoWheelers' | 'fourWheelers'>) => Promise<Result>;
  /** True between sign-up step 1 and account creation. */
  hasPendingSignup: boolean;
  profileSetupData: ProfileSetupData | null;
  startProfileSetup: (data: ProfileSetupData) => void;
  completeProfileSetup: (data: VehicleRegistrationData) => Promise<Result>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface ServerVehicleDto {
  id?: string;
  _id?: string;
  regNumber: string;
}

interface AuthResponseDto {
  name: string;
  phone: string;
  twoWheelers?: Array<ServerVehicleDto>;
  fourWheelers?: Array<ServerVehicleDto>;
  token?: string;
}

const toVehicle = (v: ServerVehicleDto): Vehicle => ({ id: String(v.id ?? v._id), regNumber: v.regNumber });

const toProfile = (data: AuthResponseDto): UserProfile => ({
  name: data.name,
  phone: data.phone,
  twoWheelers: (data.twoWheelers ?? []).map(toVehicle),
  fourWheelers: (data.fourWheelers ?? []).map(toVehicle),
  token: data.token,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const [user, setUser] = useState<UserProfile | null>(readUser);
  const [isLoading, setIsLoading] = useState(false);
  const [profileSetupData, setProfileSetupData] = useState<ProfileSetupData | null>(null);

  // The password only lives in memory between the two sign-up steps.
  const pendingCredentials = useRef<{ phone: string; password: string } | null>(null);
  const [hasPendingSignup, setHasPendingSignup] = useState(false);

  useEffect(() => {
    writeUser(user);
  }, [user]);

  const clearSession = useCallback(() => {
    clearSessionStorage();
    pendingCredentials.current = null;
    setHasPendingSignup(false);
    setProfileSetupData(null);
    setUser(null);
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    void navigate('/login');
  }, [clearSession, navigate]);

  // The API client fires this when the server rejects our token.
  useEffect(() => {
    const onUnauthorized = () => {
      clearSession();
      void navigate('/login', { replace: true });
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearSession, navigate]);

  const handleLogin = useCallback(
    async (phone: string, password: string): Promise<Result> => {
      setIsLoading(true);
      try {
        const { data } = await api.post<AuthResponseDto>('/auth/login', { phone: normalizePhone(phone), password });
        setUser(toProfile(data));
        void navigate('/');
        return { success: true };
      } catch (error) {
        return { success: false, message: errorMessage(error, 'Login failed. Please try again.') };
      } finally {
        setIsLoading(false);
      }
    },
    [navigate],
  );

  const handleSignup = useCallback(
    (phone: string, password: string): Result => {
      pendingCredentials.current = { phone, password };
      setHasPendingSignup(true);
      void navigate('/profile/setup-1');
      return { success: true };
    },
    [navigate],
  );

  const startProfileSetup = useCallback(
    (data: ProfileSetupData) => {
      setProfileSetupData(data);
      void navigate('/profile/setup-2');
    },
    [navigate],
  );

  const completeProfileSetup = useCallback(
    async (vehicles: VehicleRegistrationData): Promise<Result> => {
      const credentials = pendingCredentials.current;
      if (!credentials || !profileSetupData) {
        void navigate('/signup', { replace: true });
        return { success: false, message: 'Your sign-up session expired. Start again from the beginning.' };
      }

      const stamp = Date.now();
      const twoWheelers = vehicles.twoWheelers.map((reg, i) => ({ id: `tw-${stamp}-${i}`, regNumber: reg.trim().toUpperCase() }));
      const fourWheelers = vehicles.fourWheelers.map((reg, i) => ({ id: `fw-${stamp}-${i}`, regNumber: reg.trim().toUpperCase() }));

      setIsLoading(true);
      try {
        const { data } = await api.post<AuthResponseDto>('/auth/signup', {
          name: profileSetupData.name.trim(),
          phone: normalizePhone(credentials.phone),
          password: credentials.password,
          twoWheelers,
          fourWheelers,
        });
        pendingCredentials.current = null;
        setHasPendingSignup(false);
        setProfileSetupData(null);
        setUser(toProfile(data));
        void navigate('/');
        return { success: true };
      } catch (error) {
        return { success: false, message: errorMessage(error, 'Could not create your account. Please try again.') };
      } finally {
        setIsLoading(false);
      }
    },
    [profileSetupData, navigate],
  );

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const saveProfile = useCallback(
    async (draft: Pick<UserProfile, 'name' | 'twoWheelers' | 'fourWheelers'>): Promise<Result> => {
      const previous = userRef.current;
      // Show the change straight away; put the old profile back if the server says no.
      setUser((prev) => (prev ? { ...prev, ...draft, name: draft.name.trim() } : prev));
      try {
        const { data } = await api.patch<AuthResponseDto>('/auth/profile', {
          name: draft.name.trim(),
          twoWheelers: draft.twoWheelers.map(({ id, regNumber }) => ({ id, regNumber: regNumber.trim() })),
          fourWheelers: draft.fourWheelers.map(({ id, regNumber }) => ({ id, regNumber: regNumber.trim() })),
        });
        setUser((prev) => (prev ? { ...toProfile(data), token: prev.token } : prev));
        return { success: true };
      } catch (error) {
        setUser(previous);
        return { success: false, message: errorMessage(error, 'Could not save your changes. Nothing was changed.') };
      }
    },
    [],
  );

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    handleLogin,
    handleSignup,
    handleLogout,
    saveProfile,
    hasPendingSignup,
    profileSetupData,
    startProfileSetup,
    completeProfileSetup,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) { throw new Error('useAuth must be used within an AuthProvider'); }
  return context;
}
