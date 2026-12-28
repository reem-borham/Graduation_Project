import { useRef, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  type HTMLMotionProps,
} from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface MagneticButtonProps
  extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  isLoading?: boolean;
  loadingText?: string;
}

export function MagneticButton({
  children,
  isLoading = false,
  loadingText,
  disabled,
  className = '',
  ...rest
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const x = useSpring(rawX, { stiffness: 260, damping: 20, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 260, damping: 20, mass: 0.5 });

  const isDisabled = disabled || isLoading;

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || isDisabled) return;
    const el = buttonRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    rawX.set(Math.max(-9, Math.min(9, offsetX)));
    rawY.set(Math.max(-6, Math.min(6, offsetY)));
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={buttonRef}
      data-cursor="interactive"
      disabled={isDisabled}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={prefersReducedMotion ? undefined : { x, y }}
      whileHover={isDisabled || prefersReducedMotion ? undefined : { scale: 1.015 }}
      whileTap={isDisabled || prefersReducedMotion ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.18 }}
      className={`group relative w-full cursor-pointer overflow-hidden rounded-xl border border-[#53F2B8]/35 bg-gradient-to-r from-[#144D7D] via-[#1C618B] to-[#237F9A] px-5 py-3.5 text-sm font-semibold text-[#F2FEFF] shadow-[0_8px_28px_-6px_rgba(63,191,192,0.55)] transition-all duration-300 hover:border-[#FFE14D]/55 hover:shadow-[0_12px_36px_-4px_rgba(83,242,184,0.52)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040D24] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...rest}
    >
      {/* Subtle hover sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#FFE14D]/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <span className="relative flex items-center justify-center gap-2">
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[#F2FEFF]" aria-hidden="true" />
            <span>{loadingText ?? 'Processing...'}</span>
          </>
        ) : (
          children
        )}
      </span>
    </motion.button>
  );
}
