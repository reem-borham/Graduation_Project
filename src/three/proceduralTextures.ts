import * as THREE from 'three';

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function seededRandom(seedStart: number) {
  let seed = seedStart;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function makeTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

/** Lush, rich-contrast realistic lawn grass PBR with subtle mowing bands & deep chlorophyll blades */
export function createRealisticGrassPBR(): PBRMapSet {
  const map = makeTex(
    512,
    (ctx, s) => {
      const rnd = seededRandom(4211);
      ctx.fillStyle = '#2d5724';
      ctx.fillRect(0, 0, s, s);

      // Subtle architectural lawn mowing stripes for authentic manicured neighborhood depth
      for (let strip = 0; strip < 4; strip++) {
        ctx.fillStyle = strip % 2 === 0 ? 'rgba(82, 136, 48, 0.16)' : 'rgba(18, 42, 16, 0.14)';
        ctx.fillRect(strip * (s / 4), 0, s / 4, s);
      }

      // Natural organic meadow variation clouds
      for (let i = 0; i < 75; i++) {
        const x = rnd() * s;
        const y = rnd() * s;
        const r = 20 + rnd() * 62;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        const warm = rnd() > 0.5;
        g.addColorStop(0, warm ? 'rgba(76, 126, 46, 0.28)' : 'rgba(22, 52, 20, 0.28)');
        g.addColorStop(1, 'rgba(45, 87, 36, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Dense crisp grass blades with dark soil shadow roots & sunlit leaf tips
      for (let i = 0; i < 24000; i++) {
        const x = rnd() * s;
        const y = rnd() * s;
        const t = rnd();
        ctx.strokeStyle =
          t > 0.82
            ? 'rgba(110, 158, 56, 0.78)'
            : t > 0.45
            ? 'rgba(54, 102, 38, 0.82)'
            : t > 0.15
            ? 'rgba(30, 62, 22, 0.86)'
            : 'rgba(18, 36, 14, 0.82)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rnd() - 0.5) * 3.5, y - 3 - rnd() * 6);
        ctx.stroke();
      }
    },
    28,
    28,
    true
  );

  const bumpMap = makeTex(
    256,
    (ctx, s) => {
      const rnd = seededRandom(4219);
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 14000; i++) {
        const v = Math.floor(40 + rnd() * 190);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * s, rnd() * s, 1.5, 3.5);
      }
    },
    28,
    28,
    false
  );

  return { map, bumpMap };
}

/** Dense manicured English boxwood hedge foliage PBR (eliminates flat green boxes!) */
export function createBoxwoodHedgePBR(): PBRMapSet {
  const drawHedge = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    const rnd = seededRandom(5107);
    ctx.fillStyle = isBump ? '#222222' : '#183316';
    ctx.fillRect(0, 0, s, s);

    // Thousands of tightly layered tiny glossy boxwood leaves
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      const rx = 5 + rnd() * 7;
      const ry = 3 + rnd() * 4.5;
      const rot = rnd() * Math.PI;
      const shade = rnd();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      if (isBump) {
        const v = Math.floor(90 + shade * 155);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
      } else {
        ctx.fillStyle =
          shade > 0.78
            ? '#4d823b'
            : shade > 0.45
            ? '#356629'
            : shade > 0.2
            ? '#234a1c'
            : '#173313';
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const map = makeTex(256, (ctx, s) => drawHedge(ctx, s, false), 4, 1.5, true);
  const bumpMap = makeTex(256, (ctx, s) => drawHedge(ctx, s, true), 4, 1.5, false);
  return { map, bumpMap };
}

/** Crisp 3D grass tuft sprite texture (for instanced lawn depth) */
export function createGrassTuftTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const rnd = seededRandom(3347);
  ctx.clearRect(0, 0, 128, 128);

  for (let i = 0; i < 18; i++) {
    const bx = 24 + rnd() * 80;
    const h = 44 + rnd() * 72;
    const bend = (rnd() - 0.5) * 34;
    const g = ctx.createLinearGradient(bx, 128, bx + bend, 128 - h);
    g.addColorStop(0, '#1c3b17');
    g.addColorStop(0.55, '#3b6e2d');
    g.addColorStop(1, '#6fa344');
    ctx.strokeStyle = g;
    ctx.lineWidth = 3 + rnd() * 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, 128);
    ctx.quadraticCurveTo(bx + bend * 0.4, 128 - h * 0.55, bx + bend, 128 - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic weathered architectural asphalt with aggregate & subtle tire wear tracks */
export function createRealisticAsphaltPBR(repeatX = 20, repeatY = 2): PBRMapSet {
  const map = makeTex(
    512,
    (ctx, s) => {
      const rnd = seededRandom(8831);
      ctx.fillStyle = '#2d3239';
      ctx.fillRect(0, 0, s, s);

      // Subtle tire wear lanes
      for (const laneY of [s * 0.28, s * 0.72]) {
        const grad = ctx.createLinearGradient(0, laneY - 38, 0, laneY + 38);
        grad.addColorStop(0, 'rgba(20,23,28,0)');
        grad.addColorStop(0.5, 'rgba(18,21,26,0.34)');
        grad.addColorStop(1, 'rgba(20,23,28,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, laneY - 38, s, 76);
      }

      // Fine mineral aggregate speckles
      for (let i = 0; i < 24000; i++) {
        const v = Math.floor(32 + rnd() * 44);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(rnd() * s, rnd() * s, 1.5, 1.5);
      }
      // Lighter crushed quartz flecks
      for (let i = 0; i < 1600; i++) {
        const v = Math.floor(90 + rnd() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v + 4},0.45)`;
        ctx.fillRect(rnd() * s, rnd() * s, 1.2, 1.2);
      }
    },
    repeatX,
    repeatY,
    true
  );

  const bumpMap = makeTex(
    256,
    (ctx, s) => {
      const rnd = seededRandom(8837);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 12000; i++) {
        const v = Math.floor(70 + rnd() * 120);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * s, rnd() * s, 1.5, 1.5);
      }
    },
    repeatX,
    repeatY,
    false
  );

  return { map, bumpMap };
}

/** Travertine / Limestone courtyard paving stones with beveled grout joints */
export function createRealisticPaverPBR(repeatX = 5, repeatY = 5): PBRMapSet {
  const drawPavers = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    const rnd = seededRandom(1913);
    ctx.fillStyle = isBump ? '#3a3a3a' : '#9c9488';
    ctx.fillRect(0, 0, s, s);

    const rows = 8;
    const cols = 4;
    const rowH = s / rows;
    const colW = s / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : colW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const tone = rnd();
        if (isBump) {
          const v = Math.floor(175 + tone * 50);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
        } else {
          const baseR = Math.floor(194 + tone * 24);
          const baseG = Math.floor(185 + tone * 22);
          const baseB = Math.floor(168 + tone * 20);
          ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        }
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        // Subtle stone speckle
        for (let k = 0; k < 28; k++) {
          const d = rnd() > 0.5 ? 12 : -12;
          ctx.fillStyle = isBump
            ? `rgba(128,128,128,0.18)`
            : d > 0
            ? 'rgba(255,250,240,0.14)'
            : 'rgba(90,82,70,0.12)';
          ctx.fillRect(x + 3 + rnd() * (colW - 6), y + 3 + rnd() * (rowH - 6), 3, 2);
        }
      }
    }
  };

  const map = makeTex(512, (ctx, s) => drawPavers(ctx, s, false), repeatX, repeatY, true);
  const bumpMap = makeTex(512, (ctx, s) => drawPavers(ctx, s, true), repeatX, repeatY, false);
  return { map, bumpMap };
}

/** Clapboard horizontal timber siding with shadow reveals and painted wood grain */
export function createClapboardSidingPBR(baseHex: string): PBRMapSet {
  const map = makeTex(
    512,
    (ctx, s) => {
      const rnd = seededRandom(5501);
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, s, s);
      const planks = 14;
      const ph = s / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        // Soft plank bevel gradient (bright top catch, darker underside shadow)
        const g = ctx.createLinearGradient(0, y, 0, y + ph);
        g.addColorStop(0, 'rgba(255,255,255,0.08)');
        g.addColorStop(0.78, 'rgba(0,0,0,0)');
        g.addColorStop(0.92, 'rgba(0,0,0,0.14)');
        g.addColorStop(1, 'rgba(0,0,0,0.28)');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, s, ph);

        // Fine subtle grain streaks
        for (let k = 0; k < 18; k++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
          ctx.fillRect(0, y + rnd() * ph, s, 1);
        }
      }
    },
    2,
    1.5,
    true
  );

  const bumpMap = makeTex(
    512,
    (ctx, s) => {
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(0, 0, s, s);
      const planks = 14;
      const ph = s / planks;
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        const g = ctx.createLinearGradient(0, y, 0, y + ph);
        g.addColorStop(0, '#909090');
        g.addColorStop(0.86, '#f0f0f0');
        g.addColorStop(0.94, '#303030');
        g.addColorStop(1, '#202020');
        ctx.fillStyle = g;
        ctx.fillRect(0, y, s, ph);
      }
    },
    2,
    1.5,
    false
  );

  return { map, bumpMap };
}

/** Architectural dimensional roof shingles with realistic staggered tabs & granule grit */
export function createShingleRoofPBR(baseRgb: [number, number, number]): PBRMapSet {
  const drawRoof = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    const rnd = seededRandom(7331);
    ctx.fillStyle = isBump ? '#404040' : `rgb(${baseRgb[0] - 18},${baseRgb[1] - 18},${baseRgb[2] - 18})`;
    ctx.fillRect(0, 0, s, s);

    const rows = 16;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      let x = -((r % 3) * 28);
      while (x < s) {
        const tabW = 34 + Math.floor(rnd() * 34);
        const delta = Math.floor((rnd() - 0.5) * 24);
        if (isBump) {
          const v = 165 + Math.floor(rnd() * 65);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
        } else {
          ctx.fillStyle = `rgb(${Math.max(18, baseRgb[0] + delta)},${Math.max(18, baseRgb[1] + delta)},${Math.max(18, baseRgb[2] + delta)})`;
        }
        ctx.fillRect(x + 1, y, tabW - 2, rowH - 3);
        // Bottom lap shadow
        ctx.fillStyle = isBump ? '#222222' : 'rgba(0,0,0,0.38)';
        ctx.fillRect(x, y + rowH - 3, tabW, 3);
        x += tabW;
      }
    }
    // Mineral granule grit
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(rnd() * s, rnd() * s, 1.5, 1.5);
    }
  };

  const map = makeTex(512, (ctx, s) => drawRoof(ctx, s, false), 3.5, 3, true);
  const bumpMap = makeTex(512, (ctx, s) => drawRoof(ctx, s, true), 3.5, 3, false);
  return { map, bumpMap };
}

/** Stacked natural ashlar stone masonry (foundations, chimneys, planters) */
export function createStoneMasonryPBR(repeatX = 2, repeatY = 2): PBRMapSet {
  const drawStone = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    const rnd = seededRandom(6197);
    ctx.fillStyle = isBump ? '#282828' : '#706a62';
    ctx.fillRect(0, 0, s, s);

    const rows = 10;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = -((r % 2) * 32);
      const y = r * rowH;
      while (x < s) {
        const w = 48 + Math.floor(rnd() * 54);
        const tone = rnd();
        if (isBump) {
          const v = Math.floor(165 + tone * 75);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
        } else {
          const rr = Math.floor(124 + tone * 46);
          const gg = Math.floor(118 + tone * 42);
          const bb = Math.floor(108 + tone * 38);
          ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        }
        ctx.fillRect(x + 2, y + 2, w - 4, rowH - 4);
        x += w;
      }
    }
  };

  const map = makeTex(512, (ctx, s) => drawStone(ctx, s, false), repeatX, repeatY, true);
  const bumpMap = makeTex(512, (ctx, s) => drawStone(ctx, s, true), repeatX, repeatY, false);
  return { map, bumpMap };
}

/** Warm natural cedar wood deck / bench planks */
export function createCedarWoodPBR(repeatX = 2, repeatY = 2): PBRMapSet {
  const map = makeTex(
    512,
    (ctx, s) => {
      const rnd = seededRandom(3119);
      ctx.fillStyle = '#99623e';
      ctx.fillRect(0, 0, s, s);
      const boards = 8;
      const bh = s / boards;
      for (let i = 0; i < boards; i++) {
        const y = i * bh;
        const shift = (rnd() - 0.5) * 22;
        ctx.fillStyle = `rgb(${150 + shift},${98 + shift * 0.65},${62 + shift * 0.45})`;
        ctx.fillRect(0, y + 1, s, bh - 2);
        // Wood grain lines
        for (let k = 0; k < 24; k++) {
          ctx.fillStyle = rnd() > 0.5 ? 'rgba(65,32,14,0.14)' : 'rgba(230,175,130,0.09)';
          ctx.fillRect(0, y + 2 + rnd() * (bh - 4), s, 1 + rnd() * 1.5);
        }
        ctx.fillStyle = 'rgba(35,18,8,0.45)';
        ctx.fillRect(0, y + bh - 2, s, 2);
      }
    },
    repeatX,
    repeatY,
    true
  );

  const bumpMap = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, s, s);
      const boards = 8;
      const bh = s / boards;
      for (let i = 0; i < boards; i++) {
        ctx.fillStyle = '#303030';
        ctx.fillRect(0, (i + 1) * bh - 2, s, 2);
      }
    },
    repeatX,
    repeatY,
    false
  );

  return { map, bumpMap };
}

/** High-detail Monocrystalline Solar Photovoltaic Array texture */
export function createPhotovoltaicPBR(): PBRMapSet {
  const map = makeTex(
    512,
    (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, s, s);
      grad.addColorStop(0, '#07142b');
      grad.addColorStop(0.45, '#0d254c');
      grad.addColorStop(1, '#081a38');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);

      const cols = 6;
      const rows = 4;
      const cw = s / cols;
      const ch = s / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cw;
          const y = r * ch;
          // Slight crystal reflectance variation per wafer
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(24, 62, 122, 0.25)' : 'rgba(10, 32, 68, 0.2)';
          ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);

          // Chamfered white monocrystalline diamond corners
          ctx.fillStyle = '#cfdbe6';
          ctx.beginPath();
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x + 5, y);
          ctx.lineTo(x, y + 5);
          ctx.lineTo(x - 5, y);
          ctx.closePath();
          ctx.fill();

          // Fine horizontal micro-fingers
          ctx.strokeStyle = 'rgba(180, 210, 235, 0.18)';
          ctx.lineWidth = 0.8;
          for (let fy = y + 8; fy < y + ch - 4; fy += 8) {
            ctx.beginPath();
            ctx.moveTo(x + 2, fy);
            ctx.lineTo(x + cw - 2, fy);
            ctx.stroke();
          }

          // Vertical silver busbars
          ctx.strokeStyle = 'rgba(205, 226, 244, 0.42)';
          ctx.lineWidth = 1.4;
          for (const bx of [x + cw * 0.25, x + cw * 0.75]) {
            ctx.beginPath();
            ctx.moveTo(bx, y + 2);
            ctx.lineTo(bx, y + ch - 2);
            ctx.stroke();
          }
        }
      }

      // Crisp cell grid borders
      ctx.strokeStyle = '#b9cbd9';
      ctx.lineWidth = 2.2;
      for (let c = 0; c <= cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, s);
        ctx.stroke();
      }
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * ch);
        ctx.lineTo(s, r * ch);
        ctx.stroke();
      }
    },
    1,
    1,
    true
  );

  const bumpMap = makeTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#505050';
      ctx.lineWidth = 2;
      for (let c = 0; c <= 6; c++) {
        ctx.beginPath();
        ctx.moveTo((c * s) / 6, 0);
        ctx.lineTo((c * s) / 6, s);
        ctx.stroke();
      }
      for (let r = 0; r <= 4; r++) {
        ctx.beginPath();
        ctx.moveTo(0, (r * s) / 4);
        ctx.lineTo(s, (r * s) / 4);
        ctx.stroke();
      }
    },
    1,
    1,
    false
  );

  return { map, bumpMap };
}

/** Alpha-cutout organic botanical leaf cluster texture (eliminates blocky/sphere trees!) */
export function createLeafClusterTexture(
  palette: [string, string, string],
  seedVal = 101
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rnd = seededRandom(seedVal);

  ctx.clearRect(0, 0, 256, 256);

  // Draw ~95 overlapping oval/pointed leaves clustered naturally around center
  for (let i = 0; i < 96; i++) {
    const angle = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * 86;
    const cx = 128 + Math.cos(angle) * dist;
    const cy = 128 + Math.sin(angle) * dist;
    const rx = 14 + rnd() * 14;
    const ry = 7 + rnd() * 7;
    const rot = angle + (rnd() - 0.5) * 1.1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Subtle sunlit top vs shaded bottom color gradient inside the cluster
    const colorIdx = cy < 110 ? 0 : cy < 155 ? 1 : 2;
    ctx.fillStyle = palette[colorIdx];
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fine leaf midrib highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.7, 0);
    ctx.lineTo(rx * 0.7, 0);
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Soft radial ground contact shadow texture (grounds cars, benches, trees & buildings) */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(8, 12, 18, 0.55)');
  g.addColorStop(0.55, 'rgba(8, 12, 18, 0.24)');
  g.addColorStop(1, 'rgba(8, 12, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic deeply furrowed natural tree bark PBR (albedo + bump) */
export function createRealisticBarkPBR(): PBRMapSet {
  const drawBark = (ctx: CanvasRenderingContext2D, s: number, isBump: boolean) => {
    const rnd = seededRandom(7741);
    ctx.fillStyle = isBump ? '#505050' : '#4a382b';
    ctx.fillRect(0, 0, s, s);

    // Vertical bark ridges & dark fissures
    for (let i = 0; i < 160; i++) {
      const x = rnd() * s;
      const w = 3 + rnd() * 10;
      const ridge = rnd() > 0.38;
      if (isBump) {
        const v = ridge ? Math.floor(155 + rnd() * 85) : Math.floor(25 + rnd() * 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
      } else {
        const r = ridge ? Math.floor(78 + rnd() * 34) : Math.floor(38 + rnd() * 22);
        const g = ridge ? Math.floor(60 + rnd() * 26) : Math.floor(28 + rnd() * 16);
        const b = ridge ? Math.floor(46 + rnd() * 20) : Math.floor(22 + rnd() * 12);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
      }
      ctx.beginPath();
      ctx.moveTo(x, 0);
      let cx = x;
      for (let y = 0; y <= s; y += 32) {
        cx += (rnd() - 0.5) * 6;
        ctx.lineTo(cx, y);
      }
      ctx.lineWidth = w;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke();
    }

    // Subtle lichen / moss flecks on sunlit bark
    if (!isBump) {
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = 'rgba(110, 126, 86, 0.16)';
        ctx.beginPath();
        ctx.ellipse(rnd() * s, rnd() * s, 4 + rnd() * 8, 2 + rnd() * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const map = makeTex(256, (ctx, s) => drawBark(ctx, s, false), 2, 3, true);
  const bumpMap = makeTex(256, (ctx, s) => drawBark(ctx, s, true), 2, 3, false);
  return { map, bumpMap };
}

/** High-resolution 512px irregular leafy botanical branch spray (no circular blob outline!) */
export function createRichLeafSprayTexture(
  palette: [string, string, string, string],
  seedVal = 303,
  isConifer = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const rnd = seededRandom(seedVal);
  ctx.clearRect(0, 0, 512, 512);

  // Subtle dark woody twigs radiating from center
  ctx.strokeStyle = 'rgba(62, 44, 30, 0.72)';
  for (let t = 0; t < 7; t++) {
    const a = (t / 7) * Math.PI * 2 + (rnd() - 0.5) * 0.4;
    const len = 120 + rnd() * 65;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.quadraticCurveTo(
      256 + Math.cos(a + 0.25) * len * 0.55,
      256 + Math.sin(a + 0.25) * len * 0.55,
      256 + Math.cos(a) * len,
      256 + Math.sin(a) * len
    );
    ctx.stroke();
  }

  if (isConifer) {
    // Hundreds of radiating crisp conifer pine needle fans
    for (let b = 0; b < 34; b++) {
      const ba = rnd() * Math.PI * 2;
      const bd = 18 + Math.sqrt(rnd()) * 165;
      const bx = 256 + Math.cos(ba) * bd;
      const by = 256 + Math.sin(ba) * bd;
      for (let n = 0; n < 18; n++) {
        const na = ba + (rnd() - 0.5) * 1.9;
        const nLen = 22 + rnd() * 28;
        ctx.strokeStyle = palette[Math.floor(rnd() * palette.length)];
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(na) * nLen, by + Math.sin(na) * nLen);
        ctx.stroke();
      }
    }
  } else {
    // Irregular organic clusters of pointed broadleaves along twigs
    const subCenters: [number, number][] = [];
    for (let c = 0; c < 9; c++) {
      const a = (c / 9) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      const d = c === 0 ? 0 : 75 + rnd() * 88;
      subCenters.push([256 + Math.cos(a) * d, 256 + Math.sin(a) * d]);
    }

    for (let i = 0; i < 230; i++) {
      const [scx, scy] = subCenters[i % subCenters.length];
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * 78;
      const lx = scx + Math.cos(a) * d;
      const ly = scy + Math.sin(a) * d;
      const len = 18 + rnd() * 22;
      const wid = 8 + rnd() * 11;
      const rot = a + (rnd() - 0.5) * 1.3;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);

      // Sunlit upper leaves vs deeper shaded underside leaves
      const cIdx = ly < 190 ? 0 : ly < 270 ? 1 : ly < 340 ? 2 : 3;
      ctx.fillStyle = palette[cIdx];
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.quadraticCurveTo(0, -wid, len * 0.55, 0);
      ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      // Delicate sunlit leaf vein
      ctx.strokeStyle = 'rgba(255, 255, 240, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-len * 0.42, 0);
      ctx.lineTo(len * 0.42, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Realistic Battery HMI Telemetry Display Texture */
export function createBatteryScreenTexture(unitLabel: string, socPct: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#071732';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#3fbfc0';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 180);

  ctx.fillStyle = '#d0feff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(unitLabel, 20, 38);

  ctx.fillStyle = '#53f2b8';
  ctx.font = 'bold 46px monospace';
  ctx.fillText(`${socPct}%`, 20, 96);

  // SoC Charge Bar
  ctx.fillStyle = '#12315a';
  ctx.fillRect(20, 114, 216, 22);
  ctx.fillStyle = '#53f2b8';
  ctx.fillRect(22, 116, Math.round(212 * (socPct / 100)), 18);

  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 17px monospace';
  ctx.fillText('400V DC  +3.7 kW', 20, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp High-Voltage Warning Placard Texture for Switchgear / Transformer */
export function createHazardPlacardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#14181f';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 144);

  // Black header bar
  ctx.fillStyle = '#14181f';
  ctx.fillRect(14, 14, 228, 38);
  ctx.fillStyle = '#f2c94c';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('CAUTION 400V', 36, 42);

  // Lightning triangle
  ctx.beginPath();
  ctx.moveTo(128, 62);
  ctx.lineTo(164, 134);
  ctx.lineTo(92, 134);
  ctx.closePath();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#14181f';
  ctx.stroke();

  ctx.fillStyle = '#14181f';
  ctx.beginPath();
  ctx.moveTo(132, 78);
  ctx.lineTo(116, 108);
  ctx.lineTo(129, 108);
  ctx.lineTo(123, 128);
  ctx.lineTo(142, 98);
  ctx.lineTo(129, 98);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft feathery painterly cloud card texture (no low-poly rock clouds!) */
export function createCloudWispTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rnd = seededRandom(9923);
  ctx.clearRect(0, 0, 512, 256);

  for (let i = 0; i < 34; i++) {
    const x = 90 + rnd() * 330;
    const y = 75 + rnd() * 105;
    const r = 38 + rnd() * 64;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

