import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { MagicalCursor } from '../components/MagicalCursor';
import { NeighborhoodIllustration } from '../components/NeighborhoodIllustration';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  eyebrow?: string;
  children: ReactNode;
  footer?: ReactNode;
}

function Brand() {
  return (
    <Link to="/" data-cursor="interactive" className="inline-flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#65E8D0]/35 bg-gradient-to-br from-[#6655D9]/40 to-[#65E8D0]/20 shadow-[0_0_24px_rgba(102,85,217,0.45)]">
        <Sparkles className="h-5 w-5 text-[#65E8D0]" aria-hidden="true" />
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-[#F5F5FA]">
        AetherGrid<span className="text-[#65E8D0]">.Twin</span>
      </span>
    </Link>
  );
}

export function AuthLayout({
  title,
  subtitle,
  eyebrow = 'Operator Access Portal',
  children,
  footer,
}: AuthLayoutProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#080B20] text-[#F5F5FA]">
      <MagicalCursor />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-4 py-5 sm:px-6 lg:px-10">
        {/* Mobile and tablet brand bar */}
        <div className="mb-5 flex items-center justify-between lg:hidden">
          <Brand />
          <span className="rounded-full border border-[#D8B878]/30 bg-[#171638]/80 px-2.5 py-1 text-[11px] font-medium text-[#D8B878]">
            Demo mode
          </span>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <motion.aside
            initial={prefersReducedMotion ? false : { opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="hidden lg:col-span-7 lg:flex lg:flex-col lg:gap-5"
          >
            <Brand />

            <div className="space-y-3">
              <h2 className="font-display text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
                Your city has a{' '}
                <span className="bg-gradient-to-r from-[#65E8D0] to-[#D8B878] bg-clip-text text-transparent">
                  twin.
                </span>
              </h2>
              <p className="max-w-md text-base leading-relaxed text-[#F5F5FA]/70">
                Step inside a living copy of your city and watch its energy flow.
              </p>
            </div>

            <NeighborhoodIllustration />

            <div className="flex items-center justify-between gap-3 text-xs text-[#F5F5FA]/55">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#D8B878]" aria-hidden="true" />
                <span>Demo mode: sign-in is simulated.</span>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1 font-medium text-[#65E8D0] transition-colors hover:text-[#D8B878]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                3D Twin Tour
              </Link>
            </div>
          </motion.aside>

          <div className="lg:col-span-5 lg:flex lg:justify-end">
            <motion.main
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-[440px] lg:mx-0"
            >
              <div
                aria-hidden="true"
                className="animate-border-glow pointer-events-none absolute -inset-[1px] rounded-[24px] bg-gradient-to-br from-[#6655D9]/60 via-[#65E8D0]/30 to-[#D8B878]/35 opacity-80 blur-[0.5px]"
              />

              <div className="relative rounded-[23px] border border-white/10 bg-[#171638]/85 p-6 shadow-[0_24px_70px_rgba(4,6,20,0.78)] backdrop-blur-2xl sm:px-7">
                <div className="mb-5 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#65E8D0]">
                    {eyebrow}
                  </div>
                  <h1 className="font-display text-2xl font-bold tracking-tight">
                    {title}
                  </h1>
                  <p className="text-sm leading-relaxed text-[#F5F5FA]/65">
                    {subtitle}
                  </p>
                </div>

                {children}

                {footer && (
                  <div className="mt-5 border-t border-white/10 pt-4 text-center text-sm text-[#F5F5FA]/65">
                    {footer}
                  </div>
                )}
              </div>
            </motion.main>
          </div>
        </div>
      </div>
    </div>
  );
}