import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  buildIsolatedHouseViewer,
  type IsolatedHouseController,
} from '../three/buildIsolatedHouseViewer';
import type {
  HistoricalDataPoint,
  HouseDetailedReading,
} from '../services/houseMonitoringService';
import type { HouseSnapshot, IncidentAlert } from '../data/operatorTwinData';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { CircuitRevealText } from './CircuitRevealText';

interface HouseDetailSidePanelProps {
  reading: HouseDetailedReading;
  onClose: () => void;
  onPrevHouse: () => void;
  onNextHouse: () => void;
  onFocusOnMap: () => void;
}

type HistoryRange = '24h' | '7d' | '30d';

const STATUS_PILL: Record<HouseSnapshot['status'], { dot: string; wrap: string; label: string }> = {
  Exporting: {
    dot: 'bg-[#53F2B8]',
    wrap: 'border-[#53F2B8]/45 bg-[#53F2B8]/15 text-[#53F2B8]',
    label: 'Exporting Solar',
  },
  Balanced: {
    dot: 'bg-[#3FBFC0]',
    wrap: 'border-[#3FBFC0]/45 bg-[#3FBFC0]/15 text-[#D0FEFF]',
    label: 'Grid Balanced',
  },
  'High Load': {
    dot: 'bg-[#FFE14D]',
    wrap: 'border-[#FFE14D]/45 bg-[#FFE14D]/15 text-[#FFE14D]',
    label: 'High Load Active',
  },
  Alert: {
    dot: 'bg-rose-400',
    wrap: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
    label: 'Peak Load Alert',
  },
};

const ALERT_STYLES: Record<
  IncidentAlert['severity'],
  { border: string; bg: string; badge: string; iconColor: string; label: string; Icon: typeof ShieldAlert }
> = {
  critical: {
    border: 'border-rose-400/55',
    bg: 'bg-rose-500/14',
    badge: 'border-rose-400/50 bg-rose-500/25 text-rose-200',
    iconColor: 'text-rose-300',
    label: 'Critical',
    Icon: ShieldAlert,
  },
  warning: {
    border: 'border-[#FFE14D]/50',
    bg: 'bg-[#FFE14D]/10',
    badge: 'border-[#FFE14D]/50 bg-[#FFE14D]/20 text-[#FFE14D]',
    iconColor: 'text-[#FFE14D]',
    label: 'Warning',
    Icon: AlertTriangle,
  },
  info: {
    border: 'border-[#3FBFC0]/45',
    bg: 'bg-[#1C618B]/28',
    badge: 'border-[#3FBFC0]/45 bg-[#3FBFC0]/18 text-[#D0FEFF]',
    iconColor: 'text-[#53F2B8]',
    label: 'Notice',
    Icon: Info,
  },
};

