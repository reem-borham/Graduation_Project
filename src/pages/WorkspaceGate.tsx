import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, LogOut, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { CityEnergyBackground } from '../components/CityEnergyBackground';
import { MagicalCursor } from '../components/MagicalCursor';
import { MagneticButton } from '../components/MagneticButton';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { useAuth } from '../hooks/useAuth';

/**
 * Authenticated landing gate shown until the Energy Operator dashboard ships.
 */
export function WorkspaceGate() {
  const { user, session, logout } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there';
  const remembered = Boolean(session?.rememberMe);

  const details = [
    { label: 'Name', value: user?.fullName || 'Not available' },
    { label: 'Email', value: user?.email || 'Not available' },
    { label: 'Sign-in', value: remembered ? 'Kept on this device' : 'This session only' },
  ];

  const handleLogout = async () => {
    setLogoutError(null);
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError("We couldn't sign you out. Please try again.");
      setIsLoggingOut(false);
    }
  };

  return (
    <main className="bg-ocean-gradient relative flex min-h-screen items-center justify-center px-4 py-10 text-[#F2FEFF]">
      <CityEnergyBackground />
      {!reduceMotion && <MagicalCursor />}

      <motion.section
        aria-labelledby="gate-title"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="glass-panel relative z-10 w-full max-w-lg rounded-[24px] p-6 sm:p-8"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FFE14D]/40 bg-gradient-to-br from-[#1C618B]/80 via-[#2D90A7]/45 to-[#FFE14D]/15 text-[#FFE14D] shadow-[0_0_20px_rgba(63,191,192,0.3)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <CircuitRevealText as="div" circuitHoldMs={620} className="text-base font-semibold text-[#D0FEFF]">
              AetherGrid<span className="text-[#FFE14D]">.Twin</span>
            </CircuitRevealText>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#53F2B8]/35 bg-[#53F2B8]/12 px-3 py-1 text-xs font-medium text-[#53F2B8]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Signed in
          </span>
        </header>

        <CircuitRevealText
          as="h1"
          id="gate-title"
          delayMs={140}
          circuitHoldMs={680}
          className="mt-7 text-2xl font-semibold leading-[1.2] text-[#F2FEFF] sm:text-3xl"
        >
          Welcome, {firstName}
        </CircuitRevealText>
        <p className="mt-1.5 text-sm text-[#D0FEFF]/70">
          Your account is ready. Your city twin is opening soon.
        </p>

        <Link
          to="/energy-operator"
          className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#FFE14D]/35 bg-[#1C618B]/32 p-4 transition-all hover:border-[#FFE14D]/65 hover:bg-[#1C618B]/48 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
        >
          <div className="flex items-start gap-3">
            <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[#FFE14D]" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-medium text-[#F2FEFF]">Area 1 3D Digital Twin</p>
              <p className="mt-0.5 text-[#D0FEFF]/70">Launch Energy Operator console</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#FFE14D]" aria-hidden="true" />
        </Link>

        <dl className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/12 bg-[#040D24]/82 px-5 text-sm">
          {details.map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-[#D0FEFF]/60">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-[#F2FEFF] [overflow-wrap:anywhere]">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        {remembered && (
          <p className="mt-3 text-xs leading-relaxed text-[#D0FEFF]/68">
            On a shared computer? Sign out when you finish.
          </p>
        )}

        {logoutError && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {logoutError}
          </p>
        )}

        <div className="mt-6">
          <MagneticButton
            type="button"
            onClick={handleLogout}
            isLoading={isLoggingOut}
            loadingText="Signing out..."
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </MagneticButton>
        </div>
      </motion.section>
    </main>
  );
}
