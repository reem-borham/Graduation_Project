import { useId, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  BatteryCharging,
  Leaf,
  Sun,
  Zap,
} from 'lucide-react';
import { simulationEngineService } from '../services/simulationEngineService';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { FloatingAiChat } from '../components/OperatorHeaderPopups';

// Exact 6-color oceanic palette (#0B2558, #1C618B, #2D90A7, #3FBFC0, #53F2B8, #D0FEFF) + Warm Gold
const RURIKON = '#0B2558';
const BLUE_OASIS = '#1C618B';
const LARKSPUR = '#2D90A7';
const BLUE_LEMONADE = '#3FBFC0';
const AVENTURINE = '#53F2B8';
const AVENTURINE_INK = '#139A74';
const GOLD_INK = '#C49218';
const GOLD_FILL = '#FFE14D';
const ALERT_RED = '#C8374A';

const round = (v: number) => Math.round(v * 10) / 10;
const pct = (part: number, whole: number) =>
  whole > 0 ? Math.max(0, Math.min(100, Math.round((part / whole) * 100))) : 0;

// Calm off-white Spearmint-tinted cards with crisp elevation over the Blue Oasis / Larkspur backdrop
const CARD =
  'rounded-2xl border border-[#D0FEFF]/45 bg-gradient-to-br from-[#F7FFFF] to-[#E8FCFD] text-[#0B2558] shadow-[0_12px_30px_rgba(6,22,56,0.28)]';
const hh = (hr: number) => `${String(hr).padStart(2, '0')}:00`;

/*
 * SAMPLE DATA. Replace these with real values from your services.
 * Panels that use them show a "Sample data" tag; remove the tag when you do.
 */
const sampleTemperature = (hr: number) => round(18 + 6 * Math.sin(((hr - 9) / 24) * 2 * Math.PI));
const sampleHumidity = (hr: number) => Math.round(55 - 15 * Math.sin(((hr - 9) / 24) * 2 * Math.PI));
const sampleForecast = (actual: number, hr: number) => round(actual * (1 + 0.09 * Math.sin(hr * 1.7)));

