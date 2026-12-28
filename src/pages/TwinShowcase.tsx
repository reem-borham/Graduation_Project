import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Check, Sparkles, UserPlus } from 'lucide-react';
import { CityEnergyBackground } from '../components/CityEnergyBackground';
import { NeighborhoodIllustration } from '../components/NeighborhoodIllustration';
import { MagicalCursor } from '../components/MagicalCursor';
import { MagneticButton } from '../components/MagneticButton';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { useReducedMotion } from '../hooks/useReducedMotion';

const STAGES = [
  { id: 'start', label: 'Start' },
  { id: 'forecast', label: 'Foresee' },
  { id: 'optimize', label: 'Balance' },
  { id: 'explain', label: 'Ask' },
  { id: 'test', label: 'Imagine' },
  { id: 'signup', label: 'Join' },
];

const CHAPTERS = [
  {
    id: 'forecast',
    eyebrow: 'Foresee',
    title: 'See the next hour before it arrives.',
    text: 'Your city twin learns how energy moves and predicts what buildings will need and what the sun will give.',
    points: ['Demand forecasts', 'Solar forecasts'],
  },
  {
    id: 'optimize',
    eyebrow: 'Balance',
    title: 'Sun, battery or grid? The city knows.',
    text: 'Hour by hour, the twin finds a smart mix that keeps costs down and puts more sunshine to work.',
    points: ['Lower energy costs', 'Less reliance on the grid'],
  },
  {
    id: 'explain',
    eyebrow: 'Ask',
    title: 'Ask your city why.',
    text: 'Chat with the twin about any decision, get a clear answer, and stay in control.',
    points: ['Plain-language answers', 'Engineers approve or change the plan'],
  },
  {
    id: 'test',
    eyebrow: 'Imagine',
    title: 'Try tomorrow, safely.',
    text: 'Bring on a heatwave or a cloudy day inside the twin and watch how the city responds.',
    points: ['What-if scenarios', 'Early warnings before trouble'],
  },
];

const GRADIENT_TEXT =
  'bg-gradient-to-r from-[#3FBFC0] via-[#53F2B8] to-[#FFE14D] bg-clip-text text-transparent';

