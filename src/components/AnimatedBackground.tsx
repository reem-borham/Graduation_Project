import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  color: string;
}

const PARTICLE_COLORS = [
  'rgba(101, 232, 208, ', // Turquoise #65E8D0
  'rgba(102, 85, 217, ',  // Purple #6655D9
  'rgba(216, 184, 120, ', // Gold #D8B878
];

export function AnimatedBackground() {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 45, damping: 24, mass: 0.8 });
  const smoothY = useSpring(mouseY, { stiffness: 45, damping: 24, mass: 0.8 });

  const orb1X = useTransform(smoothX, [-1, 1], [-22, 22]);
  const orb1Y = useTransform(smoothY, [-1, 1], [-18, 18]);
  const orb2X = useTransform(smoothX, [-1, 1], [26, -26]);
  const orb2Y = useTransform(smoothY, [-1, 1], [20, -20]);
  const ribbonX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const ribbonY = useTransform(smoothY, [-1, 1], [-10, 10]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      mouseX.set(nx);
      mouseY.set(ny);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [prefersReducedMotion, mouseX, mouseY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particleCount = Math.min(40, Math.max(20, Math.floor((width * height) / 38000)));
    const particles: DustParticle[] = Array.from({ length: particleCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.2,
      radius: 0.9 + Math.random() * 1.7,
      alpha: 0.18 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      color: PARTICLE_COLORS[idx % PARTICLE_COLORS.length],
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.alpha.toFixed(2)})`;
        ctx.fill();
      }
    };

    if (prefersReducedMotion) {
      drawStatic();
      return () => window.removeEventListener('resize', handleResize);
    }

    let time = 0;
    const render = () => {
      if (!document.hidden) {
        time += 0.014;
        ctx.clearRect(0, 0, width, height);

        for (const p of particles) {
          p.x += p.vx + Math.sin(time + p.phase) * 0.08;
          p.y += p.vy;

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;

          const twinkle = 0.65 + 0.35 * Math.sin(time * 1.6 + p.phase);
          const effectiveAlpha = Math.max(0.08, p.alpha * twinkle);

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${(effectiveAlpha * 0.16).toFixed(3)})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${effectiveAlpha.toFixed(3)})`;
          ctx.fill();
        }
      }
      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#080B20]"
    >
      {/* Subtle deep architectural grid */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(102, 85, 217, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(101, 232, 208, 0.09) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage:
            'radial-gradient(ellipse 80% 75% at 50% 45%, black 25%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 75% at 50% 45%, black 25%, transparent 100%)',
        }}
      />

      {/* Parallax Ambient Light Orbs */}
      <motion.div
        style={prefersReducedMotion ? undefined : { x: orb1X, y: orb1Y }}
        className="absolute -top-36 -left-28 h-[520px] w-[520px]"
      >
        <div className="h-full w-full rounded-full bg-[#6655D9]/24 blur-[130px] animate-drift-slow" />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { x: orb2X, y: orb2Y }}
        className="absolute -bottom-40 -right-24 h-[540px] w-[540px]"
      >
        <div className="h-full w-full rounded-full bg-[#65E8D0]/16 blur-[140px] animate-drift-reverse" />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { x: ribbonX, y: ribbonY }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[340px] w-[420px]"
      >
        <div className="h-full w-full rounded-full bg-[#D8B878]/[0.05] blur-[120px] animate-drift-slow" />
      </motion.div>

      {/* Slow-moving energy ribbons */}
      <motion.svg
        style={prefersReducedMotion ? undefined : { x: ribbonX, y: ribbonY }}
        className="absolute inset-0 h-full w-full opacity-55"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="ribbonPurple" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6655D9" stopOpacity="0" />
            <stop offset="35%" stopColor="#6655D9" stopOpacity="0.32" />
            <stop offset="68%" stopColor="#65E8D0" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#65E8D0" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbonTurquoise" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#65E8D0" stopOpacity="0" />
            <stop offset="45%" stopColor="#65E8D0" stopOpacity="0.22" />
            <stop offset="80%" stopColor="#D8B878" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#6655D9" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="animate-wave-flow">
          <path
            d="M-120,620 C220,500 520,740 860,570 C1140,430 1320,520 1560,420"
            fill="none"
            stroke="url(#ribbonPurple)"
            strokeWidth="2.5"
          />
          <path
            d="M-140,655 C240,545 540,775 880,605 C1150,470 1330,555 1580,455"
            fill="none"
            stroke="url(#ribbonPurple)"
            strokeWidth="1.2"
            opacity="0.55"
          />
        </g>

        <g className="animate-wave-flow" style={{ animationDelay: '-5s' }}>
          <path
            d="M-100,260 C240,360 560,150 920,290 C1180,390 1340,240 1560,310"
            fill="none"
            stroke="url(#ribbonTurquoise)"
            strokeWidth="2"
          />
        </g>
      </motion.svg>

      {/* Lightweight floating dust particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle vignette for contrast & enterprise focus */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 45%, rgba(8, 11, 32, 0.68) 100%)',
        }}
      />
    </div>
  );
}
