import { useId, useState } from 'react';
import { BatteryCharging, Home, Sun, UtilityPole } from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type Zone = 'solar' | 'battery' | 'grid' | 'houses';

const ZONES = [
  { id: 'solar', label: 'Solar', icon: Sun, text: 'Rooftops turn daylight into power.' },
  { id: 'battery', label: 'Battery', icon: BatteryCharging, text: 'Spare sunshine is saved for later.' },
  { id: 'grid', label: 'Grid', icon: UtilityPole, text: 'The grid steps in when the city needs more.' },
  { id: 'houses', label: 'Buildings', icon: Home, text: 'Every home and tower has its own rhythm of demand.' },
] as const;

// Isometric projection: x runs down-right, y runs down-left, z is height.
const px = (x: number, y: number) => (x - y) * 24;
const py = (x: number, y: number, z = 0) => (x + y) * 14 - z * 26;
const pts = (...p: number[][]) => p.map(([x, y, z = 0]) => `${px(x, y)},${py(x, y, z)}`).join(' ');
const line = (...p: number[][]) => `M${p.map(([x, y]) => `${px(x, y)} ${py(x, y)}`).join(' L')}`;

// City blocks: [column, row, height, rooftop solar]. Taller towers sit at the back.
const BLOCKS: [number, number, number, boolean][] = [
  [0, 0, 2.6, true], [1, 0, 3.6, false], [2, 0, 2.9, true], [3, 0, 4.1, false], [4, 0, 2.4, true],
  [0, 1, 1.8, false], [1, 1, 2.3, true], [3, 1, 2.6, true], [4, 1, 3.1, false],
  [0, 2, 1.1, true], [1, 2, 1.5, false], [2, 2, 1.2, true], [3, 2, 1.7, false],
  [0, 3, 0.7, true], [2, 3, 0.8, true], [4, 3, 0.9, true],
];
const at = (i: number) => 0.4 + i * 2.1;
const PARK: [number, number] = [at(3) + 0.75, at(3) + 0.75];

// Power runs from the battery and the grid along the streets.
const STREETS_X = [2.2, 4.3, 6.4, 8.5];
const STREETS_Y = [2.2, 4.3, 6.4];
const W = 10.7;
const D = 8.6;
const BATTERY_FLOW = [line([8.9, 4.3], [0.2, 4.3]), line([8.5, 4.3], [8.5, 2.2], [0.2, 2.2])];
const GRID_FLOW = [line([3.2, 7.4], [4.3, 7.4], [4.3, 6.4], [10.5, 6.4]), line([4.3, 6.4], [4.3, 0.2])];

function Tower({
  col,
  row,
  h,
  solar,
  uid,
}: {
  col: number;
  row: number;
  h: number;
  solar: boolean;
  uid: string;
}) {
  const x = at(col);
  const y = at(row);
  const X = x + 1.5;
  const Y = y + 1.5;
  const floors = Array.from({ length: Math.floor((h - 0.2) / 0.42) }, (_, i) => 0.22 + i * 0.42);

  return (
    <g>
      <polygon points={pts([x, Y], [X, Y], [X, Y, h], [x, Y, h])} fill={`url(#${uid}-wall)`} />
      <polygon points={pts([X, y], [X, Y], [X, Y, h], [X, y, h])} fill="#061433" />
      <polygon points={pts([x, y, h], [X, y, h], [X, Y, h], [x, Y, h])} fill="#1C618B" stroke="#53F2B8" strokeWidth="0.8" />
      {floors.map((z, f) =>
        [0.18, 0.62, 1.06].map((o, i) => (
          <g key={`${z}-${o}`}>
            <polygon
              points={pts([x + o, Y, z], [x + o + 0.26, Y, z], [x + o + 0.26, Y, z + 0.2], [x + o, Y, z + 0.2])}
              fill="#FFE14D"
              opacity={(f * 3 + i + col) % 4 === 0 ? 0.16 : 0.94}
            />
            <polygon
              points={pts([X, y + o, z], [X, y + o + 0.26, z], [X, y + o + 0.26, z + 0.2], [X, y + o, z + 0.2])}
              fill="#53F2B8"
              opacity={(f + i * 2 + row) % 3 === 0 ? 0.14 : 0.68}
            />
          </g>
        ))
      )}
      {solar && (
        <g stroke="#0B2558">
          <polygon points={pts([x + 0.2, y + 0.2, h], [X - 0.2, y + 0.2, h], [X - 0.2, Y - 0.2, h], [x + 0.2, Y - 0.2, h])} fill={`url(#${uid}-panel)`} />
          <path d={line([x + 0.75, y + 0.2], [x + 0.75, Y - 0.2])} transform={`translate(0 ${-h * 26})`} />
          <path d={line([x + 0.2, y + 0.75], [X - 0.2, y + 0.75])} transform={`translate(0 ${-h * 26})`} />
        </g>
      )}
    </g>
  );
}

/**
 * Explorable twin of the neighborhood. Hover, focus or tap a source to highlight it.
 */