function Panel({
  title,
  note,
  sample,
  className = '',
  children,
}: {
  title: string;
  note?: string;
  sample?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${CARD} min-w-0 p-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CircuitRevealText
          as="h2"
          surface="light"
          delayMs={220}
          circuitHoldMs={1050}
          charStepMs={60}
          className="text-sm font-bold tracking-tight text-[#0B2558]"
        >
          {title}
        </CircuitRevealText>
        {sample && (
          <span className="rounded-full border border-[#C49218]/35 bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-semibold text-[#9A710E]">
            {sample}
          </span>
        )}
      </div>
      {note && <p className="mt-0.5 text-xs text-[#2D90A7]">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

type Series = { name: string; color: string; fill?: string; values: number[]; dashed?: boolean };

function Chart({ series, unit, label }: { series: Series[]; unit: string; label: string }) {
  const uid = useId();
  const [hover, setHover] = useState<number | null>(null);
  const w = 580;
  const h = 160;
  const left = 32;
  const right = 14;
  const top = 12;
  const plotW = w - left - right;
  const plotH = h - 36;
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.12;
  const x = (i: number) => left + (i / 23) * plotW;
  const y = (v: number) => top + plotH - (v / max) * plotH;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs">
        <span className="text-[#2D90A7]">{hover === null ? 'Hover for values' : hh(hover)}</span>
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5 font-semibold" style={{ color: s.color }}>
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} aria-hidden="true" />
            {s.name}
            {hover !== null && s.values[hover] !== undefined ? ` ${s.values[hover]} ${unit}` : ''}
          </span>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-2 w-full overflow-visible"
        role="img"
        aria-label={label}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          {series.map((s, idx) => (
            <linearGradient key={s.name} id={`refArea-${uid}-${idx}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.fill ?? s.color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={s.fill ?? s.color} stopOpacity="0.02" />
            </linearGradient>
          ))}
        </defs>

        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line
              x1={left}
              x2={w - right}
              y1={y(max * t)}
              y2={y(max * t)}
              stroke="rgba(28, 97, 139, 0.12)"
            />
            <text
              x={left - 6}
              y={y(max * t) + 3}
              textAnchor="end"
              fontSize="10"
              fill="#2D90A7"
            >
              {Math.round(max * t)}
            </text>
          </g>
        ))}

        {/* Soft translucent area fills under curves (like the reference 24-hour demand & solar graph) */}
        {series.map((s, idx) => {
          if (s.dashed || s.values.length < 2) return null;
          const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
          const areaPts = `${pts} ${x(s.values.length - 1)},${top + plotH} ${x(0)},${top + plotH}`;
          return <polygon key={`fill-${s.name}`} points={areaPts} fill={`url(#refArea-${uid}-${idx})`} />;
        })}

        {series.map((s) => (
          <polyline
            key={s.name}
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
            fill="none"
            stroke={s.color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray={s.dashed ? '6 4' : undefined}
          />
        ))}

        {hover !== null && (
          <g>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={top}
              y2={top + plotH}
              stroke="rgba(11, 37, 88, 0.28)"
            />
            {series.map((s) =>
              s.values[hover] !== undefined ? (
                <circle
                  key={`dot-${s.name}`}
                  cx={x(hover)}
                  cy={y(s.values[hover])}
                  r="4"
                  fill={s.color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              ) : null
            )}
          </g>
        )}

        {Array.from({ length: 24 }, (_, i) => (
          <rect
            key={i}
            x={x(i) - plotW / 46}
            y={top}
            width={plotW / 23}
            height={plotH}
            fill="transparent"
            className="cursor-crosshair"
            onMouseEnter={() => setHover(i)}
          />
        ))}

        {[0, 6, 12, 18, 23].map((i) => (
          <text key={i} x={x(i)} y={h - 6} textAnchor="middle" fontSize="10" fill="#2D90A7">
            {hh(i)}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Clean semi-circular index gauge matching the reference digital twin indices style */
function SemiGauge({ value }: { value: number }) {
  const uid = useId();
  const r = 40;
  const semiCirc = Math.PI * r;
  const dashOffset = semiCirc * (1 - Math.max(0, Math.min(100, value)) / 100);

  return (
    <div className="relative mx-auto flex w-36 flex-col items-center">
      <svg viewBox="0 0 100 58" className="w-full overflow-visible">
        <defs>
          <linearGradient id={`semi-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={BLUE_OASIS} />
            <stop offset="50%" stopColor={BLUE_LEMONADE} />
            <stop offset="82%" stopColor={AVENTURINE} />
            <stop offset="100%" stopColor={GOLD_INK} />
          </linearGradient>
        </defs>
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke="#E4F9FA"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke={`url(#semi-${uid})`}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={semiCirc}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="-mt-7 text-center font-mono text-2xl font-bold text-[#0B2558]">{value}%</div>
    </div>
  );
}

export function Dashboard() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialDay = Number(searchParams.get('day') ?? 0);
  const initialHour = Number(searchParams.get('hour') ?? 17.5);
  const safeDay = Number.isFinite(initialDay) ? initialDay : 0;
  const safeHour = Number.isFinite(initialHour) ? initialHour : 17.5;
  const lastHour = Math.max(0, Math.min(23, Math.floor(safeHour)));

  const [houseId, setHouseId] = useState('all');
  const [openAlert, setOpenAlert] = useState<string | null>(null);

  const simState = useMemo(
    () => simulationEngineService.retrieveReadings(safeDay, safeHour),
    [safeDay, safeHour]
  );
  const { snapshot, atmosphere } = simState;
  const hourly = snapshot.hourlyTotals;
  const houses = snapshot.houses;
  const house = houses.find((x) => String(x.profile.id) === houseId);
  const scopeName = house ? house.profile.name : 'All houses';

  // Self-sufficiency: share of demand not drawn from the grid
  const areaScore = pct(snapshot.totalDemandKw - Math.max(0, -snapshot.netGridKw), snapshot.totalDemandKw);
  const houseScore = (x: (typeof houses)[number]) => pct(x.solarKw, x.demandKw);

  const seriesFor = (x: (typeof houses)[number] | undefined) => {
    const demandShare = x && snapshot.totalDemandKw > 0 ? x.demandKw / snapshot.totalDemandKw : 1;
    const solarShare = x && snapshot.totalSolarKw > 0 ? x.solarKw / snapshot.totalSolarKw : x ? 1 / houses.length : 1;
    const demand = hourly.map((r) => round(r.demandKw * demandShare));
    const solar = hourly.map((r) => round(r.solarKw * solarShare));
    const forecast = demand.map((v, i) => sampleForecast(v, i));
    const actual = demand.slice(0, lastHour + 1);
    const gap = actual.reduce((sum, v, i) => sum + Math.abs(forecast[i] - v), 0);
    const total = actual.reduce((sum, v) => sum + v, 0);
    return { demand, solar, forecast, actual, errorKw: round(gap / actual.length), errorPct: pct(gap, total) };
  };
  const scope = seriesFor(house);

  // Hourly charge of each of the two batteries
  const batteries = useMemo(() => {
    const states = Array.from({ length: 24 }, (_, i) => simulationEngineService.retrieveReadings(safeDay, i).snapshot);
    return { first: states.map((x) => x.bess1Soc), second: states.map((x) => x.bess2Soc) };
  }, [safeDay]);
  const lowNow = [snapshot.bess1Soc, snapshot.bess2Soc].filter((v) => v < 10).length;

  // Incident log: every alert that fired from 00:00 up to now, plus the low-battery rule
  const log = useMemo(() => {
    const seen = new Map<
      string,
      { key: string; time: string; title: string; assetName: string; detail: string; severity: string }
    >();
    const times = [...Array.from({ length: lastHour + 1 }, (_, i) => i), safeHour];
    times.forEach((t) => {
      const state = simulationEngineService.retrieveReadings(safeDay, t);
      const fired = state.snapshot.activeAlerts.map((a) => ({
        key: String(a.id),
        title: a.title,
        assetName: a.assetName,
        detail: a.detail,
        severity: String(a.severity),
      }));
      [state.snapshot.bess1Soc, state.snapshot.bess2Soc].forEach((soc, i) => {
        if (soc >= 10) return;
        fired.push({
          key: `rule-low-battery-${i + 1}`,
          title: 'Battery below 10%',
          assetName: `BESS-0${i + 1}`,
          detail: `Charge level is ${soc}%.`,
          severity: 'critical',
        });
      });
      fired.forEach((a) => {
        if (!seen.has(a.key)) seen.set(a.key, { ...a, time: state.formattedTime });
      });
    });
    return [...seen.values()].reverse();
  }, [safeDay, safeHour, lastHour]);

  const activeCount = snapshot.activeAlerts.length + lowNow;
  const grid = snapshot.netGridKw;
  const flow = snapshot.batteryPowerKw;

  const kpis = [
    { label: 'Total Demand', icon: Zap, value: `${snapshot.totalDemandKw}`, unit: 'kW', color: RURIKON, topBar: BLUE_OASIS, help: 'Power being used right now' },
    { label: 'Solar Production', icon: Sun, value: `${snapshot.totalSolarKw}`, unit: 'kW', color: GOLD_INK, topBar: GOLD_INK, help: 'Power the rooftops are making' },
    { label: 'Self-Sufficiency', icon: Leaf, value: `${areaScore}`, unit: '%', color: AVENTURINE_INK, topBar: AVENTURINE, help: 'Demand covered without the grid' },
    { label: grid < 0 ? 'Buying from Grid' : 'Sending to Grid', icon: Activity, value: `${Math.abs(grid)}`, unit: 'kW', color: BLUE_OASIS, topBar: BLUE_LEMONADE, help: grid < 0 ? 'Power drawn from the utility' : 'Surplus sent to the utility' },
    { label: 'Battery 1 (BESS-01)', icon: BatteryCharging, value: `${snapshot.bess1Soc}`, unit: '%', color: AVENTURINE_INK, topBar: AVENTURINE, help: 'How full battery 1 is' },
    { label: 'Battery 2 (BESS-02)', icon: BatteryCharging, value: `${snapshot.bess2Soc}`, unit: '%', color: LARKSPUR, topBar: BLUE_LEMONADE, help: 'How full battery 2 is' },
    { label: 'Battery Flow', icon: ArrowUpDown, value: `${Math.abs(flow)}`, unit: 'kW', color: BLUE_OASIS, topBar: LARKSPUR, help: flow > 0 ? 'Both batteries: charging' : flow < 0 ? 'Both batteries: discharging' : 'Both batteries: idle' },
    { label: 'Active Alerts', icon: AlertTriangle, value: `${activeCount}`, unit: '', color: ALERT_RED, topBar: ALERT_RED, help: activeCount ? 'Check the incident log below' : 'Everything is normal' },
  ];

  const backBtn =
    'rounded-full border border-[#3FBFC0]/45 bg-[#1C618B]/55 px-3.5 py-1.5 text-xs font-semibold text-[#D0FEFF] transition-colors hover:border-[#FFE14D]/70 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]';

  return (
    <div
      className="min-h-screen w-full text-[#0B2558]"
      style={{
        backgroundColor: '#223B56',
        backgroundImage:
          'linear-gradient(rgba(208, 254, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(208, 254, 255, 0.08) 1px, transparent 1px), radial-gradient(ellipse 68% 52% at 88% 42%, rgba(96, 144, 138, 0.42) 0%, transparent 58%), radial-gradient(ellipse 60% 48% at 14% 72%, rgba(76, 120, 132, 0.36) 0%, transparent 58%), radial-gradient(ellipse 58% 44% at 50% 8%, rgba(64, 104, 142, 0.34) 0%, transparent 56%), linear-gradient(155deg, #274463 0%, #3F637B 36%, #456A75 62%, #243F5B 86%, #142844 100%)',
        backgroundSize: '44px 44px, 44px 44px, 100% 100%, 100% 100%, 100% 100%, 100% 100%',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Rich Rurikon Blue Frosted Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#3FBFC0]/28 bg-[#0B2558]/90 text-[#F2FEFF] shadow-[0_6px_22px_rgba(4,13,36,0.38)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to={`/energy-operator?day=${safeDay}&hour=${safeHour.toFixed(2)}`}
              className={`inline-flex items-center gap-1.5 ${backBtn}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to 3D Twin
            </Link>
            <CircuitRevealText
              as="h1"
              surface="dark"
              delayMs={180}
              circuitHoldMs={1150}
              charStepMs={68}
              className="text-base font-bold text-[#F2FEFF] sm:text-lg"
            >
              Area 1 Energy{' '}
              <span className="bg-gradient-to-r from-[#3FBFC0] via-[#53F2B8] to-[#FFE14D] bg-clip-text text-transparent">
                Dashboard
              </span>
            </CircuitRevealText>
          </div>
        </div>
      </header>

      <main style={{ zoom: 0.92 }} className="mx-auto max-w-6xl space-y-3.5 px-4 py-4 pb-24 sm:px-6 lg:px-8">
        {/* Clean Off-White Spearmint KPI Cards with Sleek Colored Top Accent Lines */}
        <section aria-label="Key performance indicators" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map(({ label, icon: Icon, value, unit, color, topBar, help }) => (
            <div
              key={label}
              className="rounded-2xl border border-[#D0FEFF]/45 border-t-[3px] bg-gradient-to-br from-[#F7FFFF] to-[#E8FCFD] px-4 py-3 text-[#0B2558] shadow-[0_12px_28px_rgba(6,22,56,0.26)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(6,22,56,0.34)]"
              style={{ borderTopColor: topBar }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#1C618B]">{label}</div>
                <Icon className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
              </div>
              <div className="mt-1 font-mono text-2xl font-bold leading-tight" style={{ color }}>
                {value}
                <span className="ml-1 text-sm font-semibold">{unit}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#2D90A7]">{help}</div>
            </div>
          ))}
        </section>

        {/* Clean Pill Scope Selector (All | H1 | H2 | H3 | H4) */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#D0FEFF]">
          <span>Show graphs and scores for</span>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select house scope">
            <button
              type="button"
              onClick={() => setHouseId('all')}
              aria-pressed={houseId === 'all'}
              className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                houseId === 'all'
                  ? 'border-[#53F2B8] bg-[#0B2558] text-[#53F2B8] shadow-sm'
                  : 'border-[#D0FEFF]/35 bg-[#0B2558]/45 text-[#D0FEFF] hover:border-[#53F2B8]/70 hover:bg-[#0B2558]/70'
              }`}
            >
              All houses
            </button>
            {houses.map((x) => {
              const active = houseId === String(x.profile.id);
              return (
                <button
                  key={x.profile.id}
                  type="button"
                  onClick={() => setHouseId(String(x.profile.id))}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#53F2B8] bg-[#0B2558] text-[#53F2B8] shadow-sm'
                      : 'border-[#D0FEFF]/35 bg-[#0B2558]/45 text-[#D0FEFF] hover:border-[#53F2B8]/70 hover:bg-[#0B2558]/70'
                  }`}
                >
                  {x.profile.code} · {x.profile.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Consumption & Production + Self-Sufficiency Score */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          <Panel
            title="Consumption and Production"
            note={`${scopeName}, 24 hours (kW)`}
            sample={house ? 'Estimated from current share' : undefined}
            className="lg:col-span-2"
          >
            <Chart
              unit="kW"
              label={`Consumption and solar production for ${scopeName}`}
              series={[
                { name: 'Consumption', color: LARKSPUR, fill: BLUE_LEMONADE, values: scope.demand },
                { name: 'Production', color: GOLD_INK, fill: GOLD_FILL, values: scope.solar },
              ]}
            />
          </Panel>

          <Panel title="Self-Sufficiency Score" note={`${scopeName}, right now`}>
            <SemiGauge value={house ? houseScore(house) : areaScore} />
            <p className="mt-1.5 text-center text-xs text-[#2D90A7]">
              {house ? 'of demand covered by its own solar' : 'of demand covered by local solar and battery'}
            </p>
            <p className="mt-3 text-[11px] font-semibold text-[#1C618B]">By house, own solar only</p>
            <ul className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1 text-xs">
              {houses.map((x) => (
                <li key={x.profile.id} className="flex items-center gap-2">
                  <span className="w-28 shrink-0 truncate font-medium text-[#0B2558]">{x.profile.name}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#E6FAFA]">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-[#1C618B] via-[#3FBFC0] to-[#53F2B8]"
                      style={{ width: `${houseScore(x)}%` }}
                    />
                  </span>
                  <span className="w-9 text-right font-mono font-semibold text-[#0B2558]">
                    {houseScore(x)}%
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* 2x2 Charts */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          <Panel
            title="Forecast vs Actual"
            sample="Sample forecast"
            note={`${scopeName} demand. Average error ${scope.errorKw} kW (${scope.errorPct}%)`}
          >
            <Chart
              unit="kW"
              label="AI demand forecast compared with actual demand"
              series={[
                { name: 'Actual', color: BLUE_OASIS, fill: BLUE_LEMONADE, values: scope.actual },
                { name: 'Forecast', color: GOLD_INK, fill: GOLD_FILL, values: scope.forecast, dashed: true },
              ]}
            />
          </Panel>

          <Panel
            title="Battery Level Tracker"
            note={`2 batteries. BESS-01 ${snapshot.bess1Soc}%, BESS-02 ${snapshot.bess2Soc}%`}
          >
            <Chart
              unit="%"
              label="Charge of both batteries during the day"
              series={[
                { name: 'BESS-01', color: AVENTURINE_INK, fill: AVENTURINE, values: batteries.first },
                { name: 'BESS-02', color: GOLD_INK, fill: GOLD_FILL, values: batteries.second, dashed: true },
              ]}
            />
          </Panel>

          <Panel title="Temperature" note="Neighbourhood, 24 hours (°C)" sample="Sample data">
            <Chart
              unit="°C"
              label="Temperature over 24 hours"
              series={[
                { name: 'Temperature', color: ALERT_RED, fill: ALERT_RED, values: hourly.map((_, i) => sampleTemperature(i)) },
              ]}
            />
          </Panel>

          <Panel title="Humidity" note="Neighbourhood, 24 hours (%)" sample="Sample data">
            <Chart
              unit="%"
              label="Humidity over 24 hours"
              series={[
                { name: 'Humidity', color: LARKSPUR, fill: BLUE_LEMONADE, values: hourly.map((_, i) => sampleHumidity(i)) },
              ]}
            />
          </Panel>
        </div>

        {/* Alerts & Incident Log */}
        <Panel title="Alerts and Incident Log" note="Every alert that fired today. Select one for house details.">
          {log.length === 0 ? (
            <p className="rounded-xl border border-[#3FBFC0]/35 bg-[#EDFDFE] px-3 py-2 text-xs text-[#139A74]">
              No alerts so far today.
            </p>
          ) : (
            <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {log.map((a) => {
                const target = houses.find((x) => x.profile.name === a.assetName);
                const open = openAlert === a.key;
                const details = open && target ? seriesFor(target) : null;
                const tone = a.severity === 'critical' ? ALERT_RED : a.severity === 'warning' ? GOLD_INK : BLUE_OASIS;
                return (
                  <li
                    key={a.key}
                    className="rounded-xl border border-[#3FBFC0]/35 bg-[#F2FEFF] transition-colors hover:bg-[#E7FCFD]"
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenAlert(open ? null : a.key)}
                      className="flex w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 p-3 text-left text-xs text-[#0B2558]"
                    >
                      <span className="font-mono text-[#2D90A7]">{a.time}</span>
                      <span className="font-semibold">{a.title}</span>
                      <span className="text-[#1C618B]">{a.assetName}</span>
                      <span className="ml-auto font-semibold capitalize" style={{ color: tone }}>
                        {a.severity}
                      </span>
                    </button>
                    {open && (
                      <div className="border-t border-[#3FBFC0]/25 bg-white p-3 text-xs text-[#0B2558]">
                        <p className="text-[#1C618B]">{a.detail}</p>
                        {target && details && (
                          <div className="mt-3">
                            <p className="mb-2">
                              Self-sufficiency now:{' '}
                              <strong className="text-[#139A74]">{houseScore(target)}%</strong> · Forecast error:{' '}
                              {details.errorKw} kW (sample)
                            </p>
                            <Chart
                              unit="kW"
                              label={`Forecast and actual demand for ${target.profile.name}`}
                              series={[
                                { name: 'Actual (estimated)', color: BLUE_OASIS, fill: BLUE_LEMONADE, values: details.actual },
                                { name: 'Forecast (sample)', color: GOLD_INK, fill: GOLD_FILL, values: details.forecast, dashed: true },
                              ]}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {/* Neighborhood Houses */}
        <Panel title="Neighborhood Houses" note="Select a house to inspect it on the 3D Digital Twin">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {houses.map((x) => (
              <button
                key={x.profile.id}
                type="button"
                onClick={() =>
                  navigate(`/energy-operator?house=${x.profile.id}&day=${safeDay}&hour=${safeHour.toFixed(2)}`)
                }
                className="cursor-pointer rounded-xl border border-[#3FBFC0]/35 bg-[#F2FEFF] p-3 text-left text-xs text-[#0B2558] transition-all hover:border-[#1C618B] hover:bg-white hover:shadow-sm"
              >
                <span className="block font-semibold text-[#0B2558]">{x.profile.name}</span>
                <span className="mt-1 block font-mono font-semibold text-[#C49218]">Solar {x.solarKw} kW</span>
                <span className="block font-mono text-[#1C618B]">Load {x.demandKw} kW</span>
              </button>
            ))}
          </div>
        </Panel>
      </main>

      <FloatingAiChat snapshot={snapshot} atmosphere={atmosphere} />
    </div>
  );
}

export default Dashboard;
