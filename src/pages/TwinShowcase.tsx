import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Check, Sparkles, UserPlus } from 'lucide-react';
import { CityEnergyBackground } from '../components/CityEnergyBackground';
import { NeighborhoodIllustration } from '../components/NeighborhoodIllustration';
import { MagicalCursor } from '../components/MagicalCursor';
import { MagneticButton } from '../components/MagneticButton';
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
  'bg-gradient-to-r from-[#7AA2F7] to-[#D8B878] bg-clip-text text-transparent';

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
    <div className="relative min-h-screen bg-[#080B20] text-[#F5F5FA]">
      <CityEnergyBackground progress={scrollProgress} />
      <MagicalCursor />

      {/* Violet and turquoise glow, matching the sign-up pages */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(70% 60% at 50% 45%, rgba(8,11,32,0.15), rgba(8,11,32,0.75) 100%)',
        }}
      />

      <header className="fixed left-0 right-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-[#080B20]/95 via-[#080B20]/70 to-transparent px-5 py-4 sm:px-10 lg:px-16">
        <button
          type="button"
          onClick={() => scrollToSection('start')}
          data-cursor="interactive"
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#7AA2F7]/35 bg-gradient-to-br from-[#6655D9]/40 to-[#7AA2F7]/20 shadow-[0_0_24px_rgba(102,85,217,0.45)]">
            <Sparkles className="h-5 w-5 text-[#7AA2F7]" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">
            AetherGrid<span className="text-[#7AA2F7]">.Twin</span>
          </span>
        </button>

        <nav className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => scrollToSection('forecast')}
            data-cursor="interactive"
            className="hidden text-sm font-medium text-[#F5F5FA]/70 transition-colors hover:text-[#7AA2F7] sm:inline-block"
          >
            Discover
          </button>
          <Link
            to="/login"
            className="px-2.5 py-1.5 text-sm font-semibold text-[#F5F5FA]/85 transition-colors hover:text-[#7AA2F7]"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#4A32D1] to-[#127F99] px-4 py-2 text-sm font-semibold shadow-[0_0_22px_rgba(30,180,200,0.45)] transition-transform hover:scale-[1.03]"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Sign up
          </Link>
        </nav>
      </header>

      <nav
        aria-label="Page sections"
        className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1 rounded-2xl border border-white/10 bg-[#171638]/75 px-3.5 py-3 backdrop-blur-xl md:flex lg:right-8"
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
              className={`group flex items-center gap-2.5 py-1.5 text-[11px] font-medium uppercase tracking-widest transition-colors ${isActive ? 'text-[#F5F5FA]' : 'text-[#F5F5FA]/50 hover:text-[#F5F5FA]'
                }`}
            >
              <span>{stage.label}</span>
              <span
                className={`h-[2px] transition-all duration-300 ${isActive
                    ? 'w-10 bg-[#7AA2F7] shadow-[0_0_10px_#7AA2F7]'
                    : 'w-4 bg-white/25 group-hover:w-6 group-hover:bg-white/60'
                  }`}
              />
            </button>
          );
        })}
      </nav>

      <main className="relative z-10 px-5 sm:px-10 lg:px-16">
        <section
          id="start"
          className="flex min-h-screen flex-col items-center justify-center pb-6 pt-20 text-center"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24, filter: 'blur(12px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl xl:text-6xl">
              Your city has a <span className={GRADIENT_TEXT}>twin.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#F5F5FA]/80 sm:text-lg">
              Step inside a living copy of the city. Watch its energy flow, ask it
              questions and shape what happens next.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#4A32D1] to-[#127F99] px-7 py-3.5 text-sm font-semibold shadow-[0_0_40px_rgba(30,180,200,0.55)] transition-transform hover:scale-105"
              >
                Enter your city
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('forecast')}
                data-cursor="interactive"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7AA2F7] hover:text-[#D8B878]"
              >
                Discover the magic
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, delay: 0.3 }}
            className="mt-2 w-full max-w-[640px]"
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
            <div className="max-w-lg space-y-4 rounded-3xl border border-white/10 bg-[#171638]/75 p-6 backdrop-blur-xl sm:p-8">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7AA2F7]">
                {chapter.eyebrow}
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {chapter.title}
              </h2>
              <p className="text-base leading-relaxed text-[#F5F5FA]/72">{chapter.text}</p>
              <ul className="space-y-2 text-sm">
                {chapter.points.map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#D8B878]" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}

        <section id="signup" className="flex min-h-screen mx-auto max-w-lg flex-col justify-center py-20">
          <div className="rounded-3xl border border-[#7AA2F7]/30 bg-[#171638]/85 p-6 shadow-[0_24px_70px_rgba(4,6,20,0.82)] backdrop-blur-2xl sm:p-8">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Your city is <span className={GRADIENT_TEXT}>waiting.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#F5F5FA]/70">
              Create your account and step into the twin.
            </p>

            <form onSubmit={handleQuickSignUp} className="mt-6 space-y-3.5">
              <div>
                <label
                  htmlFor="quick-signup-email"
                  className="mb-1.5 block text-xs font-medium text-[#F5F5FA]/80"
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
                  className="w-full rounded-xl border border-white/10 bg-[#080B20]/80 px-3.5 py-3 text-sm placeholder:text-[#F5F5FA]/35 focus:border-[#7AA2F7] focus:outline-none focus:ring-2 focus:ring-[#7AA2F7]/30"
                />
              </div>

              <MagneticButton type="submit">
                <span>Create account</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </MagneticButton>
            </form>

            <p className="mt-5 border-t border-white/10 pt-4 text-center text-sm text-[#F5F5FA]/65">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#7AA2F7] hover:text-[#D8B878]">
                Sign in
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}