import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Clock,
  LayoutDashboard,
  LayoutGrid,
  X,
} from 'lucide-react';
import {
  buildNeighborhoodTwin,
  type NeighborhoodTwinController,
} from '../three/buildNeighborhoodTwin';
import { HOUSES } from '../data/operatorTwinData';
import { houseMonitoringService } from '../services/houseMonitoringService';
import {
  formatSimHour,
  SIMULATION_DAYS,
  simulationEngineService,
  type SimulationSpeed,
} from '../services/simulationEngineService';
import { HouseDetailSidePanel } from '../components/HouseDetailSidePanel';
import { SimulationControlPopup } from '../components/SimulationControlPopup';
import {
  FloatingAiChat,
  NotificationsAlertsPopup,
} from '../components/OperatorHeaderPopups';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { useReducedMotion } from '../hooks/useReducedMotion';

export function EnergyOperator() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<NeighborhoodTwinController | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const initialDayParam = Number(searchParams.get('day') ?? 0);
  const initialHourParam = Number(searchParams.get('hour') ?? 17.5);
  const initialHouseParam = searchParams.get('house');

  // Single expandable top control button + active overlays
  const [menuExpanded, setMenuExpanded] = useState(false);
  const [simDockOpen, setSimDockOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  // SD-02 Simulation Engine state (continuous time drives Night -> Morning -> Midday -> Golden Hour -> Night)
  const [dayIndex, setDayIndex] = useState(
    Number.isFinite(initialDayParam) ? initialDayParam : 0
  );
  const [simHour, setSimHour] = useState(
    Number.isFinite(initialHourParam) ? initialHourParam : 17.5
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<SimulationSpeed>(1);
  const [statusNote, setStatusNote] = useState('Paused · Ready to play or jump to any day/hour');

  // SD-03 House selection & hover state
  const [selectedHouseId, setSelectedHouseId] = useState<string | null>(
    initialHouseParam && HOUSES.some((h) => h.id === initialHouseParam)
      ? initialHouseParam
      : null
  );
  const [hoveredHouse, setHoveredHouse] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

  // SD-02 Retrieve synchronized readings for current simulated timestamp
  const simState = useMemo(
    () => simulationEngineService.retrieveReadings(dayIndex, simHour),
    [dayIndex, simHour]
  );

  // SD-03 Retrieve selected house details for current simulation time
  const selectedReading = useMemo(
    () =>
      selectedHouseId
        ? houseMonitoringService.getHouseDetails(selectedHouseId, simHour, dayIndex)
        : null,
    [selectedHouseId, simHour, dayIndex]
  );

  // SD-03 Hover quick house summary
  const hoverSummary = useMemo(
    () =>
      hoveredHouse
        ? houseMonitoringService.getHouseQuickSummary(hoveredHouse.id, simHour)
        : null,
    [hoveredHouse, simHour]
  );

  // Mount pure Three.js Area 1 Digital Twin
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    houseMonitoringService.getDigitalTwinOverview(simHour);

    const controller = buildNeighborhoodTwin({
      container: el,
      initialTimeOfDay: 'golden',
      initialShowFlows: true,
      initialAutoOrbit: false,
      reducedMotion: prefersReducedMotion,
      onSelectAsset: (asset) => {
        if (asset && HOUSES.some((h) => h.id === asset.id)) {
          setSelectedHouseId(asset.id);
          setHoveredHouse(null);
        } else {
          setSelectedHouseId(null);
        }
      },
      onHoverAsset: (asset, pos) => {
        if (asset && pos && HOUSES.some((h) => h.id === asset.id)) {
          setHoveredHouse({ id: asset.id, x: pos.x, y: pos.y });
        } else {
          setHoveredHouse(null);
        }
      },
    });

    controllerRef.current = controller;
    controller.setSimulatedHour(simHour);
    if (initialHouseParam && HOUSES.some((h) => h.id === initialHouseParam)) {
      controller.focusAsset(initialHouseParam);
    }

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [prefersReducedMotion]);

  // Continuously drive 3D digital twin lighting across Night, Morning, Midday & Golden Hour from simHour
  useEffect(() => {
    controllerRef.current?.setSimulatedHour(simHour);
  }, [simHour]);

  // SD-02 Playback loop: real-life 24-hour clock speed (x1 = 1 real sec/sec, x10 = 10 sim secs/sec)
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();

    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const dtSec = Math.min(2, (now - lastTime) / 1000);
      lastTime = now;

      // Real-time 24h progression: 1 simulated second = 1/3600 hour at x1, 10x faster at x10
      const deltaHours = (dtSec * speed) / 3600;

      setSimHour((prev) => {
        const base = prev >= 24 ? 0 : prev;
        const next = base + deltaHours;
        if (next >= 24) {
          setDayIndex((d) => (d + 1) % 7);
          return next - 24;
        }
        return next;
      });
    }, speed === 1 ? 1000 : 100);

    return () => window.clearInterval(intervalId);
  }, [isPlaying, speed]);

  const handleToggleMenu = () => {
    setMenuExpanded((prev) => {
      if (prev) setAlertsOpen(false);
      return !prev;
    });
  };

  // SD-02: Play / Pause
  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      setStatusNote(
        next
          ? `Running real-time 24h · Speed x${speed}`
          : 'Paused · Simulation stopped'
      );
      return next;
    });
  };

  // SD-02: Change speed x1 / x10
  const handleChangeSpeed = (nextSpeed: SimulationSpeed) => {
    setSpeed(nextSpeed);
    setStatusNote(
      isPlaying
        ? `Running real-time 24h · Speed x${nextSpeed}`
        : `Playback speed set to x${nextSpeed} (${nextSpeed === 1 ? 'real-time' : '10x real-time'})`
    );
  };

  // SD-02: Scrub time smoothly across 00:00 -> 24:00
  const handleScrubHour = (hour: number) => {
    setSimHour(hour);
    setStatusNote(`Viewing ${SIMULATION_DAYS[dayIndex].short} ${formatSimHour(hour)}`);
  };

  // SD-02: Jump to selected Day & Hour timestamp
  const handleJumpToTimestamp = (targetDay: number, targetHour: number) => {
    setDayIndex(targetDay);
    setSimHour(targetHour);
    setStatusNote(
      `Jumped to ${SIMULATION_DAYS[targetDay].dateLabel} · ${String(targetHour).padStart(2, '0')}:00`
    );
  };

  const handleCloseHouse = () => {
    controllerRef.current?.clearSelection();
    setSelectedHouseId(null);
  };

  const handleCycleHouse = (dir: -1 | 1) => {
    const idx = selectedHouseId ? HOUSES.findIndex((h) => h.id === selectedHouseId) : 0;
    const next = HOUSES[(idx + dir + HOUSES.length) % HOUSES.length];
    setSelectedHouseId(next.id);
    controllerRef.current?.focusAsset(next.id);
  };

  const handleFocusAsset = (assetId: string) => {
    controllerRef.current?.focusAsset(assetId);
    if (HOUSES.some((h) => h.id === assetId)) {
      setSelectedHouseId(assetId);
    }
  };

  const alertCount = simState.snapshot.activeAlerts.length;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#040D24]">
      {/* Pure Full-Screen 3D Neighborhood Digital Twin */}
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Interactive 3D Digital Twin of Area 1 Neighborhood. Hover a house for a quick summary or click to open full details."
      />

      {/* Single Top Floating Button -> Expands to Dashboard (/dashboard), Simulation Control (bottom dock), Notifications & Alerts */}
      <div className="fixed left-1/2 top-4 z-30 -translate-x-1/2">
        <div
          className="flex items-center gap-1 rounded-full border border-[#3FBFC0]/35 p-1.5 shadow-[0_18px_46px_rgba(3,10,28,0.72)] backdrop-blur-2xl"
          style={{
            background:
              'linear-gradient(145deg, rgba(11, 37, 88, 0.82) 0%, rgba(28, 97, 139, 0.54) 100%)',
          }}
        >
          {!menuExpanded ? (
            <button
              type="button"
              onClick={handleToggleMenu}
              aria-expanded={false}
              aria-label="Open operator menu"
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-semibold text-[#F2FEFF] transition-all hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
            >
              <LayoutGrid className="h-4 w-4 text-[#53F2B8]" aria-hidden="true" />
              <span>Menu</span>
              <span className="h-3.5 w-px bg-[#3FBFC0]/30" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#FFE14D]">
                {isPlaying && (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#53F2B8]" />
                )}
                {simState.formattedTime}
              </span>
              {alertCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500/90 px-1 font-mono text-[9.5px] font-bold text-white">
                  {alertCount}
                </span>
              )}
            </button>
          ) : (
            <motion.nav
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Energy Operator controls"
              className="flex flex-wrap items-center justify-center gap-1"
            >
              {/* Routes to dedicated /dashboard page */}
              <button
                type="button"
                onClick={() =>
                  navigate(`/dashboard?day=${dayIndex}&hour=${simHour.toFixed(2)}`)
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-transparent px-3.5 py-1.5 text-xs font-semibold text-[#D0FEFF]/90 transition-all hover:bg-[#040D24]/45 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#53F2B8]" aria-hidden="true" />
                <span className="whitespace-nowrap">Dashboard</span>
              </button>

              {/* Toggles SD-02 Simulation Control bottom dock */}
              <button
                type="button"
                onClick={() => {
                  setSimDockOpen((v) => !v);
                  setAlertsOpen(false);
                }}
                aria-pressed={simDockOpen}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
                  simDockOpen
                    ? 'border border-[#FFE14D]/55 bg-[#FFE14D]/18 text-[#FFE14D] shadow-[0_0_16px_rgba(255,225,77,0.26)]'
                    : 'border border-transparent text-[#D0FEFF]/90 hover:bg-[#040D24]/45 hover:text-[#F2FEFF]'
                }`}
              >
                <Clock
                  className={`h-3.5 w-3.5 ${simDockOpen ? 'text-[#FFE14D]' : 'text-[#53F2B8]'}`}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">Simulation Control</span>
              </button>

              {/* Toggles Notifications & Alerts popover */}
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                aria-pressed={alertsOpen}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
                  alertsOpen
                    ? 'border border-[#FFE14D]/55 bg-[#FFE14D]/18 text-[#FFE14D] shadow-[0_0_16px_rgba(255,225,77,0.26)]'
                    : 'border border-transparent text-[#D0FEFF]/90 hover:bg-[#040D24]/45 hover:text-[#F2FEFF]'
                }`}
              >
                <Bell
                  className={`h-3.5 w-3.5 ${alertsOpen ? 'text-[#FFE14D]' : 'text-[#53F2B8]'}`}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">Notifications & Alerts</span>
                {alertCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500/90 px-1 font-mono text-[9.5px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleMenu}
                aria-label="Collapse operator menu"
                className="ml-0.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/30 bg-[#040D24]/55 text-[#D0FEFF]/80 transition-colors hover:border-[#FFE14D]/60 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.nav>
          )}
        </div>
      </div>

      {/* Notifications & Alerts Popover */}
      <AnimatePresence>
        {alertsOpen && (
          <NotificationsAlertsPopup
            snapshot={simState.snapshot}
            onSelectAsset={handleFocusAsset}
            onClose={() => setAlertsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* SD-02 Simulation Control Bottom Dock (slides up at the bottom when clicked) */}
      <AnimatePresence>
        {simDockOpen && (
          <SimulationControlPopup
            dayIndex={dayIndex}
            simHour={simHour}
            formattedTime={simState.formattedTime}
            atmosphere={simState.atmosphere}
            isPlaying={isPlaying}
            speed={speed}
            statusNote={statusNote}
            onTogglePlay={handleTogglePlay}
            onChangeSpeed={handleChangeSpeed}
            onScrubHour={handleScrubHour}
            onJumpToTimestamp={handleJumpToTimestamp}
            onClose={() => setSimDockOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Floating Circular Robot Chat AI FAB (bottom-right, hidden while right House Details drawer is open) */}
      <FloatingAiChat
        snapshot={simState.snapshot}
        atmosphere={simState.atmosphere}
        hidden={Boolean(selectedReading)}
      />

      {/* SD-03 opt [Operator hovers over a house] -> Quick House Summary Tooltip */}
      <AnimatePresence>
        {hoveredHouse && hoverSummary && hoveredHouse.id !== selectedHouseId && (
          <motion.div
            key={hoverSummary.id}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            style={{
              left: Math.min(hoveredHouse.x + 16, window.innerWidth - 250),
              top: Math.max(16, hoveredHouse.y - 110),
              background:
                'linear-gradient(150deg, rgba(11, 37, 88, 0.84) 0%, rgba(28, 97, 139, 0.55) 100%)',
            }}
            className="pointer-events-none fixed z-20 w-[232px] rounded-2xl border border-[#3FBFC0]/35 p-3 text-[#F2FEFF] shadow-[0_18px_46px_rgba(3,10,28,0.75)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <CircuitRevealText
                as="span"
                triggerKey={hoverSummary.id}
                delayMs={40}
                circuitHoldMs={420}
                charStepMs={34}
                className="text-xs font-semibold text-[#F2FEFF]"
              >
                {hoverSummary.name}{' '}
                <span className="text-[#FFE14D]">({hoverSummary.code})</span>
              </CircuitRevealText>
              <span className="rounded-full border border-[#53F2B8]/40 bg-[#53F2B8]/14 px-2 py-0.5 text-[9px] font-semibold text-[#53F2B8]">
                {hoverSummary.status}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center font-mono text-[11px]">
              <div className="rounded-lg bg-[#040D24]/55 px-1.5 py-1">
                <div className="text-[9px] font-sans text-[#D0FEFF]/55">Solar</div>
                <div className="font-semibold text-[#FFE14D]">{hoverSummary.solarKw}kW</div>
              </div>
              <div className="rounded-lg bg-[#040D24]/55 px-1.5 py-1">
                <div className="text-[9px] font-sans text-[#D0FEFF]/55">Load</div>
                <div className="font-semibold text-[#F2FEFF]">{hoverSummary.demandKw}kW</div>
              </div>
              <div className="rounded-lg bg-[#040D24]/55 px-1.5 py-1">
                <div className="text-[9px] font-sans text-[#D0FEFF]/55">Net</div>
                <div
                  className={`font-semibold ${
                    hoverSummary.netKw >= 0 ? 'text-[#53F2B8]' : 'text-[#3FBFC0]'
                  }`}
                >
                  {hoverSummary.netKw >= 0 ? `+${hoverSummary.netKw}` : hoverSummary.netKw}
                </div>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] text-[#D0FEFF]/65">
              <span>
                {simState.day.short} · {hoverSummary.simulationTime}
              </span>
              <span className="text-[#53F2B8]">Click for details →</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SD-03 opt [Operator clicks a house] -> Translucent Oceanic House Details Side Panel */}
      <AnimatePresence>
        {selectedReading && (
          <HouseDetailSidePanel
            reading={selectedReading}
            onClose={handleCloseHouse}
            onPrevHouse={() => handleCycleHouse(-1)}
            onNextHouse={() => handleCycleHouse(1)}
            onFocusOnMap={() => selectedHouseId && handleFocusAsset(selectedHouseId)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export default EnergyOperator;