export function TwinShowcase() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeId, setActiveId] = useState('start');
  const [quickEmail, setQuickEmail] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.max(0, Math.min(1, window.scrollY / maxScroll)));

      const triggerY = window.scrollY + window.innerHeight * 0.42;
      let current = STAGES[0];
      for (const stage of STAGES) {
        const el = document.getElementById(stage.id);
        if (el && el.offsetTop <= triggerY) current = stage;
      }
      setActiveId(current.id);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const scrollToSection = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleQuickSignUp = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickEmail.trim();
    navigate(trimmed ? `/register?email=${encodeURIComponent(trimmed)}` : '/register');
  };

  return (
    <div className="bg-ocean-gradient relative min-h-screen text-[#F2FEFF]">
      <CityEnergyBackground progress={scrollProgress} />
      <MagicalCursor />

      {/* Deep midnight depth vignette so headlines and 3D pulses pop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(72% 62% at 50% 45%, rgba(4, 13, 36, 0.14), rgba(3, 10, 28, 0.74) 100%)',
        }}
      />

      <header className="fixed left-0 right-0 top-0 z-30 flex items-center justify-between border-b border-white/8 bg-gradient-to-b from-[#040D24]/92 via-[#061534]/76 to-transparent px-5 py-3.5 backdrop-blur-xl sm:px-10 lg:px-16">
        <button
          type="button"
          onClick={() => scrollToSection('start')}
          data-cursor="interactive"
          className="flex cursor-pointer items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040D24]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#FFE14D]/40 bg-gradient-to-br from-[#0B2558]/90 via-[#1C618B]/55 to-[#FFE14D]/15 shadow-[0_0_24px_rgba(63,191,192,0.35)]">
            <Sparkles className="h-5 w-5 text-[#FFE14D]" aria-hidden="true" />
          </span>
          <CircuitRevealText as="span" circuitHoldMs={620} className="text-lg font-semibold text-[#F2FEFF]">
            AetherGrid<span className="text-[#FFE14D]">.Twin</span>
          </CircuitRevealText>
        </button>

        <nav aria-label="Primary" className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => scrollToSection('forecast')}
            data-cursor="interactive"
            className="hidden cursor-pointer rounded-lg px-2 py-1 text-sm font-medium text-[#D0FEFF]/75 transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] sm:inline-block"
          >
            Discover
          </button>
          <Link
            to="/login"
            className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-[#F2FEFF]/90 transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#53F2B8]/35 bg-gradient-to-r from-[#144D7D] via-[#1C618B] to-[#237F9A] px-4 py-2 text-sm font-semibold text-[#F2FEFF] shadow-[0_0_24px_rgba(63,191,192,0.45)] transition-all duration-200 hover:scale-[1.03] hover:border-[#FFE14D]/55 hover:shadow-[0_0_32px_rgba(83,242,184,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040D24]"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Sign up
          </Link>
        </nav>
      </header>

      <nav
        aria-label="Page sections"
        className="glass-panel fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1 rounded-2xl px-3.5 py-3 md:flex lg:right-8"
      >
        {STAGES.map((stage) => {
          const isActive = activeId === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => scrollToSection(stage.id)}
              aria-current={isActive ? 'step' : undefined}
              data-cursor="interactive"
              className={`group flex cursor-pointer items-center gap-2.5 rounded-md py-1.5 text-[11px] font-medium uppercase tracking-widest transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53F2B8] ${
                isActive
                  ? 'text-[#D0FEFF]'
                  : 'text-[#D0FEFF]/55 hover:text-[#D0FEFF]'
              }`}
            >
              <span>{stage.label}</span>
              <span
                className={`h-[2px] rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-10 bg-gradient-to-r from-[#53F2B8] to-[#FFE14D] shadow-[0_0_12px_#FFE14D]'
                    : 'w-4 bg-[#3FBFC0]/35 group-hover:w-6 group-hover:bg-[#3FBFC0]/80'
                }`}
              />
            </button>
          );
        })}
      </nav>

      <main className="relative z-10 px-5 sm:px-10 lg:px-16">
        <section
          id="start"
          className="flex min-h-screen flex-col items-center justify-center pb-8 pt-24 text-center"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24, filter: 'blur(12px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.9 }}
            className="flex flex-col items-center gap-4"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FFE14D]/35 bg-[#0B2558]/80 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FFE14D] backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FFE14D] shadow-[0_0_10px_#FFE14D]" />
              Living Energy Digital Twin
            </span>

            <CircuitRevealText
              as="h1"
              delayMs={160}
              circuitHoldMs={750}
              className="text-4xl font-semibold leading-[1.15] text-[#F2FEFF] sm:text-5xl xl:text-6xl"
            >
              Your city has a <span className={GRADIENT_TEXT}>twin.</span>
            </CircuitRevealText>

            <p className="max-w-xl text-base leading-relaxed text-[#D0FEFF]/80 sm:text-lg">
              Step inside a living copy of the city. Watch its energy flow, ask it
              questions and shape what happens next.
            </p>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full border border-[#53F2B8]/40 bg-gradient-to-r from-[#144D7D] via-[#1C618B] to-[#237F9A] px-7 py-3.5 text-sm font-semibold text-[#F2FEFF] shadow-[0_0_38px_rgba(63,191,192,0.5)] transition-all duration-200 hover:scale-[1.03] hover:border-[#FFE14D]/60 hover:shadow-[0_0_46px_rgba(83,242,184,0.58)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040D24]"
              >
                Enter your city
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('forecast')}
                data-cursor="interactive"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#3FBFC0]/30 bg-[#0B2558]/65 px-5 py-3 text-sm font-semibold text-[#53F2B8] backdrop-blur-md transition-all duration-200 hover:border-[#FFE14D]/60 hover:bg-[#1C618B]/45 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
              >
                Discover the magic
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.25 }}
            className="mt-4 w-full max-w-[640px]"
          >
            <NeighborhoodIllustration svgClassName="max-h-[46vh]" />
          </motion.div>
        </section>

        {CHAPTERS.map((chapter) => (
          <section
            key={chapter.id}
            id={chapter.id}
            className="flex min-h-[85vh] flex-col justify-center py-16"
          >
            <div className="glass-panel max-w-lg space-y-4 rounded-3xl p-6 sm:p-8">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFE14D]">
                {chapter.eyebrow}
              </div>
              <CircuitRevealText
                as="h2"
                revealOnScroll
                circuitHoldMs={680}
                className="text-3xl font-semibold leading-[1.18] text-[#F2FEFF] sm:text-4xl"
              >
                {chapter.title}
              </CircuitRevealText>
              <p className="text-base leading-relaxed text-[#D0FEFF]/76">
                {chapter.text}
              </p>
              <ul className="space-y-2.5 pt-1 text-sm text-[#F2FEFF]/92">
                {chapter.points.map((point) => (
                  <li key={point} className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FFE14D]/15 text-[#FFE14D]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}

        <section
          id="signup"
          className="mx-auto flex min-h-screen max-w-lg flex-col justify-center py-20"
        >
          <div className="relative">
            <div
              aria-hidden="true"
              className="animate-border-glow pointer-events-none absolute -inset-[1px] rounded-[26px] bg-gradient-to-br from-[#2D90A7]/70 via-[#53F2B8]/50 to-[#FFE14D]/60 opacity-85 blur-[0.5px]"
            />
            <div className="glass-panel relative rounded-[25px] p-6 sm:p-8">
              <CircuitRevealText
                as="h2"
                revealOnScroll
                circuitHoldMs={680}
                className="text-2xl font-semibold leading-[1.2] text-[#F2FEFF] sm:text-3xl"
              >
                Your city is <span className={GRADIENT_TEXT}>waiting.</span>
              </CircuitRevealText>
              <p className="mt-3 text-sm leading-relaxed text-[#D0FEFF]/72">
                Create your account and step into the twin.
              </p>

              <form onSubmit={handleQuickSignUp} className="mt-6 space-y-3.5">
                <div>
                  <label
                    htmlFor="quick-signup-email"
                    className="mb-1.5 block text-xs font-medium tracking-wide text-[#F2FEFF]/85"
                  >
                    Email (optional)
                  </label>
                  <input
                    id="quick-signup-email"
                    type="email"
                    autoComplete="email"
                    value={quickEmail}
                    onChange={(e) => setQuickEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/12 bg-[#040D24]/90 px-3.5 py-3 text-sm text-[#F2FEFF] placeholder:text-[#D0FEFF]/40 transition-colors focus:border-[#53F2B8] focus:outline-none focus:ring-2 focus:ring-[#3FBFC0]/35"
                  />
                </div>

                <MagneticButton type="submit">
                  <span>Create account</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </MagneticButton>
              </form>

              <p className="mt-5 border-t border-[#3FBFC0]/20 pt-4 text-center text-sm text-[#D0FEFF]/75">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#53F2B8] transition-colors hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
