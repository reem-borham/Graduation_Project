import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sunrise } from 'lucide-react';
import {
  buildNeighborhoodTwin,
  type NeighborhoodTwinController,
} from '../three/buildNeighborhoodTwin';
import type { TwinLightMood } from '../three/buildIsolatedHouseViewer';
import { HOUSES } from '../data/operatorTwinData';
import { houseMonitoringService } from '../services/houseMonitoringService';
import { HouseDetailSidePanel } from '../components/HouseDetailSidePanel';
import { CircuitRevealText } from '../components/CircuitRevealText';
import { useReducedMotion } from '../hooks/useReducedMotion';

const LIGHT_HOURS: Record<TwinLightMood, number> = {
  golden: 17.5,
  night: 21.5,
};

export function EnergyOperator() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<NeighborhoodTwinController | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const [lightMode, setLightMode] = useState<TwinLightMood>('golden');
  const [selectedHouseId, setSelectedHouseId] = useState<string | null>(null);
  const [hoveredHouse, setHoveredHouse] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);

  const simHour = LIGHT_HOURS[lightMode];

  // SD-03: Retrieve house details for the selected house at the current simulation time
  const selectedReading = useMemo(
    () =>
      selectedHouseId
        ? houseMonitoringService.getHouseDetails(selectedHouseId, simHour, lightMode)
        : null,
    [selectedHouseId, simHour, lightMode]
  );

  // SD-03: opt [Operator hovers over a house] -> Display quick house summary
  const hoverSummary = useMemo(
    () =>
      hoveredHouse
        ? houseMonitoringService.getHouseQuickSummary(hoveredHouse.id, simHour)
        : null,
    [hoveredHouse, simHour]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // SD-03: Request digital twin overview on open
    houseMonitoringService.getDigitalTwinOverview(LIGHT_HOURS.golden);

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
    controller.setTimeOfDay('golden');

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [prefersReducedMotion]);

  const handleLightToggle = (mode: TwinLightMood) => {
    setLightMode(mode);
    controllerRef.current?.setTimeOfDay(mode);
  };

  const handleClose = () => {
    controllerRef.current?.clearSelection();
    setSelectedHouseId(null);
  };

  const handleCycleHouse = (dir: -1 | 1) => {
    const idx = selectedHouseId ? HOUSES.findIndex((h) => h.id === selectedHouseId) : 0;
    const next = HOUSES[(idx + dir + HOUSES.length) % HOUSES.length];
    setSelectedHouseId(next.id);
    controllerRef.current?.focusAsset(next.id);
  };

  const handleFocusOnMap = () => {
    if (selectedHouseId) {
      controllerRef.current?.focusAsset(selectedHouseId);
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#040D24]">
      {/* Pure Full-Screen 3D Neighborhood Digital Twin */}
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Interactive 3D Digital Twin of Area 1 Neighborhood. Hover a house for a quick summary or click to open full details."
      />

      {/* Minimal Floating Golden Hour / Night Lighting Toggle */}
      <div
        role="group"
        aria-label="Digital twin lighting mode"
        className="fixed left-4 top-4 z-20 inline-flex items-center gap-1 rounded-full border border-[#3FBFC0]/30 p-1 shadow-[0_14px_38px_rgba(3,10,28,0.65)] backdrop-blur-xl"
        style={{
          background:
            'linear-gradient(145deg, rgba(11, 37, 88, 0.78) 0%, rgba(28, 97, 139, 0.52) 100%)',
        }}
      >
        <button
          type="button"
          onClick={() => handleLightToggle('golden')}
          aria-pressed={lightMode === 'golden'}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
            lightMode === 'golden'
              ? 'border border-[#FFE14D]/55 bg-[#FFE14D]/18 text-[#FFE14D] shadow-[0_0_16px_rgba(255,225,77,0.28)]'
              : 'border border-transparent text-[#D0FEFF]/78 hover:text-[#F2FEFF]'
          }`}
        >
          <Sunrise className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Golden Hour</span>
        </button>

        <button
          type="button"
          onClick={() => handleLightToggle('night')}
          aria-pressed={lightMode === 'night'}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#53F2B8] ${
            lightMode === 'night'
              ? 'border border-[#53F2B8]/55 bg-[#53F2B8]/16 text-[#53F2B8] shadow-[0_0_16px_rgba(83,242,184,0.28)]'
              : 'border border-transparent text-[#D0FEFF]/78 hover:text-[#F2FEFF]'
          }`}
        >
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Night</span>
        </button>
      </div>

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
              <span>Sim · {hoverSummary.simulationTime}</span>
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
            onClose={handleClose}
            onPrevHouse={() => handleCycleHouse(-1)}
            onNextHouse={() => handleCycleHouse(1)}
            onFocusOnMap={handleFocusOnMap}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export default EnergyOperator;
