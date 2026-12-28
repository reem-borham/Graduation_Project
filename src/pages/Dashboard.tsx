import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowLeft, ArrowUpDown, BatteryCharging, Clock, Leaf, Sun, Zap } from 'lucide-react';
import { simulationEngineService } from '../services/simulationEngineService';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { FloatingAiChat } from '../components/OperatorHeaderPopups';

const CYAN = '#3FBFC0';
const MINT = '#53F2B8';
const SUN = '#FFE14D';
const ROSE = '#FDA4AF';

const round = (v: number) => Math.round(v * 10) / 10;
const pct = (part: number, whole: number) =>
  whole > 0 ? Math.max(0, Math.min(100, Math.round((part / whole) * 100))) : 0;
const CARD = 'rounded-2xl text-[#F2FEFF] bg-gradient-to-br from-[#0B2558] to-[#1C618B] shadow-lg shadow-[#0B2558]/25';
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
    <section className={`${CARD} min-w-0 p-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CircuitRevealText as="h2" delayMs={180} circuitHoldMs={540} charStepMs={36} className="text-sm font-semibold text-[#F2FEFF]">
          {title}
        </CircuitRevealText>
        {sample && (
          <span className="rounded-full border border-[#FFE14D]/40 px-2 py-0.5 text-[10px] text-[#FFE14D]">{sample}</span>
        )}
      </div>
      {note && <p className="mt-0.5 text-xs text-[#D0FEFF]/65">{note}</p>}
      <div className="mt-2">{children}</div>
    </section>
  );
}

type Series = { name: string; color: string; values: number[]; dashed?: boolean };

function Chart({ series, unit, label }: { series: Series[]; unit: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const w = 580;
  const h = 155;
  const left = 32;
  const plotW = w - left - 14;
  const plotH = h - 34;
  const max = Math.max(1, ...series.flatMap((s) => s.values)) * 1.12;
  const x = (i: number) => left + (i / 23) * plotW;
  const y = (v: number) => 10 + plotH - (v / max) * plotH;

  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
        <span className="text-[#D0FEFF]/65">{hover === null ? 'Hover for values' : hh(hover)}</span>
        {series.map((s) => (
          <span key={s.name} style={{ color: s.color }}>
            {s.name}
            {hover !== null && s.values[hover] !== undefined ? ` ${s.values[hover]} ${unit}` : ''}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 w-full" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={left} x2={w - 14} y1={y(max * t)} y2={y(max * t)} stroke="rgba(208,254,255,0.12)" />
            <text x={left - 6} y={y(max * t) + 3} textAnchor="end" fontSize="10" fill="rgba(208,254,255,0.55)">
              {Math.round(max * t)}
            </text>
          </g>
        ))}
        {series.map((s) => (
          <polyline
            key={s.name}
            points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
            fill="none"
            stroke={s.color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeDasharray={s.dashed ? '6 4' : undefined}
          />
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={10} y2={10 + plotH} stroke="rgba(208,254,255,0.35)" />}
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={i} x={x(i) - plotW / 46} y={10} width={plotW / 23} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
        {[0, 6, 12, 18, 23].map((i) => (
          <text key={i} x={x(i)} y={h - 6} textAnchor="middle" fontSize="10" fill="rgba(208,254,255,0.62)">
            {hh(i)}
          </text>
        ))}
      </svg>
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
  const { snapshot, day, atmosphere, formattedTime } = simState;
  const hourly = snapshot.hourlyTotals;
  const houses = snapshot.houses;
  const house = houses.find((x) => String(x.profile.id) === houseId);
  const scopeName = house ? house.profile.name : 'All houses';

  // Self-sufficiency: share of demand not drawn from the grid
  const areaScore = pct(snapshot.totalDemandKw - Math.max(0, -snapshot.netGridKw), snapshot.totalDemandKw);
  const houseScore = (x: (typeof houses)[number]) => pct(x.solarKw, x.demandKw);

  // Per-house hourly values are estimated from the house's current share of the neighbourhood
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
    const seen = new Map<string, { key: string; time: string; title: string; assetName: string; detail: string; severity: string }>();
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
      // Rule-based incident response (no AI), checked for each battery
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
    { label: 'Total Demand', icon: Zap, value: `${snapshot.totalDemandKw}`, unit: 'kW', color: CYAN, help: 'Power being used right now' },
    { label: 'Solar Production', icon: Sun, value: `${snapshot.totalSolarKw}`, unit: 'kW', color: SUN, help: 'Power the rooftops are making' },
    { label: 'Self-Sufficiency', icon: Leaf, value: `${areaScore}`, unit: '%', color: MINT, help: 'Demand covered without the grid' },
    { label: grid < 0 ? 'Buying from Grid' : 'Sending to Grid', icon: Activity, value: `${Math.abs(grid)}`, unit: 'kW', color: CYAN, help: grid < 0 ? 'Power drawn from the utility' : 'Surplus sent to the utility' },
    { label: 'Battery 1 (BESS-01)', icon: BatteryCharging, value: `${snapshot.bess1Soc}`, unit: '%', color: MINT, help: 'How full battery 1 is' },
    { label: 'Battery 2 (BESS-02)', icon: BatteryCharging, value: `${snapshot.bess2Soc}`, unit: '%', color: MINT, help: 'How full battery 2 is' },
    { label: 'Battery Flow', icon: ArrowUpDown, value: `${Math.abs(flow)}`, unit: 'kW', color: CYAN, help: flow > 0 ? 'Both batteries: charging' : flow < 0 ? 'Both batteries: discharging' : 'Both batteries: idle' },
    { label: 'Active Alerts', icon: AlertTriangle, value: `${activeCount}`, unit: '', color: ROSE, help: activeCount ? 'Check the incident log below' : 'Everything is normal' },
  ];

  const control = 'rounded-full border border-[#3FBFC0]/35 bg-[#0B2558] px-3.5 py-1.5 text-xs font-semibold text-[#D0FEFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]';

  return (
    <div className="min-h-screen w-full bg-[#D0FEFF] text-[#0B2558]">
      <header className="sticky top-0 z-20 border-b border-[#1C618B] bg-[#0B2558] text-[#F2FEFF]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link to={`/energy-operator?day=${safeDay}&hour=${safeHour.toFixed(2)}`} className={`inline-flex items-center gap-1.5 ${control}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to 3D Twin
            </Link>
            <CircuitRevealText as="h1" delayMs={100} circuitHoldMs={620} charStepMs={42} className="text-base font-semibold sm:text-lg">
              Area 1 Energy{' '}
              <span className="bg-gradient-to-r from-[#3FBFC0] via-[#53F2B8] to-[#FFE14D] bg-clip-text text-transparent">Dashboard</span>
            </CircuitRevealText>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FFE14D]/35 bg-[#0B2558]/65 px-3.5 py-1.5 font-mono text-xs text-[#FFE14D]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {day.dateLabel} · {formattedTime} ({atmosphere})
          </div>
        </div>
      </header>

      <main style={{ zoom: 0.9 }} className="mx-auto max-w-6xl space-y-3 px-4 py-4 pb-24 sm:px-6 lg:px-8">
        <section aria-label="Key performance indicators" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map(({ label, icon: Icon, value, unit, color, help }) => (
            <div key={label} className="rounded-2xl border-t-4 bg-gradient-to-br from-[#0B2558] to-[#1C618B] shadow-lg shadow-[#0B2558]/25 px-3 py-2.5 text-[#F2FEFF]" style={{ borderTopColor: color }}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold">{label}</div>
                <Icon className="h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
              </div>
              <div className="text-2xl font-bold leading-tight" style={{ color }}>
                {value}
                <span className="ml-1 text-sm">{unit}</span>
              </div>
              <div className="text-[11px] text-[#D0FEFF]/70">{help}</div>
            </div>
          ))}
        </section>

        <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B2558]">
          Show graphs and scores for
          <select value={houseId} onChange={(e) => { setHouseId(e.target.value); }} className={control}>
            <option value="all">All houses</option>
            {houses.map((x) => (
              <option key={x.profile.id} value={String(x.profile.id)}>
                {x.profile.name}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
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
                { name: 'Consumption', color: CYAN, values: scope.demand },
                { name: 'Production', color: SUN, values: scope.solar },
              ]}
            />
          </Panel>

          <Panel title="Self-Sufficiency Score" note={`${scopeName}, right now`}>
            <div className="text-center font-mono text-2xl font-bold text-[#53F2B8]">{house ? houseScore(house) : areaScore}%</div>
            <p className="mt-2 text-center text-xs text-[#D0FEFF]/70">
              {house ? 'of demand covered by its own solar' : 'of demand covered by local solar and battery'}
            </p>
            <p className="mt-3 text-[11px] text-[#D0FEFF]/60">
              By house, own solar only
            </p>
            <ul className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1 text-xs">
              {houses.map((x) => (
                <li key={x.profile.id} className="flex items-center gap-2">
                  <span className="w-28 shrink-0 truncate">{x.profile.name}</span>
                  <span className="h-1.5 flex-1 rounded-full bg-[#040D24]">
                    <span className="block h-full rounded-full bg-[#53F2B8]" style={{ width: `${houseScore(x)}%` }} />
                  </span>
                  <span className="w-9 text-right font-mono">{houseScore(x)}%</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Panel title="Forecast vs Actual" sample="Sample forecast" note={`${scopeName} demand. Average error ${scope.errorKw} kW (${scope.errorPct}%)`}>
            <Chart
              unit="kW"
              label="AI demand forecast compared with actual demand"
              series={[
                { name: 'Actual', color: CYAN, values: scope.actual },
                { name: 'Forecast', color: SUN, values: scope.forecast, dashed: true },
              ]}
            />
          </Panel>

          <Panel title="Battery Level Tracker" note={`2 batteries. BESS-01 ${snapshot.bess1Soc}%, BESS-02 ${snapshot.bess2Soc}%`}>
            <Chart
              unit="%"
              label="Charge of both batteries during the day"
              series={[
                { name: 'BESS-01', color: MINT, values: batteries.first },
                { name: 'BESS-02', color: SUN, values: batteries.second, dashed: true },
              ]}
            />
          </Panel>

          <Panel title="Temperature" note="Neighbourhood, 24 hours (°C)" sample="Sample data">
            <Chart unit="°C" label="Temperature over 24 hours" series={[{ name: 'Temperature', color: ROSE, values: hourly.map((_, i) => sampleTemperature(i)) }]} />
          </Panel>

          <Panel title="Humidity" note="Neighbourhood, 24 hours (%)" sample="Sample data">
            <Chart unit="%" label="Humidity over 24 hours" series={[{ name: 'Humidity', color: CYAN, values: hourly.map((_, i) => sampleHumidity(i)) }]} />
          </Panel>
        </div>

        <div>
          <Panel title="Alerts and Incident Log" note="Every alert that fired today. Select one for house details.">
            {log.length === 0 ? (
              <p className="text-xs text-[#D0FEFF]/75">No alerts so far today.</p>
            ) : (
              <ul className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {log.map((a) => {
                  const target = houses.find((x) => x.profile.name === a.assetName);
                  const open = openAlert === a.key;
                  const details = open && target ? seriesFor(target) : null;
                  const tone = a.severity === 'critical' ? ROSE : a.severity === 'warning' ? SUN : CYAN;
                  return (
                    <li key={a.key} className="rounded-xl border border-[#3FBFC0]/24 bg-[#040D24]/55">
                      <button type="button" aria-expanded={open} onClick={() => setOpenAlert(open ? null : a.key)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 p-3 text-left text-xs">
                        <span className="font-mono text-[#D0FEFF]/70">{a.time}</span>
                        <span className="font-semibold">{a.title}</span>
                        <span className="text-[#D0FEFF]/75">{a.assetName}</span>
                        <span className="ml-auto capitalize" style={{ color: tone }}>{a.severity}</span>
                      </button>
                      {open && (
                        <div className="border-t border-[#3FBFC0]/20 p-3 text-xs">
                          <p className="text-[#D0FEFF]/80">{a.detail}</p>
                          {target && details && (
                            <div className="mt-3">
                              <p className="mb-2">
                                Self-sufficiency now: <strong className="text-[#53F2B8]">{houseScore(target)}%</strong> · Forecast error: {details.errorKw} kW (sample)
                              </p>
                              <Chart
                                unit="kW"
                                label={`Forecast and actual demand for ${target.profile.name}`}
                                series={[
                                  { name: 'Actual (estimated)', color: CYAN, values: details.actual },
                                  { name: 'Forecast (sample)', color: SUN, values: details.forecast, dashed: true },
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

        </div>

        <Panel title="Neighborhood Houses" note="Select a house to inspect it on the 3D Digital Twin">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {houses.map((x) => (
              <button
                key={x.profile.id}
                type="button"
                onClick={() => navigate(`/energy-operator?house=${x.profile.id}&day=${safeDay}&hour=${safeHour.toFixed(2)}`)}
                className="rounded-xl border border-[#3FBFC0]/24 bg-[#040D24]/55 p-3 text-left text-xs hover:border-[#53F2B8]/55"
              >
                <span className="block font-semibold">{x.profile.name}</span>
                <span className="mt-1 block font-mono text-[#FFE14D]">Solar {x.solarKw} kW</span>
                <span className="block font-mono">Load {x.demandKw} kW</span>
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