function formatHourWindow(windowRange: [number, number]): string {
  const fmt = (h: number) => {
    const wrapped = h >= 24 ? 24 : h;
    const hrs = Math.floor(wrapped);
    const mins = Math.round((wrapped - hrs) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };
  return `${fmt(windowRange[0])} – ${fmt(windowRange[1])}`;
}

/** Interactive SVG area/line graph comparing Electricity Consumption vs Solar Production over time. */
function HistoricalTrendGraph({
  data,
  unit,
  currentHour,
  is24h,
  hoveredIdx,
  onHoverIdx,
}: {
  data: HistoricalDataPoint[];
  unit: string;
  currentHour: number;
  is24h: boolean;
  hoveredIdx: number | null;
  onHoverIdx: (idx: number | null) => void;
}) {
  const svgId = useId();
  const w = 440;
  const h = 158;
  const padL = 32;
  const padR = 12;
  const padTop = 14;
  const padBottom = 24;
  const plotW = w - padL - padR;
  const plotH = h - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.consumption, d.solar))
  ) * 1.12;

  const count = data.length;
  const toX = (i: number) => padL + (count > 1 ? (i / (count - 1)) * plotW : plotW / 2);
  const toY = (v: number) => padTop + plotH - Math.min(1, v / maxVal) * plotH;

  const buildPath = (getter: (d: HistoricalDataPoint) => number) =>
    data
      .map((d, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(getter(d)).toFixed(1)}`)
      .join(' ');

  const loadLine = buildPath((d) => d.consumption);
  const solarLine = buildPath((d) => d.solar);
  const loadArea = `${loadLine} L${toX(count - 1).toFixed(1)},${(padTop + plotH).toFixed(1)} L${toX(0).toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;
  const solarArea = `${solarLine} L${toX(count - 1).toFixed(1)},${(padTop + plotH).toFixed(1)} L${toX(0).toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

  const nowX = is24h ? padL + (Math.min(23, currentHour) / 23) * plotW : null;
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const yTicks = [0, 0.5, 1];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[#3FBFC0]">
            <span className="h-2 w-2 rounded-full bg-[#3FBFC0]" />
            Consumption
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#FFE14D]">
            <span className="h-2 w-2 rounded-full bg-[#FFE14D]" />
            Solar Production
          </span>
        </div>

        <div className="font-mono text-[10px] text-[#D0FEFF]/80">
          {activePoint ? (
            <span>
              <span className="text-[#F2FEFF]">{activePoint.label}</span> ·{' '}
              <span className="text-[#3FBFC0]">{activePoint.consumption} {unit}</span> /{' '}
              <span className="text-[#FFE14D]">{activePoint.solar} {unit}</span>
            </span>
          ) : (
            <span className="text-[#D0FEFF]/55">Hover graph to inspect values</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Historical electricity consumption and solar production trend graph"
        onMouseLeave={() => onHoverIdx(null)}
      >
        <defs>
          <linearGradient id={`loadGrad-${svgId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3FBFC0" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#3FBFC0" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id={`solarGrad-${svgId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE14D" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFE14D" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y labels */}
        {yTicks.map((t) => {
          const y = padTop + plotH * (1 - t);
          const val = maxVal * t;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="rgba(208,254,255,0.12)"
                strokeWidth="1"
              />
              <text
                x={padL - 5}
                y={y + 3}
                textAnchor="end"
                fill="rgba(208,254,255,0.52)"
                fontSize="9"
              >
                {val >= 10 ? Math.round(val) : val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* Area fills */}
        <path d={loadArea} fill={`url(#loadGrad-${svgId})`} />
        <path d={solarArea} fill={`url(#solarGrad-${svgId})`} />

        {/* Trend lines */}
        <path
          d={loadLine}
          fill="none"
          stroke="#3FBFC0"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d={solarLine}
          fill="none"
          stroke="#FFE14D"
          strokeWidth="2.2"
          strokeDasharray={is24h ? '5 3' : undefined}
          strokeLinejoin="round"
        />

        {/* Current simulation time line on 24h view */}
        {nowX !== null && (
          <line
            x1={nowX}
            y1={padTop}
            x2={nowX}
            y2={padTop + plotH}
            stroke="#53F2B8"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
        )}

        {/* Active hover guide + glowing points */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          <g>
            <line
              x1={toX(hoveredIdx)}
              y1={padTop}
              x2={toX(hoveredIdx)}
              y2={padTop + plotH}
              stroke="rgba(208,254,255,0.35)"
              strokeWidth="1"
            />
            <circle
              cx={toX(hoveredIdx)}
              cy={toY(data[hoveredIdx].consumption)}
              r="4"
              fill="#3FBFC0"
              stroke="#040D24"
              strokeWidth="1.5"
            />
            <circle
              cx={toX(hoveredIdx)}
              cy={toY(data[hoveredIdx].solar)}
              r="4"
              fill="#FFE14D"
              stroke="#040D24"
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Invisible hover hit slices */}
        {data.map((d, i) => {
          const sliceW = plotW / Math.max(1, count);
          const x = toX(i) - sliceW / 2;
          return (
            <rect
              key={d.label}
              x={Math.max(padL, x)}
              y={padTop}
              width={sliceW}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => onHoverIdx(i)}
            />
          );
        })}

        {/* X-axis labels */}
        {data.map((d, i) => {
          const showLabel = is24h ? i % 6 === 0 || i === count - 1 : true;
          if (!showLabel) return null;
          return (
            <text
              key={`x-${d.label}`}
              x={toX(i)}
              y={h - 5}
              textAnchor="middle"
              fill="rgba(208,254,255,0.6)"
              fontSize="9.5"
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

/** Paired bar chart comparing Consumption vs Solar Production blocks over time. */
function HistoricalComparisonBars({
  data,
  unit,
}: {
  data: HistoricalDataPoint[];
  unit: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  // For 24h, group into 8 clean 3-hour blocks so bars are bold & legible
  const bars = useMemo(() => {
    if (data.length <= 8) return data;
    const grouped: HistoricalDataPoint[] = [];
    for (let i = 0; i < data.length; i += 3) {
      const slice = data.slice(i, i + 3);
      const consumption = Number(
        slice.reduce((sum, p) => sum + p.consumption, 0).toFixed(1)
      );
      const solar = Number(slice.reduce((sum, p) => sum + p.solar, 0).toFixed(1));
      grouped.push({
        label: `${String(i).padStart(2, '0')}h`,
        fullLabel: `${String(i).padStart(2, '0')}:00 – ${String((i + 3) % 24).padStart(2, '0')}:00`,
        consumption,
        solar,
        net: Number((solar - consumption).toFixed(1)),
      });
    }
    return grouped;
  }, [data]);

  const maxVal = Math.max(1, ...bars.map((b) => Math.max(b.consumption, b.solar)));
  const activeBar = activeIdx !== null ? bars[activeIdx] : null;
  const barUnit = data.length > 8 ? 'kWh' : unit;

  return (
    <div className="mt-3.5 border-t border-[#3FBFC0]/18 pt-3.5">
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#D0FEFF]/85">
          <BarChart3 className="h-3.5 w-3.5 text-[#53F2B8]" aria-hidden="true" />
          Consumption vs. Solar Blocks
        </span>
        <span className="font-mono text-[10px] text-[#D0FEFF]/75">
          {activeBar ? (
            <>
              <span className="text-[#F2FEFF]">{activeBar.label}</span> ·{' '}
              <span className="text-[#3FBFC0]">{activeBar.consumption} {barUnit}</span> vs{' '}
              <span className="text-[#FFE14D]">{activeBar.solar} {barUnit}</span>
            </>
          ) : (
            <span className="text-[#D0FEFF]/55">Net energy balance</span>
          )}
        </span>
      </div>

      <div
        className="grid items-end gap-2 pt-1"
        style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}
        onMouseLeave={() => setActiveIdx(null)}
      >
        {bars.map((bar, idx) => {
          const loadPct = Math.max(6, Math.round((bar.consumption / maxVal) * 100));
          const solarPct = Math.max(4, Math.round((bar.solar / maxVal) * 100));
          const isHot = activeIdx === idx;
          return (
            <div
              key={bar.label}
              onMouseEnter={() => setActiveIdx(idx)}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-1 transition-colors ${
                isHot ? 'bg-[#1C618B]/35' : 'hover:bg-[#1C618B]/20'
              }`}
            >
              <div className="flex h-[58px] w-full items-end justify-center gap-1">
                <div
                  className="w-2.5 rounded-t-sm bg-gradient-to-t from-[#1C618B] to-[#3FBFC0] transition-all duration-300"
                  style={{ height: `${loadPct}%` }}
                  title={`Consumption: ${bar.consumption} ${barUnit}`}
                />
                <div
                  className="w-2.5 rounded-t-sm bg-gradient-to-t from-[#d9a628] to-[#FFE14D] transition-all duration-300"
                  style={{ height: `${solarPct}%` }}
                  title={`Solar: ${bar.solar} ${barUnit}`}
                />
              </div>
              <span className="font-mono text-[9.5px] text-[#D0FEFF]/65">{bar.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HouseDetailSidePanel({
  reading,
  onClose,
  onPrevHouse,
  onNextHouse,
  onFocusOnMap,
}: HouseDetailSidePanelProps) {
  const { house, batterySoc, dayLabel, simulationHour, simulationTime, atmospherePhase, history } =
    reading;
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const viewerCtrlRef = useRef<IsolatedHouseController | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [hasDragged, setHasDragged] = useState(false);
  const [historyRange, setHistoryRange] = useState<HistoryRange>('24h');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Mount exact 1:1 isolated 3D cottage viewer whenever the selected house changes
  useEffect(() => {
    const el = viewerRef.current;
    if (!el) return;

    const ctrl = buildIsolatedHouseViewer(
      el,
      house.profile.id,
      simulationHour,
      prefersReducedMotion
    );
    viewerCtrlRef.current = ctrl;

    return () => {
      ctrl.dispose();
      viewerCtrlRef.current = null;
    };
  }, [house.profile.id, prefersReducedMotion]);

  // Sync isolated 3D house lighting seamlessly across Morning -> Midday -> Golden Hour -> Night
  useEffect(() => {
    viewerCtrlRef.current?.setSimulatedHour(simulationHour);
  }, [simulationHour]);

  // Reset chart hover point when switching range or house
  useEffect(() => {
    setHoveredIdx(null);
  }, [historyRange, house.profile.id]);

  const activeSeries =
    historyRange === '24h'
      ? history.hourly24h
      : historyRange === '7d'
        ? history.daily7d
        : history.weekly30d;

  const seriesUnit = historyRange === '24h' ? 'kW' : 'kWh';
  const totalPeriodLoad = activeSeries
    .reduce((acc, p) => acc + p.consumption, 0)
    .toFixed(historyRange === '30d' ? 0 : 1);
  const totalPeriodSolar = activeSeries
    .reduce((acc, p) => acc + p.solar, 0)
    .toFixed(historyRange === '30d' ? 0 : 1);

  const pill = STATUS_PILL[house.status];

  const featureTags = [
    { label: `METER ${reading.meterId}`, highlight: 'mint' as const },
    { label: `DUAL SOLAR PV ${house.profile.roofKwPeak} KW`, highlight: 'gold' as const },
    { label: house.profile.breakerBay.toUpperCase(), highlight: 'cyan' as const },
    { label: `VOLTAGE ${reading.voltageV}`, highlight: 'neutral' as const },
    { label: `PF ${reading.powerFactor}`, highlight: 'neutral' as const },
    { label: `HVAC ${house.hvacKw} KW`, highlight: 'neutral' as const },
    { label: `APPLIANCES ${house.appliancesKw} KW`, highlight: 'neutral' as const },
    { label: `EV FEEDER ${house.evKw} KW`, highlight: 'neutral' as const },
  ];

  const tagClass = {
    cyan: 'border-[#3FBFC0]/50 bg-[#1C618B]/35 text-[#D0FEFF]',
    mint: 'border-[#53F2B8]/50 bg-[#53F2B8]/12 text-[#53F2B8]',
    gold: 'border-[#FFE14D]/45 bg-[#FFE14D]/12 text-[#FFE14D]',
    neutral: 'border-[#3FBFC0]/22 bg-[#040D24]/45 text-[#D0FEFF]/82',
  };

  return (
    <motion.aside
      key={house.profile.id}
      initial={prefersReducedMotion ? false : { opacity: 0, x: 42 }}
      animate={{ opacity: 1, x: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, x: 42 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      aria-label={`${house.profile.name} residence details`}
      className="fixed bottom-3 right-3 top-3 z-30 flex w-[calc(100vw-1.5rem)] max-w-[540px] flex-col overflow-hidden rounded-[22px] border border-[#3FBFC0]/30 text-[#F2FEFF] shadow-[0_32px_90px_rgba(3,10,28,0.78)] backdrop-blur-2xl sm:bottom-4 sm:right-4 sm:top-4"
      style={{
        background:
          'linear-gradient(155deg, rgba(11, 37, 88, 0.76) 0%, rgba(28, 97, 139, 0.48) 48%, rgba(6, 20, 52, 0.80) 100%)',
      }}
    >
      {/* Subtle top oceanic specular highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#53F2B8]/60 to-transparent"
      />

      {/* Header Row: House Title (Circuits -> Normal Font Reveal) + Status + Alert Count */}
      <div className="flex items-start justify-between gap-3 border-b border-[#3FBFC0]/20 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CircuitRevealText
              as="h2"
              triggerKey={house.profile.id}
              delayMs={220}
              circuitHoldMs={720}
              charStepMs={48}
              className="text-lg font-semibold leading-tight text-[#F2FEFF] sm:text-xl"
            >
              {house.profile.name}{' '}
              <span className="bg-gradient-to-r from-[#3FBFC0] via-[#53F2B8] to-[#FFE14D] bg-clip-text text-transparent">
                - {house.profile.code}
              </span>
            </CircuitRevealText>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${pill.wrap}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} />
              {pill.label}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#D0FEFF]/70">
            <span>{house.profile.address}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FFE14D]">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {dayLabel} · {simulationTime} ({atmospherePhase})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close house details"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/28 bg-[#040D24]/55 text-[#D0FEFF]/85 transition-colors hover:border-[#FFE14D]/65 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {/* Clean 1:1 Isolated 3D Cottage Showcase (Drag to Rotate 360°) */}
        <div
          onPointerDown={() => setHasDragged(true)}
          className="relative h-[225px] w-full overflow-hidden rounded-2xl border border-[#3FBFC0]/24 bg-gradient-to-b from-[#07193D]/62 via-[#0B2558]/48 to-[#040D24]/68 sm:h-[240px]"
        >
          <div
            ref={viewerRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label={`Interactive 3D model of ${house.profile.name}. Drag to rotate.`}
          />

          {/* Centered "Drag to Rotate" Orbital Ring Indicator */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 transition-opacity duration-500 ${
              hasDragged ? 'opacity-50' : 'opacity-95'
            }`}
          >
            <div className="relative flex items-center justify-center rounded-full border border-[#3FBFC0]/35 bg-[#040D24]/55 px-5 py-1.5 text-[11px] font-medium tracking-wide text-[#D0FEFF]/90 backdrop-blur-md">
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-[9px] text-[#53F2B8]">
                ◀
              </span>
              <span>Drag to Rotate</span>
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[9px] text-[#53F2B8]">
                ▶
              </span>
            </div>
          </div>

          {/* Left / Right Circular House Switcher Arrows */}
          <button
            type="button"
            onClick={onPrevHouse}
            aria-label="Previous house"
            className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/30 bg-[#040D24]/65 text-[#D0FEFF] backdrop-blur-md transition-all hover:border-[#FFE14D]/65 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNextHouse}
            aria-label="Next house"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/30 bg-[#040D24]/65 text-[#D0FEFF] backdrop-blur-md transition-all hover:border-[#FFE14D]/65 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Dedicated Active Incident Alerts Section */}
        <section
          aria-label="Active incident alerts"
          className="rounded-2xl border border-[#3FBFC0]/24 bg-[#040D24]/52 p-4 backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <CircuitRevealText
              as="h3"
              triggerKey={`${house.profile.id}-alerts`}
              delayMs={280}
              circuitHoldMs={620}
              charStepMs={38}
              className="text-xs font-semibold uppercase tracking-wider text-[#D0FEFF]/90"
            >
              Active Incident Alerts
            </CircuitRevealText>
            {house.alerts.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/45 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                {house.alerts.length} Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#53F2B8]/40 bg-[#53F2B8]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#53F2B8]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                All Clear
              </span>
            )}
          </div>

          {house.alerts.length > 0 ? (
            <div className="mt-3 space-y-2.5">
              {house.alerts.map((alert) => {
                const cfg = ALERT_STYLES[alert.severity];
                const Icon = cfg.Icon;
                return (
                  <div
                    key={alert.id}
                    className={`rounded-xl border p-3 ${cfg.border} ${cfg.bg}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconColor}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#F2FEFF]">
                            {alert.title}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider ${cfg.badge}`}
                          >
                            {cfg.label}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#D0FEFF]/82">
                          {alert.detail}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 font-mono text-[10px] text-[#D0FEFF]/58">
                          <span>Window · {formatHourWindow(alert.timeWindow)}</span>
                          <span>·</span>
                          <span>{reading.meterId}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-2.5 flex items-center gap-2.5 rounded-xl border border-[#53F2B8]/25 bg-[#53F2B8]/8 px-3 py-2.5 text-xs text-[#D0FEFF]/85">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#53F2B8]" aria-hidden="true" />
              <span>
                No active incident alerts for {house.profile.name} at {simulationTime}. Voltage
                and feeder load are within normal bounds.
              </span>
            </div>
          )}
        </section>

        {/* SD-03 Current Simulation Readings */}
        <section className="rounded-2xl border border-[#3FBFC0]/22 bg-[#040D24]/48 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <CircuitRevealText
              as="h3"
              triggerKey={`${house.profile.id}-readings`}
              delayMs={320}
              circuitHoldMs={600}
              charStepMs={38}
              className="text-xs font-semibold uppercase tracking-wider text-[#D0FEFF]/90"
            >
              Current Readings
            </CircuitRevealText>
            <span className="font-mono text-[10px] text-[#53F2B8]">
              Sim Time · {simulationTime}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <div>
              <div className="font-mono text-2xl font-bold tracking-tight text-[#FFE14D] sm:text-[26px]">
                {house.solarKw.toFixed(1)} kW
              </div>
              <div className="mt-0.5 text-[11px] text-[#D0FEFF]/60">
                Solar · Today {reading.dailySolarKwh}
              </div>
            </div>

            <div>
              <div className="font-mono text-2xl font-bold text-[#F2FEFF]">
                {house.demandKw.toFixed(1)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#D0FEFF]/60">Load kW</div>
            </div>

            <div>
              <div
                className={`font-mono text-2xl font-bold ${
                  house.netKw >= 0 ? 'text-[#53F2B8]' : 'text-[#3FBFC0]'
                }`}
              >
                {house.netKw >= 0 ? `+${house.netKw.toFixed(1)}` : house.netKw.toFixed(1)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#D0FEFF]/60">Net kW</div>
            </div>

            <div>
              <div className="font-mono text-2xl font-bold text-[#F2FEFF]">{batterySoc}%</div>
              <div className="mt-0.5 text-[11px] text-[#D0FEFF]/60">BESS SoC</div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#3FBFC0]/18 pt-3 sm:grid-cols-2">
            <div>
              <div className="text-xs font-semibold text-[#F2FEFF]">
                {house.profile.address}, Area 1
              </div>
              <div className="mt-0.5 text-[11px] text-[#D0FEFF]/58">
                Daily Load {reading.dailyLoadKwh} · {reading.voltageV}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-[#53F2B8]">
                +1h Forecast: {house.nextHourDemandKw.toFixed(1)} kW load ·{' '}
                {house.nextHourSolarKw.toFixed(1)} kW PV
              </div>
              <div className="mt-0.5 text-[11px] text-[#D0FEFF]/58">Next-Hour Prediction</div>
            </div>
          </div>
        </section>

        {/* Historical Electricity Consumption & Solar Production Graphs */}
        <section
          aria-label="Historical consumption and solar production graphs"
          className="rounded-2xl border border-[#3FBFC0]/24 bg-[#040D24]/52 p-4 backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-[#FFE14D]" aria-hidden="true" />
              <CircuitRevealText
                as="h3"
                triggerKey={`${house.profile.id}-history`}
                delayMs={360}
                circuitHoldMs={580}
                charStepMs={36}
                className="text-xs font-semibold uppercase tracking-wider text-[#D0FEFF]/90"
              >
                Energy Behaviour & History
              </CircuitRevealText>
            </div>

            {/* Timeframe Selector */}
            <div
              role="group"
              aria-label="Historical time range"
              className="inline-flex items-center gap-0.5 rounded-full border border-[#3FBFC0]/25 bg-[#0B2558]/55 p-0.5"
            >
              {(
                [
                  { id: '24h', label: '24h' },
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                ] as const
              ).map((tab) => {
                const active = historyRange === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryRange(tab.id)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
                      active
                        ? 'bg-[#1C618B] text-[#FFE14D] shadow-[0_0_12px_rgba(63,191,192,0.35)]'
                        : 'text-[#D0FEFF]/70 hover:text-[#F2FEFF]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Behaviour Summary Strip */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-[#3FBFC0]/20 bg-[#0B2558]/42 px-2.5 py-2">
              <div className="text-[10px] text-[#D0FEFF]/60">Consumption</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-[#3FBFC0]">
                {totalPeriodLoad} kWh
              </div>
            </div>
            <div className="rounded-xl border border-[#FFE14D]/25 bg-[#0B2558]/42 px-2.5 py-2">
              <div className="text-[10px] text-[#D0FEFF]/60">Solar Produced</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-[#FFE14D]">
                {totalPeriodSolar} kWh
              </div>
            </div>
            <div className="rounded-xl border border-[#53F2B8]/25 bg-[#0B2558]/42 px-2.5 py-2">
              <div className="text-[10px] text-[#D0FEFF]/60">Peak · Solar Share</div>
              <div className="mt-0.5 font-mono text-xs font-bold text-[#53F2B8]">
                {history.peakHourLabel} · {history.solarSelfSupplyPct}%
              </div>
            </div>
          </div>

          {/* Graph 1: Historical Consumption vs Solar Production Trend */}
          <div className="mt-3.5">
            <HistoricalTrendGraph
              data={activeSeries}
              unit={seriesUnit}
              currentHour={simulationHour}
              is24h={historyRange === '24h'}
              hoveredIdx={hoveredIdx}
              onHoverIdx={setHoveredIdx}
            />
          </div>

          {/* Graph 2: Paired Historical Consumption vs Solar Bar Comparison */}
          <HistoricalComparisonBars data={activeSeries} unit={seriesUnit} />
        </section>

        {/* SD-03 House Information & Telemetry Profile */}
        <section className="rounded-2xl border border-[#3FBFC0]/22 bg-[#040D24]/48 p-4 backdrop-blur-md">
          <CircuitRevealText
            as="h3"
            triggerKey={`${house.profile.id}-about`}
            delayMs={400}
            circuitHoldMs={560}
            charStepMs={36}
            className="text-xs font-semibold uppercase tracking-wider text-[#D0FEFF]/90"
          >
            About this home
          </CircuitRevealText>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {featureTags.map((tag) => (
              <span
                key={tag.label}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${tagClass[tag.highlight]}`}
              >
                {tag.label}
              </span>
            ))}
          </div>

          <p className="mt-3.5 text-xs leading-relaxed text-[#D0FEFF]/78">
            {house.profile.name} ({house.profile.code}) is monitored via smart meter{' '}
            <span className="font-mono text-[#53F2B8]">{reading.meterId}</span> on{' '}
            {house.profile.breakerBay}. Its peak demand window occurs around{' '}
            <span className="font-mono text-[#FFE14D]">{history.peakHourLabel}</span> (
            {history.peakDemandKw} kW), while its {house.profile.roofKwPeak} kW south-facing solar
            array offsets roughly {history.solarSelfSupplyPct}% of daily household electricity use.
          </p>
        </section>
      </div>

      {/* Bottom Action Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-[#3FBFC0]/20 bg-[#040D24]/55 px-5 py-3.5 backdrop-blur-md">
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-full border border-[#3FBFC0]/30 bg-[#0B2558]/55 px-5 py-2 text-xs font-semibold text-[#D0FEFF] transition-colors hover:border-[#FFE14D]/55 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={onFocusOnMap}
          className="cursor-pointer rounded-full border border-[#53F2B8]/40 bg-gradient-to-r from-[#144D7D] via-[#1C618B] to-[#237F9A] px-5 py-2 text-xs font-semibold text-[#F2FEFF] shadow-[0_0_24px_rgba(63,191,192,0.45)] transition-all hover:border-[#FFE14D]/65 hover:shadow-[0_0_30px_rgba(255,225,77,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
        >
          Focus on Twin
        </button>
      </div>
    </motion.aside>
  );
}
