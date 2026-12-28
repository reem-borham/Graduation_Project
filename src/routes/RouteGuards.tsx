import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

function SessionCheckingScreen() {
  return (
    <div className="min-h-screen bg-[#080B20] text-[#F5F5FA] flex items-center justify-center">
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#171638]/70 px-5 py-3.5 backdrop-blur-xl shadow-xl">
        <Loader2 className="h-5 w-5 animate-spin text-[#65E8D0]" />
        <span className="text-sm font-medium tracking-wide text-[#F5F5FA]/90">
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
