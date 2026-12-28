import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

type Point = [number, number, number]; // x, height, z

// One scene per page section: camera angle, camera height, distance, accent colour (RGB).
const SCENES = [
  { yaw: 0.6, h: 11, dist: 30, rgb: [101, 232, 208] }, // Start: night city
  { yaw: 1.2, h: 7, dist: 20, rgb: [216, 184, 120] }, // Foresee: forecast curve
  { yaw: 2.0, h: 17, dist: 18, rgb: [101, 232, 208] }, // Balance: energy routing
  { yaw: 2.8, h: 12, dist: 22, rgb: [169, 155, 255] }, // Ask: network graph
  { yaw: 3.6, h: 8, dist: 19, rgb: [255, 122, 110] }, // Imagine: heatwave
  { yaw: 4.4, h: 14, dist: 30, rgb: [255, 217, 138] }, // Join: dawn
];

const BUILDINGS = Array.from({ length: 49 }, (_, i) => ({
  x: ((i % 7) - 3) * 2.2,
  z: (Math.floor(i / 7) - 3) * 2.2,
  h: 0.6 + ((i * 37) % 11) * 0.22,
})).filter(({ x, z }, n) => n % 2 === 0 && Math.max(Math.abs(x), Math.abs(z)) > 3);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 3D city twin. `progress` (0 to 1) flies the camera through one scene per section. */
export function CityEnergyBackground({ progress = 0.25 }: { progress?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(progress);
  const redraw = useRef<() => void>(() => { });
  const still = useReducedMotion();

  useEffect(() => {
    target.current = progress;
    if (still) redraw.current();
  }, [progress, still]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let frame = 0;
    let shown = target.current;
    const mouse = { x: 0, y: 0 };

    const draw = (ms: number) => {
      const t = still ? 0 : ms / 1000;
      shown = still ? target.current : mix(shown, target.current, 0.06);

      const pos = shown * (SCENES.length - 1);
      const i = Math.min(SCENES.length - 2, Math.floor(pos));
      const k = pos - i;
      const a = SCENES[i];
      const b = SCENES[i + 1];
      const rgb = a.rgb.map((v, n) => Math.round(mix(v, b.rgb[n], k))).join(',');
      const tint = (alpha: number) => `rgba(${rgb},${alpha})`;
      /** How visible a scene's own layer is (0 to 1). */
      const layer = (n: number) => Math.max(0, 1 - Math.abs(pos - n));

      const W = window.innerWidth;
      const H = window.innerHeight;
      const yaw = mix(a.yaw, b.yaw, k) + mouse.x * 0.12;
      const h = mix(a.h, b.h, k) + mouse.y * 1.5;
      const dist = mix(a.dist, b.dist, k);
      const pitch = Math.atan(h / dist);
      const [s, c, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      const focal = Math.max(W, H) * 0.85;

      const project = ([x, y, z]: Point) => {
        const Z = x * s + z * c + dist;
        const depth = Z * cp - (y - h) * sp;
        const up = (y - h) * cp + Z * sp;
        return [W / 2 + ((x * c - z * s) * focal) / depth, H * 0.56 - (up * focal) / depth];
      };

      const path = (points: Point[]) => {
        ctx.beginPath();
        points.map(project).forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      };
      const face = (points: Point[], fill: string, edge: string) => {
        path(points);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = edge;
        ctx.stroke();
      };
      const line = (points: Point[], color: string, width = 1) => {
        path(points);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
        ctx.lineWidth = 1;
      };
      const dot = (p: Point, r: number, color: string) => {
        const [x, y] = project(p);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      };

      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#080B20');
      sky.addColorStop(0.55, tint(0.2));
      sky.addColorStop(1, '#080B20');
      ctx.fillStyle = '#080B20';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Ground grid with power pulses running along the streets
      for (let n = -4; n <= 3; n++) {
        const g = n * 2.2 + 1.1;
        line([[g, 0, -9], [g, 0, 9]], tint(0.18));
        line([[-9, 0, g], [9, 0, g]], tint(0.18));
        const run = ((t * (0.12 + layer(2) * 0.2) + n * 0.17 + 2) % 1) * 18 - 9;
        dot([g, 0, run], 2.5, tint(0.9));
        dot([run, 0, g], 2.5, tint(0.9));
      }

      // Buildings, far to near
      const camX = -dist * s;
      const camZ = -dist * c;
      // Faint behind the hero illustration, clearer once you scroll
      ctx.globalAlpha = mix(0.22, 0.7, Math.min(1, pos));
      [...BUILDINGS]
        .sort((m, n) => n.x * s + n.z * c - (m.x * s + m.z * c))
        .forEach(({ x, z, h: tall }) => {
          const x0 = x - 0.6, x1 = x + 0.6, z0 = z - 0.6, z1 = z + 0.6;
          const fx = camX > x ? x1 : x0;
          const fz = camZ > z ? z1 : z0;
          const heat = layer(4) * (0.5 + 0.5 * Math.sin(t * 2 + x + z));
          face([[fx, 0, z0], [fx, 0, z1], [fx, tall, z1], [fx, tall, z0]], '#17154A', tint(0.35));
          face([[x0, 0, fz], [x1, 0, fz], [x1, tall, fz], [x0, tall, fz]], '#24206A', tint(0.35));
          face([[x0, tall, z0], [x1, tall, z0], [x1, tall, z1], [x0, tall, z1]], '#342D86', tint(0.7));
          if (heat > 0) face([[x0, tall, z0], [x1, tall, z0], [x1, tall, z1], [x0, tall, z1]], tint(heat), tint(heat));
        });
      ctx.globalAlpha = 1;

      // Foresee: demand so far (solid) and predicted (dashed)
      if (layer(1) > 0) {
        const curve: Point[] = Array.from({ length: 41 }, (_, n) => [
          n * 0.4 - 8,
          6.5 + Math.sin(n * 0.35 + t) * 0.9 + Math.sin(n * 0.13) * 0.8,
          0,
        ]);
        ctx.globalAlpha = layer(1);
        line(curve.slice(0, 24), tint(1), 3);
        ctx.setLineDash([7, 7]);
        line(curve.slice(23), tint(1), 3);
        ctx.setLineDash([]);
        dot(curve[23], 6, '#fff');
        ctx.globalAlpha = 1;
      }

      // Balance and Ask: links from a central hub to rooftops
      const links = Math.max(layer(2), layer(3));
      if (links > 0) {
        const hub: Point = [0, 8, 0];
        ctx.globalAlpha = links;
        BUILDINGS.filter((_, n) => n % 3 === 0).forEach((bd, n) => {
          const roof: Point = [bd.x, bd.h, bd.z];
          line([hub, roof], tint(0.45));
          const run = (t * 0.4 + n * 0.13) % 1;
          dot([mix(0, bd.x, run), mix(8, bd.h, run), mix(0, bd.z, run)], 3, tint(1));
          dot(roof, 4, tint(1));
        });
        dot(hub, 9, '#fff');
        ctx.globalAlpha = 1;
      }
    };

    const loop = (ms: number) => {
      draw(ms);
      frame = requestAnimationFrame(loop);
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) draw(0);
    };
    const move = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
    };

    redraw.current = () => draw(0);
    resize();
    window.addEventListener('resize', resize);
    if (!still) {
      window.addEventListener('pointermove', move);
      frame = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
    };
  }, [still]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}