import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

type Segment = [number, number, number, number, number, number];

function pushSeg(
  out: Segment[],
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number
) {
  out.push([x1, y1, z1, x2, y2, z2]);
}

function pushBox(
  out: Segment[],
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;

  // Bottom rectangle
  pushSeg(out, x0, y0, z0, x1, y0, z0);
  pushSeg(out, x1, y0, z0, x1, y0, z1);
  pushSeg(out, x1, y0, z1, x0, y0, z1);
  pushSeg(out, x0, y0, z1, x0, y0, z0);

  // Top rectangle
  pushSeg(out, x0, y1, z0, x1, y1, z0);
  pushSeg(out, x1, y1, z0, x1, y1, z1);
  pushSeg(out, x1, y1, z1, x0, y1, z1);
  pushSeg(out, x0, y1, z1, x0, y1, z0);

  // Verticals
  pushSeg(out, x0, y0, z0, x0, y1, z0);
  pushSeg(out, x1, y0, z0, x1, y1, z0);
  pushSeg(out, x1, y0, z1, x1, y1, z1);
  pushSeg(out, x0, y0, z1, x0, y1, z1);
}

function pushRing(
  out: Segment[],
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  steps: number,
  dashed = false
) {
  for (let i = 0; i < steps; i++) {
    if (dashed && i % 2 === 1) continue;
    const a0 = (i / steps) * Math.PI * 2;
    const a1 = ((i + 1) / steps) * Math.PI * 2;
    pushSeg(
      out,
      cx + Math.cos(a0) * radius,
      cy,
      cz + Math.sin(a0) * radius,
      cx + Math.cos(a1) * radius,
      cy,
      cz + Math.sin(a1) * radius
    );
  }
}

/** Scale 1 (10^0 m): Core robotic cell / smart inverter core inside factory */
function buildCellModel(): Segment[] {
  const segs: Segment[] = [];
  pushBox(segs, 0, 5.5, 0, 11, 11, 11);
  pushBox(segs, 0, 13.5, 0, 5.5, 5, 5.5);
  pushRing(segs, 0, 0.2, 0, 12, 24, false);
  pushRing(segs, 0, 8, 0, 9.5, 24, true);
  // Robotic gantry arms & busbars
  for (let k = 0; k < 4; k++) {
    const angle = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const x = Math.cos(angle) * 10;
    const z = Math.sin(angle) * 10;
    pushSeg(segs, x * 0.45, 11, z * 0.45, x, 16, z);
    pushSeg(segs, x, 16, z, x, 0, z);
  }
  return segs;
}

/** Scale 2 (10^2 m): Factory hall with pitched roof trusses, bays, workstations, and floor grid */
function buildFactoryModel(): Segment[] {
  const segs: Segment[] = [];

  // Main industrial hall envelope
  pushBox(segs, 0, 23, 0, 220, 46, 130);

  // Pitched sawtooth / truss roof ribs + ridge beam
  for (let i = -5; i <= 5; i++) {
    pushSeg(segs, i * 22, 46, -65, i * 22, 62, 0);
    pushSeg(segs, i * 22, 62, 0, i * 22, 46, 65);
  }
  pushSeg(segs, -110, 62, 0, 110, 62, 0);

  // Overhead crane / energy bus rails
  pushSeg(segs, -108, 36, -34, 108, 36, -34);
  pushSeg(segs, -108, 36, 34, 108, 36, 34);

  // Production bays & smart machinery cells inside hall
  for (let i = -4; i <= 4; i++) {
    for (let j = -2; j <= 2; j++) {
      if (i === 0 && j === 0) continue;
      pushBox(segs, i * 23, 6, j * 23, 13, 12, 13);
      if ((i + j) % 2 === 0) {
        pushBox(segs, i * 23, 16, j * 23, 4, 8, 4);
      }
    }
  }

  // Floor structural grid lines
  for (let i = -5; i <= 5; i++) {
    pushSeg(segs, i * 22, 0, -65, i * 22, 0, 65);
  }
  for (let j = -2; j <= 2; j++) {
    pushSeg(segs, -110, 0, j * 26, 110, 0, j * 26);
  }

  return segs;
}

