import { useId, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Info,
  ShieldAlert,
  Sun,
  Zap,
} from 'lucide-react';
import { simulationEngineService } from '../services/simulationEngineService';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { FloatingAiChat } from '../components/OperatorHeaderPopups';

export function Dashboard() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const gradId = useId();

  const initialDay = Number(searchParams.get('day') ?? 0);
  const initialHour = Number(searchParams.get('hour') ?? 17.5);
  const safeDay = Number.isFinite(initialDay) ? initialDay : 0;
  const safeHour = Number.isFinite(initialHour) ? initialHour : 17.5;

  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const simState = useMemo(
    () => simulationEngineService.retrieveReadings(safeDay, safeHour),
    [safeDay, safeHour]
  );

  const { snapshot, day, atmosphere, formattedTime } = simState;
  const hourly = snapshot.hourlyTotals;

  // Chart math for 24h Neighborhood Load vs Solar
  const w = 680;
  const h = 210;
  const padL = 36;
  const padR = 16;
  const padTop = 18;
  const padBottom = 26;
  const plotW = w - padL - padR;
  const plotH = h - padTop - padBottom;
  const maxKw = Math.max(
    1,
    ...hourly.map((r) => Math.max(r.solarKw, r.demandKw))
  ) * 1.12;

  const toX = (hr: number) => padL + (hr / 23) * plotW;
  const toY = (val: number) => padTop + plotH - Math.min(1, val / maxKw) * plotH;

  const demandPath = hourly
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(r.demandKw).toFixed(1)}`)
    .join(' ');
  const solarPath = hourly
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(r.solarKw).toFixed(1)}`)
    .join(' ');
  const solarArea = `${solarPath} L${toX(23).toFixed(1)},${(padTop + plotH).toFixed(1)} L${toX(0).toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;
  const demandArea = `${demandPath} L${toX(23).toFixed(1)},${(padTop + plotH).toFixed(1)} L${toX(0).toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

  const nowX = toX(Math.min(23, safeHour));
  const inspectRow = hoveredHour !== null ? hourly[hoveredHour] : null;

  const backToTwinHref = `/energy-operator?day=${safeDay}&hour=${safeHour.toFixed(2)}`;

  return (
    <div className="bg-ocean-gradient min-h-screen w-full text-[#F2FEFF]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b border-[#3FBFC0]/20 bg-[#040D24]/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to={backToTwinHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3FBFC0]/35 bg-[#0B2558]/70 px-3.5 py-1.5 text-xs font-semibold text-[#D0FEFF] transition-all hover:border-[#FFE14D]/60 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to 3D Twin</span>
            </Link>

            <div>
              <CircuitRevealText
                as="h1"
                delayMs={100}
                circuitHoldMs={620}
                charStepMs={42}
                className="text-lg font-semibold leading-tight text-[#F2FEFF] sm:text-xl"
              >
                Area 1 Energy{' '}
                <span className="bg-gradient-to-r from-[#3FBFC0] via-[#53F2B8] to-[#FFE14D] bg-clip-text text-transparent">
                  Dashboard
                </span>
              </CircuitRevealText>
              <p className="text-[11px] text-[#D0FEFF]/68">
                Energy Operator Overview · Live Neighborhood Telemetry
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#FFE14D]/35 bg-[#0B2558]/65 px-3.5 py-1.5 font-mono text-xs text-[#FFE14D]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {day.dateLabel} · {formattedTime} ({atmosphere})
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 pb-24 sm:px-6 lg:px-8">
        {/* Operator KPI Cards */}
        <section aria-label="Key performance indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#D0FEFF]/70">
              <span>Solar Yield</span>
              <Sun className="h-4 w-4 text-[#FFE14D]" aria-hidden="true" />
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#FFE14D]">
              {snapshot.totalSolarKw} kW
            </div>
            <p className="mt-1 text-xs text-[#D0FEFF]/60">Combined 4-house rooftop PV</p>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#D0FEFF]/70">
              <span>Area Demand</span>
              <Zap className="h-4 w-4 text-[#3FBFC0]" aria-hidden="true" />
            </div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#F2FEFF]">
              {snapshot.totalDemandKw} kW
            </div>
            <p className="mt-1 text-xs text-[#D0FEFF]/60">Houses + courtyard loads</p>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#D0FEFF]/70">
              <span>Community Battery Level</span>
              <BatteryCharging className="h-4 w-4 text-[#53F2B8]" aria-hidden="true" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-[#53F2B8]">
                {snapshot.batterySoc}%
              </span>
              <span className="font-mono text-xs text-[#D0FEFF]/75">
                ({snapshot.batteryPowerKw >= 0 ? `+${snapshot.batteryPowerKw}` : snapshot.batteryPowerKw} kW)
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-[#D0FEFF]/60">
              BESS-01 {snapshot.bess1Soc}% · BESS-02 {snapshot.bess2Soc}%
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#D0FEFF]/70">
              <span>Grid Exchange</span>
              <Activity className="h-4 w-4 text-[#3FBFC0]" aria-hidden="true" />
            </div>
            <div
              className={`mt-2 font-mono text-3xl font-bold ${
                snapshot.netGridKw >= 0 ? 'text-[#53F2B8]' : 'text-[#3FBFC0]'
              }`}
            >
              {snapshot.netGridKw >= 0 ? `+${snapshot.netGridKw}` : snapshot.netGridKw} kW
            </div>
            <p className="mt-1 text-xs text-[#D0FEFF]/60">
              {snapshot.netGridKw >= 0 ? 'Net exporting to utility feeder' : 'Net drawing from utility feeder'}
            </p>
          </div>
        </section>

        {/* Main 2-Column Analytics: 24h Graph + Next-Hour Prediction & Alerts */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 24-Hour Neighborhood Load & Solar Graph */}
          <div className="glass-panel rounded-2xl p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CircuitRevealText
                  as="h2"
                  delayMs={180}
                  circuitHoldMs={560}
                  charStepMs={36}
                  className="text-base font-semibold text-[#F2FEFF]"
                >
                  24-Hour Neighborhood Consumption & Solar Production
                </CircuitRevealText>
                <p className="mt-0.5 text-xs text-[#D0FEFF]/65">
                  Hover across the timeline to inspect hourly Area 1 power balance
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#3FBFC0]">
                  <span className="h-2 w-2 rounded-full bg-[#3FBFC0]" />
                  Demand
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#FFE14D]">
                  <span className="h-2 w-2 rounded-full bg-[#FFE14D]" />
                  Solar
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-[#3FBFC0]/20 bg-[#040D24]/55 px-3.5 py-2 font-mono text-xs">
              {inspectRow ? (
                <>
                  <span className="text-[#F2FEFF]">
                    {String(inspectRow.hour).padStart(2, '0')}:00
                  </span>
                  <span className="text-[#3FBFC0]">Demand {inspectRow.demandKw} kW</span>
                  <span className="text-[#FFE14D]">Solar {inspectRow.solarKw} kW</span>
                  <span className="text-[#53F2B8]">BESS {inspectRow.batterySoc}%</span>
                </>
              ) : (
                <>
                  <span className="text-[#53F2B8]">Current · {formattedTime}</span>
                  <span className="text-[#3FBFC0]">Demand {snapshot.totalDemandKw} kW</span>
                  <span className="text-[#FFE14D]">Solar {snapshot.totalSolarKw} kW</span>
                  <span className="text-[#53F2B8]">BESS {snapshot.batterySoc}%</span>
                </>
              )}
            </div>

            <svg
              viewBox={`0 0 ${w} ${h}`}
              className="mt-4 w-full overflow-visible"
              role="img"
              aria-label="24-hour neighborhood electricity demand and solar production graph"
              onMouseLeave={() => setHoveredHour(null)}
            >
              <defs>
                <linearGradient id={`dashDemand-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3FBFC0" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#3FBFC0" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id={`dashSolar-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFE14D" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#FFE14D" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((t) => {
                const y = padTop + plotH * (1 - t);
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
                      x={padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      fill="rgba(208,254,255,0.55)"
                      fontSize="10"
                    >
                      {Math.round(maxKw * t)}
                    </text>
                  </g>
                );
              })}

              <path d={demandArea} fill={`url(#dashDemand-${gradId})`} />
              <path d={solarArea} fill={`url(#dashSolar-${gradId})`} />
              <path d={demandPath} fill="none" stroke="#3FBFC0" strokeWidth="2.4" />
              <path d={solarPath} fill="none" stroke="#FFE14D" strokeWidth="2.4" strokeDasharray="6 4" />

              <line
                x1={nowX}
                y1={padTop}
                x2={nowX}
                y2={padTop + plotH}
                stroke="#53F2B8"
                strokeWidth="1.6"
                strokeDasharray="3 3"
              />

              {hoveredHour !== null && hourly[hoveredHour] && (
                <g>
                  <line
                    x1={toX(hoveredHour)}
                    y1={padTop}
                    x2={toX(hoveredHour)}
                    y2={padTop + plotH}
                    stroke="rgba(208,254,255,0.35)"
                    strokeWidth="1"
                  />
                  <circle
                    cx={toX(hoveredHour)}
                    cy={toY(hourly[hoveredHour].demandKw)}
                    r="4.5"
                    fill="#3FBFC0"
                    stroke="#040D24"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={toX(hoveredHour)}
                    cy={toY(hourly[hoveredHour].solarKw)}
                    r="4.5"
                    fill="#FFE14D"
                    stroke="#040D24"
                    strokeWidth="1.5"
                  />
                </g>
              )}

              {hourly.map((r, i) => (
                <rect
                  key={r.hour}
                  x={toX(i) - plotW / 46}
                  y={padTop}
                  width={plotW / 23}
                  height={plotH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredHour(i)}
                />
              ))}

              {[0, 4, 8, 12, 16, 20, 23].map((hr) => (
                <text
                  key={hr}
                  x={toX(hr)}
                  y={h - 6}
                  textAnchor="middle"
                  fill="rgba(208,254,255,0.62)"
                  fontSize="10"
                >
                  {String(hr).padStart(2, '0')}:00
                </text>
              ))}
            </svg>
          </div>

          {/* Right Column: Next-Hour Prediction + Active Incident Alerts */}
          <div className="space-y-4 lg:col-span-4">
            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <CircuitRevealText
                  as="h2"
                  delayMs={220}
                  circuitHoldMs={540}
                  charStepMs={36}
                  className="text-base font-semibold text-[#F2FEFF]"
                >
                  Next-Hour Prediction
                </CircuitRevealText>
                <span className="rounded-full border border-[#53F2B8]/40 bg-[#53F2B8]/14 px-2.5 py-0.5 text-[10px] font-semibold text-[#53F2B8]">
                  {snapshot.nextHour.outlook}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs text-[#D0FEFF]/65">
                Forecast for {snapshot.nextHour.label} (+1h)
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[#FFE14D]/25 bg-[#040D24]/55 p-3">
                  <div className="text-[10px] text-[#D0FEFF]/60">Solar</div>
                  <div className="mt-1 font-mono text-base font-bold text-[#FFE14D]">
                    {snapshot.nextHour.solarKw} kW
                  </div>
                </div>
                <div className="rounded-xl border border-[#3FBFC0]/25 bg-[#040D24]/55 p-3">
                  <div className="text-[10px] text-[#D0FEFF]/60">Demand</div>
                  <div className="mt-1 font-mono text-base font-bold text-[#F2FEFF]">
                    {snapshot.nextHour.demandKw} kW
                  </div>
                </div>
                <div className="rounded-xl border border-[#53F2B8]/25 bg-[#040D24]/55 p-3">
                  <div className="text-[10px] text-[#D0FEFF]/60">Battery</div>
                  <div className="mt-1 font-mono text-base font-bold text-[#53F2B8]">
                    {snapshot.nextHour.batterySoc}%
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <CircuitRevealText
                  as="h2"
                  delayMs={260}
                  circuitHoldMs={540}
                  charStepMs={36}
                  className="text-base font-semibold text-[#F2FEFF]"
                >
                  Active Incident Alerts
                </CircuitRevealText>
                <span className="font-mono text-xs text-[#FFE14D]">
                  {snapshot.activeAlerts.length} active
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {snapshot.activeAlerts.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-[#53F2B8]/30 bg-[#53F2B8]/10 p-3 text-xs text-[#D0FEFF]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#53F2B8]" aria-hidden="true" />
                    <span>No active alerts across Area 1 at {formattedTime}.</span>
                  </div>
                ) : (
                  snapshot.activeAlerts.map((alert) => {
                    const Icon =
                      alert.severity === 'critical'
                        ? ShieldAlert
                        : alert.severity === 'warning'
                          ? AlertTriangle
                          : Info;
                    const tone =
                      alert.severity === 'critical'
                        ? 'border-rose-400/50 bg-rose-500/14 text-rose-200'
                        : alert.severity === 'warning'
                          ? 'border-[#FFE14D]/45 bg-[#FFE14D]/10 text-[#FFE14D]'
                          : 'border-[#3FBFC0]/40 bg-[#1C618B]/30 text-[#53F2B8]';
                    return (
                      <div key={alert.id} className={`rounded-xl border p-3 ${tone}`}>
                        <div className="flex items-start gap-2">
                          <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#F2FEFF]">
                              {alert.title}
                            </div>
                            <div className="text-[11px] text-[#D0FEFF]/85">{alert.assetName}</div>
                            <p className="mt-1 text-[11px] text-[#D0FEFF]/72">{alert.detail}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </section>

        {/* All Houses Live Monitoring Grid */}
        <section className="glass-panel rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CircuitRevealText
              as="h2"
              delayMs={300}
              circuitHoldMs={540}
              charStepMs={36}
              className="text-base font-semibold text-[#F2FEFF]"
            >
              Neighborhood Houses
            </CircuitRevealText>
            <span className="text-xs text-[#D0FEFF]/65">
              Click any residence to inspect it on the 3D Digital Twin
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {snapshot.houses.map((h) => (
              <button
                key={h.profile.id}
                type="button"
                onClick={() =>
                  navigate(
                    `/energy-operator?house=${h.profile.id}&day=${safeDay}&hour=${safeHour.toFixed(2)}`
                  )
                }
                className="cursor-pointer rounded-2xl border border-[#3FBFC0]/24 bg-[#040D24]/55 p-4 text-left transition-all hover:border-[#FFE14D]/55 hover:bg-[#1C618B]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F2FEFF]">{h.profile.name}</span>
                  <span className="rounded-full border border-[#3FBFC0]/35 bg-[#0B2558]/70 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFE14D]">
                    {h.profile.code}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[#D0FEFF]/60">{h.profile.address}</div>

                <div className="mt-3 grid grid-cols-3 gap-1.5 font-mono text-xs">
                  <div>
                    <div className="font-sans text-[10px] text-[#D0FEFF]/55">Solar</div>
                    <div className="font-bold text-[#FFE14D]">{h.solarKw} kW</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-[#D0FEFF]/55">Load</div>
                    <div className="font-bold text-[#F2FEFF]">{h.demandKw} kW</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-[#D0FEFF]/55">Net</div>
                    <div
                      className={`font-bold ${
                        h.netKw >= 0 ? 'text-[#53F2B8]' : 'text-[#3FBFC0]'
                      }`}
                    >
                      {h.netKw >= 0 ? `+${h.netKw}` : h.netKw}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Floating Circular Robot Chat AI FAB (bottom-right) */}
      <FloatingAiChat snapshot={snapshot} atmosphere={atmosphere} />
    </div>
  );
}

export default Dashboard;
