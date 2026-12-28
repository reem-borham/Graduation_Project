import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, LogOut, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { CityEnergyBackground } from '../components/CityEnergyBackground';
import { MagicalCursor } from '../components/MagicalCursor';
import { MagneticButton } from '../components/MagneticButton';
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
    <main className="relative flex min-h-screen items-center justify-center bg-[#080B20] px-4 py-10 text-[#F5F5FA]">
      <CityEnergyBackground />
      {!reduceMotion && <MagicalCursor />}

      <motion.section
        aria-labelledby="gate-title"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-lg rounded-[24px] border border-white/10 bg-[#171638]/80 p-6 shadow-[0_24px_70px_rgba(4,6,20,0.75)] backdrop-blur-2xl sm:p-8"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#65E8D0]/35 bg-[#6655D9]/25 text-[#65E8D0]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="font-display text-base font-bold">
              AetherGrid<span className="text-[#65E8D0]">.Twin</span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#65E8D0]/30 bg-[#65E8D0]/10 px-3 py-1 text-xs font-medium text-[#65E8D0]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Signed in
          </span>
        </header>

        <h1 id="gate-title" className="font-display mt-7 text-2xl font-bold">
          Welcome, {firstName}
        </h1>
        <p className="mt-1.5 text-sm text-[#F5F5FA]/65">
          Your account is ready. Your city twin is opening soon.
        </p>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#6655D9]/40 bg-[#6655D9]/15 p-4">
          <Zap className="mt-0.5 h-5 w-5 shrink-0 text-[#D8B878]" aria-hidden="true" />
          <div className="text-sm">
            <p className="font-medium">City dashboard</p>
            <p className="mt-0.5 text-[#F5F5FA]/60">Coming soon</p>
          </div>
        </div>

        <dl className="mt-4 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#080B20]/65 px-5 text-sm">
          {details.map(({ label, value }) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-[#F5F5FA]/55">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium [overflow-wrap:anywhere]">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        {remembered && (
          <p className="mt-3 text-xs leading-relaxed text-[#F5F5FA]/60">
            On a shared computer? Sign out when you finish.
          </p>
        )}

        {logoutError && (
          <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-[#FF9AA8]">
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