/** Scale 3 (10^4 m): Urban microgrid & industrial district growing outward from the factory */
function buildDistrictModel(): Segment[] {
  const segs: Segment[] = [];

  // Deterministic pseudo-random generator so geometry never jitters
  let seed = 4219;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cells: Array<[number, number, number]> = [];
  for (let i = -6; i <= 6; i++) {
    for (let j = -6; j <= 6; j++) {
      if (Math.abs(i) <= 1 && Math.abs(j) <= 1) continue;
      cells.push([i, j, i * i + j * j]);
    }
  }
  cells.sort((a, b) => a[2] - b[2]);

  for (const [gx, gz, distSq] of cells) {
    const d = Math.sqrt(distSq);
    if (d > 6.6) continue;
    const h = 55 + rnd() * rnd() * 520 * Math.max(0.25, 1 - d / 8.5);
    const w = 68 + rnd() * 34;
    pushBox(segs, gx * 155, h / 2, gz * 155, w, h, w);
    if (h > 310) {
      pushBox(segs, gx * 155, h + 30, gz * 155, w * 0.42, 60, w * 0.42);
    }
  }

  pushRing(segs, 0, 0, 0, 1120, 72, false);
  pushRing(segs, 0, 0, 0, 1340, 64, true);

  return segs;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface TwinWireframeCanvasProps {
  /** Normalized scroll progress from 0 (Start) to 1 (Sign up) */
  scrollProgress: number;
  className?: string;
}

/**
 * Dual-pass 3D wireframe-to-build canvas inspired by digitaltwin.technology/#factory:
 * Pass 1 draws the glowing turquoise Digital Twin wireframe.
 * Pass 2 draws the physical structure segment-by-segment over the twin as camera zooms/orbits.
 */
export function TwinWireframeCanvas({
  scrollProgress,
  className = '',
}: TwinWireframeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(scrollProgress);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    progressRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSegs = buildCellModel();
    const factorySegs = buildFactoryModel();
    const districtSegs = buildDistrictModel();

    // Ambient star/node field
    const stars: Array<[number, number, number, number]> = Array.from(
      { length: 90 },
      (_, idx) => {
        const phi = idx * 2.39996;
        const r = 180 + (idx % 17) * 85;
        return [
          Math.cos(phi) * r,
          ((idx % 13) - 6) * 55,
          Math.sin(phi) * r,
          idx % 3 === 0 ? 1.8 : 1.1,
        ];
      }
    );

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;

    const handlePointerMove = (e: MouseEvent) => {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    let currentProgress = progressRef.current;
    let orbitAngle = 0.55;
    let animId = 0;

    const drawModel = (
      segs: Segment[],
      twinAlpha: number,
      realAlpha: number,
      buildFraction: number,
      camX: number,
      camY: number,
      camZ: number,
      cosY: number,
      sinY: number,
      cosX: number,
      sinX: number,
      fov: number,
      centerX: number,
      centerY: number,
      twinColor = '101, 232, 208'
    ) => {
      if (twinAlpha <= 0.01 && realAlpha <= 0.01) return;

      const project = (x: number, y: number, z: number): [number, number, number] | null => {
        const dx = x - camX;
        const dy = y - camY;
        const dz = z - camZ;

        // Yaw around Y
        const rx = dx * cosY - dz * sinY;
        const rz0 = dx * sinY + dz * cosY;

        // Pitch around X
        const ry = dy * cosX - rz0 * sinX;
        const rz = dy * sinX + rz0 * cosX;

        if (rz <= 4) return null;
        const scale = fov / rz;
        return [centerX + rx * scale, centerY - ry * scale, rz];
      };

      const projected: Array<[number, number, number, number] | null> = new Array(
        segs.length
      );

      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const p0 = project(s[0], s[1], s[2]);
        const p1 = project(s[3], s[4], s[5]);
        if (!p0 || !p1) {
          projected[i] = null;
        } else {
          projected[i] = [p0[0], p0[1], p1[0], p1[1]];
        }
      }

      // Pass 1: Glowing Digital Twin wireframe
      if (twinAlpha > 0.01) {
        ctx.beginPath();
        for (let i = 0; i < projected.length; i++) {
          const p = projected[i];
          if (!p) continue;
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(p[2], p[3]);
        }
        ctx.strokeStyle = `rgba(${twinColor}, ${twinAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }

      // Pass 2: Built world drawn segment-by-segment over the twin
      const builtCount = Math.floor(segs.length * Math.max(0, Math.min(1, buildFraction)));
      if (realAlpha > 0.01 && builtCount > 0) {
        ctx.beginPath();
        for (let i = 0; i < builtCount; i++) {
          const p = projected[i];
          if (!p) continue;
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(p[2], p[3]);
        }
        ctx.strokeStyle = `rgba(245, 245, 250, ${realAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.35;
        ctx.stroke();

        // Gold construction frontier highlight on the newest segments
        const frontierStart = Math.max(0, builtCount - 8);
        if (buildFraction < 0.99 && builtCount > frontierStart) {
          ctx.beginPath();
          for (let i = frontierStart; i < builtCount; i++) {
            const p = projected[i];
            if (!p) continue;
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(p[2], p[3]);
          }
          ctx.strokeStyle = `rgba(216, 184, 120, ${(realAlpha * 0.95).toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    };

    const renderFrame = () => {
      if (!document.hidden) {
        currentProgress += (progressRef.current - currentProgress) * 0.085;
        smoothPointerX += (pointerX - smoothPointerX) * 0.06;
        smoothPointerY += (pointerY - smoothPointerY) * 0.06;

        if (!prefersReducedMotion) {
          orbitAngle += 0.0028;
        }

        ctx.clearRect(0, 0, width, height);

        // Log-interpolated camera distance across Start -> Cell -> Factory -> District -> SignUp
        // Progress anchors: 0.00 (Start/Cell), 0.25 (Cell), 0.50 (Factory), 0.78 (District), 1.00 (SignUp overview)
        const logDist =
          Math.log(32) * (1 - smoothstep(0.05, 0.5, currentProgress)) +
          Math.log(290) *
            (smoothstep(0.05, 0.5, currentProgress) -
              smoothstep(0.54, 0.88, currentProgress)) +
          Math.log(1450) * smoothstep(0.54, 0.88, currentProgress);
        const dist = Math.exp(logDist);

        const yaw = orbitAngle + currentProgress * 1.15 + smoothPointerX * 0.14;
        const pitch = 0.28 + currentProgress * 0.12 - smoothPointerY * 0.08;

        const camYTarget =
          10 * (1 - smoothstep(0.15, 0.5, currentProgress)) +
          28 * smoothstep(0.15, 0.5, currentProgress) +
          90 * smoothstep(0.6, 0.92, currentProgress);

        const camX = -Math.sin(yaw) * Math.cos(pitch) * dist;
        const camY = camYTarget + Math.sin(pitch) * dist;
        const camZ = -Math.cos(yaw) * Math.cos(pitch) * dist;

        // Forward vector from camera to target (0, camYTarget * 0.4, 0)
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const cosX = Math.cos(pitch);
        const sinX = Math.sin(pitch);

        const fov = Math.min(width, height) * 1.15;
        // Shift focal center right on desktop so left editorial copy stays clear
        const centerX = width >= 1024 ? width * 0.64 : width * 0.5;
        const centerY = width >= 1024 ? height * 0.54 : height * 0.48;

        // Subtle ambient depth dust
        for (const [sx, sy, sz, size] of stars) {
          const dx = sx - camX * 0.12;
          const dy = sy - camY * 0.12;
          const dz = sz - camZ * 0.12;
          const rx = dx * cosY - dz * sinY;
          const rz0 = dx * sinY + dz * cosY;
          const ry = dy * cosX - rz0 * sinX;
          const rz = dy * sinX + rz0 * cosX + 420;
          if (rz <= 20) continue;
          const scale = fov / rz;
          const px = centerX + rx * scale;
          const py = centerY - ry * scale;
          ctx.fillStyle =
            size > 1.5
              ? 'rgba(101, 232, 208, 0.34)'
              : 'rgba(102, 85, 217, 0.28)';
          ctx.fillRect(px, py, size, size);
        }

        // Scale 1: Cell (focused near 0.0 -> 0.32)
        const cellVis = 1 - smoothstep(0.32, 0.52, currentProgress);
        const cellBuild = smoothstep(0.04, 0.26, currentProgress);
        drawModel(
          cellSegs,
          cellVis * (1 - 0.72 * cellBuild),
          cellVis * 0.92,
          cellBuild,
          camX,
          camY,
          camZ,
          cosY,
          sinY,
          cosX,
          sinX,
          fov,
          centerX,
          centerY
        );

        // Scale 2: Factory Twin (fades in around 0.18, fully built around 0.52, dims gently into district)
        const factoryIn = smoothstep(0.14, 0.34, currentProgress);
        const factoryOut = 1 - 0.55 * smoothstep(0.75, 0.98, currentProgress);
        const factoryVis = factoryIn * factoryOut;
        const factoryBuild = smoothstep(0.28, 0.56, currentProgress);
        drawModel(
          factorySegs,
          factoryVis * (1 - 0.72 * factoryBuild),
          factoryVis * 0.95,
          factoryBuild,
          camX,
          camY,
          camZ,
          cosY,
          sinY,
          cosX,
          sinX,
          fov,
          centerX,
          centerY
        );

        // Scale 3: Energy District (grows outward from factory around 0.54 -> 0.88)
        const districtVis = smoothstep(0.46, 0.68, currentProgress) * 0.62;
        const districtBuild = smoothstep(0.62, 0.92, currentProgress);
        drawModel(
          districtSegs,
          districtVis * (1 - 0.65 * districtBuild),
          districtVis * 0.85,
          districtBuild,
          camX,
          camY,
          camZ,
          cosY,
          sinY,
          cosX,
          sinX,
          fov,
          centerX,
          centerY,
          '102, 85, 217'
        );
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handlePointerMove);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 h-full w-full ${className}`}
    />
  );
}
