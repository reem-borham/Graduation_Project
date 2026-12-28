import {
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

type HeadingTag = 'h1' | 'h2' | 'h3' | 'span' | 'div';

interface CircuitRevealTextProps {
  /** Final clean normal-font content (supports nested gradient/accent spans). */
  children: ReactNode;
  as?: HeadingTag;
  id?: string;
  className?: string;
  /** Surface contrast mode so circuit glyphs stay razor-sharp on dark or light cards. */
  surface?: 'dark' | 'light';
  /** Change this value to replay the circuits -> normal transition (e.g. house id). */
  triggerKey?: string | number;
  /** Wait until scrolled into view before playing the animation. */
  revealOnScroll?: boolean;
  /** Initial delay before starting the morph (lets slide-in panels settle first). */
  delayMs?: number;
  /** How long the full Membra circuit font holds before transforming letter-by-letter. */
  circuitHoldMs?: number;
  /** Per-character stagger speed in ms. */
  charStepMs?: number;
}

interface CharToken {
  char: string;
  index: number;
  isAccent: boolean;
  accentColorClass?: string;
}

interface WordToken {
  chars: CharToken[];
  isSpace: boolean;
}

function flattenChildrenToWords(node: ReactNode): { words: WordToken[]; totalChars: number } {
  const flat: { char: string; isAccent: boolean; accentColorClass?: string }[] = [];

  const walk = (n: ReactNode, inheritedAccent: boolean, inheritedClass?: string) => {
    if (typeof n === 'string' || typeof n === 'number') {
      for (const ch of String(n)) {
        flat.push({ char: ch, isAccent: inheritedAccent, accentColorClass: inheritedClass });
      }
      return;
    }
    if (Array.isArray(n)) {
      n.forEach((child) => walk(child, inheritedAccent, inheritedClass));
      return;
    }
    if (isValidElement<{ children?: ReactNode; className?: string }>(n)) {
      const cls = n.props.className ?? '';
      const isGold = cls.includes('#FFE14D');
      const isGradient = cls.includes('bg-clip-text');
      const accent = inheritedAccent || isGold || isGradient;
      const accentColor = isGradient
        ? 'text-[#53F2B8]'
        : isGold
          ? 'text-[#FFE14D]'
          : inheritedClass;
      walk(n.props.children, accent, accentColor);
    }
  };

  walk(node, false);

  const words: WordToken[] = [];
  let current: CharToken[] = [];
  let charCounter = 0;

  for (const item of flat) {
    if (item.char === ' ') {
      if (current.length > 0) {
        words.push({ chars: current, isSpace: false });
        current = [];
      }
      words.push({
        chars: [{ char: ' ', index: charCounter++, isAccent: false }],
        isSpace: true,
      });
    } else {
      current.push({
        char: item.char,
        index: charCounter++,
        isAccent: item.isAccent,
        accentColorClass: item.accentColorClass,
      });
    }
  }
  if (current.length > 0) {
    words.push({ chars: current, isSpace: false });
  }

  return { words, totalChars: charCounter };
}

/**
 * Displays a clean normal-font header (`Space Grotesk`) that first appears clearly
 * in Membra circuit typography with animated PCB trace lines, then visibly transforms
 * character-by-character through a glowing Gold/Mint spark into the normal font.
 */
export function CircuitRevealText({
  children,
  as = 'span',
  id,
  className = '',
  surface = 'dark',
  triggerKey,
  revealOnScroll = false,
  delayMs = 180,
  circuitHoldMs = 1050,
  charStepMs = 64,
}: CircuitRevealTextProps) {
  const prefersReducedMotion = useReducedMotion();
  const hostRef = useRef<HTMLElement | null>(null);
  const gradId = useId();
  const [inView, setInView] = useState(!revealOnScroll);

  const { words, totalChars } = useMemo(() => flattenChildrenToWords(children), [children]);

  // -1 = full Membra circuit display; 0..totalChars+1 = morph wave; done = settled normal font
  const [waveIndex, setWaveIndex] = useState<number>(-1);
  const [done, setDone] = useState(false);

  const replayId = triggerKey ?? words.map((w) => w.chars.map((c) => c.char).join('')).join('');

  useEffect(() => {
    if (!revealOnScroll || inView) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [revealOnScroll, inView]);

  useEffect(() => {
    if (!inView) return;

    setWaveIndex(-1);
    setDone(false);

    if (prefersReducedMotion) {
      const t1 = window.setTimeout(() => {
        setWaveIndex(totalChars + 2);
      }, 750);
      const t2 = window.setTimeout(() => {
        setDone(true);
      }, 1050);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }

    let rafId = 0;
    let doneTimer = 0;
    const startAt = performance.now() + delayMs;
    const morphStartAt = startAt + circuitHoldMs;
    const endIndex = totalChars + 2;

    let lastReported = -1;

    const tick = (now: number) => {
      if (now < morphStartAt) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const elapsedMorph = now - morphStartAt;
      const nextIndex = Math.min(endIndex, Math.floor(elapsedMorph / charStepMs));

      if (nextIndex !== lastReported) {
        lastReported = nextIndex;
        setWaveIndex(nextIndex);
      }

      if (nextIndex < endIndex) {
        rafId = requestAnimationFrame(tick);
      } else {
        doneTimer = window.setTimeout(() => setDone(true), 280);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, [inView, replayId, totalChars, delayMs, circuitHoldMs, charStepMs, prefersReducedMotion]);

  const isLight = surface === 'light';
  const circuitColor = isLight ? '#1C618B' : '#53F2B8';
  const circuitAccentColor = isLight ? '#B87800' : '#FFE14D';
  const sparkColor = isLight ? '#C49218' : '#FFE14D';
  const circuitShadow = isLight
    ? '0 0 8px rgba(45, 144, 167, 0.35)'
    : '0 0 11px rgba(83, 242, 184, 0.85), 0 0 22px rgba(63, 191, 192, 0.45)';
  const sparkShadow = isLight
    ? '0 0 10px rgba(196, 146, 24, 0.65)'
    : '0 0 14px rgba(255, 225, 77, 0.98), 0 0 26px rgba(83, 242, 184, 0.85)';

  const Tag = as;

  return (
    <Tag
      ref={hostRef as never}
      id={id}
      className={`font-display relative inline-block align-baseline ${className}`}
    >
      {done ? (
        <span className="inline-block">{children}</span>
      ) : (
        <span className="relative inline-block">
          <span
            className="inline"
            aria-label={words.map((w) => w.chars.map((c) => c.char).join('')).join('')}
          >
            {words.map((word, wIdx) => {
              if (word.isSpace) {
                return <span key={`sp-${wIdx}`}> </span>;
              }
              return (
                <span key={`w-${wIdx}`} className="inline-block whitespace-nowrap">
                  {word.chars.map((token) => {
                    const isCircuit = token.index > waveIndex;
                    const isSparking =
                      !prefersReducedMotion &&
                      (token.index === waveIndex || token.index === waveIndex - 1);
                    const isNormal =
                      token.index < waveIndex - 1 || (prefersReducedMotion && waveIndex >= 0);

                    return (
                      <span
                        key={token.index}
                        className="relative inline-grid place-items-center align-baseline"
                      >
                        {/* Normal Space Grotesk letter (controls layout box with zero shift) */}
                        <span
                          className={`col-start-1 row-start-1 transition-all duration-250 ${
                            token.accentColorClass ?? ''
                          }`}
                          style={{
                            opacity: isNormal ? 1 : isSparking ? 0.85 : 0,
                            transform: isSparking ? 'scale(1.08)' : 'scale(1)',
                            color: isSparking ? sparkColor : undefined,
                            textShadow: isSparking ? sparkShadow : 'none',
                          }}
                        >
                          {token.char}
                        </span>

                        {/* Explicit Membra circuit glyph (inline fontFamily so Tailwind layers never override it) */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none col-start-1 row-start-1 select-none leading-none transition-all duration-250"
                          style={{
                            fontFamily: "'Membra', 'Space Grotesk', sans-serif",
                            fontWeight: 400,
                            fontSynthesis: 'none',
                            fontSize: '0.96em',
                            opacity: isCircuit ? 1 : isSparking ? 0.78 : 0,
                            transform: isSparking ? 'scale(1.14)' : 'scale(1)',
                            color: isSparking
                              ? sparkColor
                              : token.isAccent
                                ? circuitAccentColor
                                : circuitColor,
                            textShadow: isSparking ? sparkShadow : circuitShadow,
                          }}
                        >
                          {token.char}
                        </span>
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </span>

          {/* Animated PCB Circuit Trace + Solder Nodes underneath while morphing */}
          {!prefersReducedMotion && (
            <svg
              aria-hidden="true"
              viewBox="0 0 240 12"
              preserveAspectRatio="none"
              className="pointer-events-none absolute -bottom-2 left-0 h-2.5 w-full overflow-visible transition-opacity duration-300"
              style={{ opacity: waveIndex >= totalChars ? 0 : 0.95 }}
            >
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={isLight ? '#1C618B' : '#3FBFC0'} stopOpacity="0.35" />
                  <stop offset="50%" stopColor={isLight ? '#2D90A7' : '#53F2B8'} stopOpacity="0.95" />
                  <stop offset="100%" stopColor={isLight ? '#C49218' : '#FFE14D'} stopOpacity="1" />
                </linearGradient>
              </defs>
              <path
                d="M 2 6 H 68 L 76 2 H 158 L 166 9 H 236"
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth="1.6"
                strokeLinecap="round"
                className="circuit-trace-draw"
              />
              <circle cx="2" cy="6" r="2.2" fill={isLight ? '#1C618B' : '#3FBFC0'} />
              <circle cx="76" cy="2" r="2" fill={isLight ? '#2D90A7' : '#53F2B8'} />
              <circle cx="166" cy="9" r="2" fill={isLight ? '#2D90A7' : '#53F2B8'} />
              <circle cx="236" cy="9" r="2.4" fill={isLight ? '#C49218' : '#FFE14D'} />
            </svg>
          )}
        </span>
      )}
    </Tag>
  );
}
