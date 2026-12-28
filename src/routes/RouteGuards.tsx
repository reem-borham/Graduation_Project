import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

function SessionCheckingScreen() {
  return (
    <div className="bg-ocean-gradient flex min-h-screen items-center justify-center text-[#D0FEFF]">
      <div className="glass-panel flex items-center gap-3 rounded-2xl px-5 py-3.5">
        <Loader2 className="h-5 w-5 animate-spin text-[#FFE14D]" aria-hidden="true" />
        <span className="text-sm font-medium tracking-wide text-[#D0FEFF]/90">
          Verifying operator session...
        </span>
      </div>
    </div>
  );
}

/**
 * Guards future Energy Operator / Digital Twin routes.
 * Redirects unauthenticated visitors to /login while preserving intended path.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <SessionCheckingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

/**
 * Prevents already-authenticated users from seeing login/register screens,
 * redirecting them cleanly to the protected route entry.
 */
export function PublicOnlyRoute() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <SessionCheckingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to="/workspace" replace />;
  }

  return <Outlet />;
}