export function NeighborhoodIllustration({
  svgClassName = 'max-h-[44vh]',
  wrapperClassName = 'max-w-[640px]',
  showControls = true,
  forcedZone = null,
  dimOpacity = 0.2,
}: {
  svgClassName?: string;
  wrapperClassName?: string;
  showControls?: boolean;
  forcedZone?: Zone | null;
  dimOpacity?: number;
}) {
  const uid = useId();
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<Zone | null>(null);
  const [preview, setPreview] = useState<Zone | null>(null);
  const active = forcedZone ?? preview ?? selected;

  const dim = (...zones: Zone[]) => ({
    opacity: !active || zones.includes(active) ? 1 : dimOpacity,
    transition: 'opacity 320ms ease',
  });

  const activeText =
    ZONES.find((z) => z.id === active)?.text ??
    'Pick a source to see where it sits in the twin.';

  const flow = (paths: string[], color: string) =>
    paths.map((path) => (
      <g key={path}>
        <path d={path} stroke={color} strokeWidth="6" strokeOpacity="0.18" fill="none" />
        <path d={path} stroke={color} strokeWidth="1.8" fill="none" className="animate-dash-flow" />
        {!reduceMotion &&
          [0, 1.6].map((delay) => (
            <circle key={delay} r="3.2" fill={color} opacity="0">
              <animate attributeName="opacity" values="1;1" dur="3.2s" begin={`${delay}s`} repeatCount="indefinite" />
              <animateMotion path={path} dur="3.2s" begin={`${delay}s`} repeatCount="indefinite" />
            </circle>
          ))}
      </g>
    ));

  // Everything standing on the platform, drawn back to front.
  const coreX = px(at(2) + 0.75, at(1) + 0.75);
  const coreY = py(at(2) + 0.75, at(1) + 0.75);
  const objects = [
    ...BLOCKS.map(([col, row, h, solar]) => ({
      depth: at(col) + at(row),
      node: (
        <g key={`b${col}-${row}`} style={dim('houses', ...(solar ? (['solar'] as Zone[]) : []))}>
          <Tower col={col} row={row} h={h} solar={solar} uid={uid} />
        </g>
      ),
    })),
    {
      // The glowing twin core at the heart of the city.
      depth: at(2) + at(1),
      node: (
        <g key="core" transform={`translate(${coreX} ${coreY})`}>
          <path d="M-20 0 L-6 -168 L6 -168 L20 0 L0 12 Z" fill={`url(#${uid}-core)`} stroke="#D0FEFF" />
          <path d="M0 12 L0 -168" stroke="#D0FEFF" strokeOpacity="0.7" />
          {[-52, -100, -146].map((y, i) => (
            <ellipse key={y} cy={y} rx={30 - i * 6} ry={11 - i * 2} stroke="#53F2B8" strokeWidth="1.5" className="animate-pulse-node" />
          ))}
          <circle cy="-176" r="22" fill={`url(#${uid}-halo)`} />
          <circle cy="-176" r="5" fill="#D0FEFF" />
          {!reduceMotion &&
            [0, 1.5].map((delay) => (
              <ellipse key={delay} cy="-176" stroke="#53F2B8" opacity="0">
                <animate attributeName="rx" values="6;90" dur="3s" begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="ry" values="3;34" dur="3s" begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8;0" dur="3s" begin={`${delay}s`} repeatCount="indefinite" />
              </ellipse>
            ))}
        </g>
      ),
    },
    {
      depth: PARK[0] + PARK[1],
      node: (
        <g key="park" style={dim()}>
          {[[-18, 0], [0, -10], [16, 2], [-2, 10]].map(([dx, dy]) => (
            <g key={`${dx}${dy}`} transform={`translate(${px(...PARK) + dx} ${py(...PARK) + dy})`}>
              <path d="M0 0v-8" stroke="#1C618B" strokeWidth="2" />
              <circle cy="-13" r="7" fill="#2D90A7" />
              <circle cx="-2" cy="-15" r="3.5" fill="#53F2B8" opacity="0.85" />
            </g>
          ))}
        </g>
      ),
    },
    {
      depth: at(4) + at(2),
      node: (
        <g key="battery" style={dim('battery')}>
          <polygon points={pts([9, 5.8], [10.3, 5.8], [10.3, 5.8, 1.9], [9, 5.8, 1.9])} fill="#1C618B" />
          <polygon points={pts([10.3, 4.7], [10.3, 5.8], [10.3, 5.8, 1.9], [10.3, 4.7, 1.9])} fill="#0B2558" />
          <polygon points={pts([9, 4.7, 1.9], [10.3, 4.7, 1.9], [10.3, 5.8, 1.9], [9, 5.8, 1.9])} fill="#53F2B8" />
          {[0.3, 0.8, 1.3].map((z) => (
            <polygon key={z} points={pts([9.2, 5.8, z], [10.1, 5.8, z], [10.1, 5.8, z + 0.32], [9.2, 5.8, z + 0.32])} fill="#53F2B8" className="animate-pulse-node" />
          ))}
        </g>
      ),
    },
    {
      depth: at(1) + at(3),
      node: (
        <g key="grid" style={dim('grid')} stroke="#3FBFC0" strokeWidth="2" fill="none">
          <g transform={`translate(${px(3.2, 7.4)} ${py(3.2, 7.4)}) scale(0.62)`}>
            <path d="M-20 0 L0 -100 L20 0 M-13 -34 L13 -34 M-8 -60 L8 -60 M-26 -82 L26 -82 M-13 -34 L8 -60 M13 -34 L-8 -60 M-20 0 L13 -34 M20 0 L-13 -34" />
            <circle cy="-104" r="4" fill="#D0FEFF" className="animate-pulse-node" />
          </g>
        </g>
      ),
    },
  ].sort((a, b) => a.depth - b.depth);

  return (
    <div className={`relative mx-auto w-full select-none ${wrapperClassName}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full bg-gradient-to-tr from-[#1C618B]/45 via-[#3FBFC0]/24 to-[#FFE14D]/20 blur-3xl"
      />

      <svg
        viewBox="-222 -105 495 395"
        fill="none"
        className={`relative w-full ${svgClassName}`}
        role="img"
        aria-label="Digital twin of a city powered by solar, battery and grid"
      >
        <defs>
          <linearGradient id={`${uid}-ground`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0E3469" stopOpacity="0.95" />
            <stop offset="1" stopColor="#061638" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={`${uid}-roof`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2D90A7" />
            <stop offset="1" stopColor="#123E6E" />
          </linearGradient>
          <linearGradient id={`${uid}-panel`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#D0FEFF" />
            <stop offset="55%" stopColor="#53F2B8" />
            <stop offset="100%" stopColor="#3FBFC0" />
          </linearGradient>
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1C618B" />
            <stop offset="100%" stopColor="#0B2558" />
          </linearGradient>
          <linearGradient id={`${uid}-core`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D0FEFF" />
            <stop offset="50%" stopColor="#53F2B8" />
            <stop offset="100%" stopColor="#1C618B" stopOpacity="0.9" />
          </linearGradient>
          <radialGradient id={`${uid}-halo`}>
            <stop offset="0" stopColor="#D0FEFF" />
            <stop offset="0.45" stopColor="#53F2B8" stopOpacity="0.65" />
            <stop offset="1" stopColor="#3FBFC0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-sun`}>
            <stop offset="0" stopColor="#FFF7C2" stopOpacity="0.98" />
            <stop offset="0.45" stopColor="#FFE14D" stopOpacity="0.6" />
            <stop offset="1" stopColor="#FFE14D" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Platform slab, grid and streets */}
        <polygon points={pts([0, D], [W, D], [W, D, -0.55], [0, D, -0.55])} fill="#081C44" />
        <polygon points={pts([W, 0], [W, D], [W, D, -0.55], [W, 0, -0.55])} fill="#040D24" />
        <polygon points={pts([0, 0], [W, 0], [W, D], [0, D])} fill={`url(#${uid}-ground)`} stroke="#53F2B8" strokeWidth="1.5" />
        <g stroke="#030A1C" strokeWidth="7" strokeOpacity="0.9">
          {STREETS_X.map((x) => <path key={x} d={line([x, 0], [x, D])} />)}
          {STREETS_Y.map((y) => <path key={y} d={line([0, y], [W, y])} />)}
        </g>

        <g style={dim('battery', 'houses')}>{flow(BATTERY_FLOW, '#53F2B8')}</g>
        <g style={dim('grid', 'houses')}>{flow(GRID_FLOW, '#3FBFC0')}</g>

        {/* Sun / Neon Gold Solar Source */}
        <g style={dim('solar')}>
          <circle cx="-170" cy="-52" r="48" fill={`url(#${uid}-sun)`} />
          <circle cx="-170" cy="-52" r="17" fill="#FFE14D" />
        </g>

        {objects.map((o) => o.node)}
      </svg>

      {showControls && (
        <>
          <div className="relative mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ZONES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={selected === id}
                data-cursor="interactive"
                onClick={() => setSelected((prev) => (prev === id ? null : id))}
                onMouseEnter={() => setPreview(id)}
                onMouseLeave={() => setPreview(null)}
                onFocus={() => setPreview(id)}
                onBlur={() => setPreview(null)}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53F2B8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040D24] ${
                  active === id
                    ? 'border-[#53F2B8]/75 bg-[#53F2B8]/15 text-[#53F2B8] shadow-[0_0_20px_rgba(83,242,184,0.22)]'
                    : 'border-white/12 bg-[#0B2558]/75 text-[#F2FEFF]/75 hover:border-[#3FBFC0]/50 hover:bg-[#1C618B]/55 hover:text-[#F2FEFF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="mt-2 text-center text-xs text-[#D0FEFF]/70">
            {activeText}
          </p>
        </>
      )}
    </div>
  );
}
