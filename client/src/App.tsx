import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AppProvider } from './contexts/AppProvider';
import { useAuth } from './contexts/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { Spinner } from './components/ui/Spinner';

// Each screen is its own chunk, so the login page does not download the map code.
const LoginScreen = lazy(() => import('./screens/auth/LoginScreen'));
const SignUpScreen = lazy(() => import('./screens/auth/SignUpScreen'));
const ProfileSetupScreen = lazy(() => import('./screens/profile/ProfileSetupScreen'));
const FrontPage = lazy(() => import('./screens/front/FrontPage'));
const HomeScreen = lazy(() => import('./screens/HomeScreen'));
const SakhaScreen = lazy(() => import('./screens/SakhaScreen'));
const PlannerScreen = lazy(() => import('./screens/planner/PlannerScreen'));
const SavedScreen = lazy(() => import('./screens/SavedScreen'));
const HistoryScreen = lazy(() => import('./screens/HistoryScreen'));
const AccountScreen = lazy(() => import('./screens/AccountScreen'));
const NavigationScreen = lazy(() => import('./screens/NavigationScreen'));

function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const { pathname } = useLocation();
  if (isAuthenticated) { return <Outlet />; }
  // Signed-out visitors to the root get the public front page; deep links still go to sign-in.
  return pathname === '/' ? <FrontPage /> : <Navigate to="/login" replace />;
}

function GuestOnly() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
}

const PageLoader = () => (
  <div className="grid min-h-dvh place-items-center">
    <Spinner label="Loading" />
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route path="/login" element={<LoginScreen />} />
              <Route path="/signup" element={<SignUpScreen />} />
            </Route>

            {/* Sign-up continues here before the account exists, so these stay public. */}
            <Route path="/profile/setup-1" element={<ProfileSetupScreen />} />
            <Route path="/profile/setup-2" element={<Navigate to="/profile/setup-1" replace />} />

            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                <Route index element={<HomeScreen />} />
                <Route path="sakha" element={<SakhaScreen />} />
                <Route path="planner" element={<PlannerScreen />} />
                <Route path="saved" element={<SavedScreen />} />
                <Route path="history" element={<HistoryScreen />} />
              </Route>
              <Route path="account" element={<AccountScreen />} />
              <Route path="navigation" element={<NavigationScreen />} />
              <Route path="app" element={<Navigate to="/sakha" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppProvider>
    </BrowserRouter>
  );
}
