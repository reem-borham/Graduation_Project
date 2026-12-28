import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute, PublicOnlyRoute } from './routes/RouteGuards';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { TwinShowcase } from './pages/TwinShowcase';
import { WorkspaceGate } from './pages/WorkspaceGate';

const EnergyOperator = lazy(() => import('./pages/energy_operator'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/" element={<TwinShowcase />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route
          path="/energy-operator"
          element={
            <Suspense
              fallback={
                <div className="bg-ocean-gradient flex min-h-screen items-center justify-center text-sm text-[#D0FEFF]">
                  Loading Area 1 Digital Twin...
                </div>
              }
            >
              <EnergyOperator />
            </Suspense>
          }
        />

        <Route
          path="/dashboard"
          element={
            <Suspense
              fallback={
                <div className="bg-ocean-gradient flex min-h-screen items-center justify-center text-sm text-[#D0FEFF]">
                  Loading Energy Operator Dashboard...
                </div>
              }
            >
              <Dashboard />
            </Suspense>
          }
        />

        <Route element={<ProtectedRoute />}>
          <Route path="/workspace" element={<WorkspaceGate />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AnimatedRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
