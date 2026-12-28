import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { MagicalCursor } from '../components/MagicalCursor';
import { NeighborhoodIllustration } from '../components/NeighborhoodIllustration';
import { CircuitRevealText } from '../components/CircuitRevealText';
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
    <Link
      to="/"
      data-cursor="interactive"
      className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53F2B8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B2558]"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FFE14D]/40 bg-gradient-to-br from-[#1C618B]/80 via-[#2D90A7]/45 to-[#FFE14D]/15 shadow-[0_0_24px_rgba(63,191,192,0.35)]">
        <Sparkles className="h-5 w-5 text-[#FFE14D]" aria-hidden="true" />
      </span>
      <CircuitRevealText as="span" circuitHoldMs={620} className="text-lg font-semibold text-[#F2FEFF]">
        AetherGrid<span className="text-[#FFE14D]">.Twin</span>
      </CircuitRevealText>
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
    <div className="bg-ocean-gradient relative min-h-screen w-full overflow-x-hidden text-[#F2FEFF]">
      <AnimatedBackground />
      <MagicalCursor />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-4 py-6 sm:px-6 lg:px-10">
        {/* Mobile and tablet brand bar */}
        <div className="mb-5 flex items-center justify-between lg:hidden">
          <Brand />
          <span className="rounded-full border border-[#FFE14D]/40 bg-[#FFE14D]/12 px-2.5 py-1 text-[11px] font-medium text-[#FFE14D] backdrop-blur-md">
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
              <CircuitRevealText
                as="h2"
                delayMs={120}
                circuitHoldMs={720}
                className="text-4xl font-semibold leading-[1.16] text-[#F2FEFF] xl:text-5xl"
              >
                Your city has a{' '}
                <span className="bg-gradient-to-r from-[#3FBFC0] via-[#53F2B8] to-[#FFE14D] bg-clip-text text-transparent">
                  twin.
                </span>
              </CircuitRevealText>
              <p className="max-w-md text-base leading-relaxed text-[#D0FEFF]/78">
                Step inside a living copy of your city and watch its energy flow.
              </p>
            </div>

            <NeighborhoodIllustration />

            <div className="flex items-center justify-between gap-3 text-xs text-[#D0FEFF]/68">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#FFE14D]" aria-hidden="true" />
                <span>Demo mode: sign-in is simulated.</span>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-md font-medium text-[#53F2B8] transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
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
                className="animate-border-glow pointer-events-none absolute -inset-[1px] rounded-[24px] bg-gradient-to-br from-[#2D90A7]/70 via-[#53F2B8]/50 to-[#FFE14D]/60 opacity-85 blur-[0.5px]"
              />

              <div className="glass-panel relative rounded-[23px] p-6 sm:px-7">
                <div className="mb-5 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFE14D]">
                    {eyebrow}
                  </div>
                  <CircuitRevealText
                    as="h1"
                    triggerKey={title}
                    delayMs={120}
                    circuitHoldMs={680}
                    className="text-2xl font-semibold leading-[1.2] text-[#F2FEFF] sm:text-[1.7rem]"
                  >
                    {title}
                  </CircuitRevealText>
                  <p className="text-sm leading-relaxed text-[#D0FEFF]/72">
                    {subtitle}
                  </p>
                </div>

                {children}

                {footer && (
                  <div className="mt-5 border-t border-[#3FBFC0]/20 pt-4 text-center text-sm text-[#D0FEFF]/75">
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
