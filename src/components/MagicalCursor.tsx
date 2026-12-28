import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input[type="checkbox"], label[data-interactive="true"], [data-cursor="interactive"]';
const TEXT_INPUT_SELECTOR = 'input:not([type="checkbox"]), textarea, select';

export function MagicalCursor() {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const updateEnabled = () => {
      setIsEnabled(pointerQuery.matches && !prefersReducedMotion);
    };

    updateEnabled();
    pointerQuery.addEventListener('change', updateEnabled);
    return () => pointerQuery.removeEventListener('change', updateEnabled);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!isEnabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const state = {
      targetX: -200,
      targetY: -200,
      orbX: -200,
      orbY: -200,
      visible: false,
      hoverInteractive: false,
      hoverInput: false,
      hoverIntensity: 0,
      lastSpawnX: -200,
      lastSpawnY: -200,
    };

    const trail: TrailPoint[] = [];
    const particles: TrailParticle[] = [];
    const ripples: ClickRipple[] = [];

    const spawnParticle = (x: number, y: number, speed = 0.6) => {
      if (particles.length > 48) particles.shift();
      const roll = Math.random();
      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed - 0.15,
        life: 0,
        maxLife: 24 + Math.random() * 18,
        size: 1.2 + Math.random() * 1.8,
        color: roll > 0.65 ? '255, 225, 77' : roll > 0.3 ? '83, 242, 184' : '63, 191, 192',
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      state.targetX = e.clientX;
      state.targetY = e.clientY;
      if (!state.visible) {
        state.orbX = e.clientX;
        state.orbY = e.clientY;
        state.visible = true;
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        state.hoverInteractive = Boolean(target.closest(INTERACTIVE_SELECTOR));
        state.hoverInput = Boolean(target.closest(TEXT_INPUT_SELECTOR));
      } else {
        state.hoverInteractive = false;
        state.hoverInput = false;
      }

      const dx = e.clientX - state.lastSpawnX;
      const dy = e.clientY - state.lastSpawnY;
      if (dx * dx + dy * dy > 160) {
        state.lastSpawnX = e.clientX;
        state.lastSpawnY = e.clientY;
        spawnParticle(e.clientX, e.clientY, 0.75);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        maxRadius: 46,
        alpha: 0.7,
      });

      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
        const velocity = 1.2 + Math.random() * 1.4;
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: 0,
          maxLife: 22 + Math.random() * 10,
          size: 1.5 + Math.random() * 1.5,
          color: i % 2 === 0 ? '255, 225, 77' : '83, 242, 184',
        });
      }
    };

    const handleMouseLeave = () => {
      state.visible = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    let animationId = 0;
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (state.visible) {
        state.orbX += (state.targetX - state.orbX) * 0.24;
        state.orbY += (state.targetY - state.orbY) * 0.24;

        const targetIntensity = state.hoverInteractive
          ? 1
          : state.hoverInput
          ? 0.25
          : 0.45;
        state.hoverIntensity += (targetIntensity - state.hoverIntensity) * 0.14;

        trail.push({ x: state.orbX, y: state.orbY, alpha: 0.48 });
        if (trail.length > 14) trail.shift();
      } else if (trail.length > 0) {
        trail.shift();
      }

      // Soft Aventurine / Blue Lemonade light trail
      if (trail.length > 2) {
        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const progress = i / trail.length;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(83, 242, 184, ${(progress * 0.3).toFixed(3)})`
              : `rgba(63, 191, 192, ${(progress * 0.34).toFixed(3)})`;
          ctx.lineWidth = 1.5 + progress * 3.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      // Fading particles behind cursor
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;

        const ratio = 1 - p.life / p.maxLife;
        if (ratio <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * ratio, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${(ratio * 0.65).toFixed(3)})`;
        ctx.fill();
      }

      // Click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.16;
        r.alpha *= 0.9;

        if (r.alpha < 0.02) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(83, 242, 184, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius * 0.68, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 225, 77, ${(r.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Glowing cursor orb
      if (state.visible) {
        const haloRadius = 18 + state.hoverIntensity * 18;
        const grad = ctx.createRadialGradient(
          state.orbX,
          state.orbY,
          1,
          state.orbX,
          state.orbY,
          haloRadius
        );
        const haloAlpha = 0.22 + state.hoverIntensity * 0.24;
        grad.addColorStop(0, `rgba(83, 242, 184, ${(haloAlpha + 0.2).toFixed(3)})`);
        grad.addColorStop(0.45, `rgba(63, 191, 192, ${haloAlpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(45, 144, 167, 0)');

        ctx.beginPath();
        ctx.arc(state.orbX, state.orbY, haloRadius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        const coreRadius = state.hoverInput ? 2.5 : 3.5 + state.hoverIntensity * 2;
        ctx.beginPath();
        ctx.arc(state.orbX, state.orbY, coreRadius, 0, Math.PI * 2);
        ctx.fillStyle = state.hoverInteractive
          ? 'rgba(83, 242, 184, 0.95)'
          : 'rgba(208, 254, 255, 0.85)';
        ctx.fill();
      }

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isEnabled]);

  if (!isEnabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
    />
  );
}
