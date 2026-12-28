import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Moon,
  Pause,
  Play,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  SIMULATION_DAYS,
  type AtmospherePhase,
  type SimulationSpeed,
} from '../services/simulationEngineService';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface SimulationControlPopupProps {
  dayIndex: number;
  simHour: number;
  formattedTime: string;
  atmosphere: AtmospherePhase;
  isPlaying: boolean;
  speed: SimulationSpeed;
  statusNote: string;
  onTogglePlay: () => void;
  onChangeSpeed: (speed: SimulationSpeed) => void;
  onScrubHour: (hour: number) => void;
  onJumpToTimestamp: (dayIndex: number, hour: number) => void;
  onClose: () => void;
}

const ATMOSPHERE_ICON: Record<AtmospherePhase, typeof Sun> = {
  Morning: Sunrise,
  Midday: Sun,
  'Golden Hour': Sunset,
  Night: Moon,
};

/**
 * SD-02 – Simulation Control bottom dock:
 * - Play / Pause simulation
 * - Playback speed selector (x1 / x10)
 * - Continuous 24h timeline scrubber (drives Night -> Morning -> Midday -> Golden Hour -> Night)
 * - Jump to Day & Hour timestamp controls
 */
export function SimulationControlPopup({
  dayIndex,
  simHour,
  formattedTime,
  atmosphere,
  isPlaying,
  speed,
  statusNote,
  onTogglePlay,
  onChangeSpeed,
  onScrubHour,
  onJumpToTimestamp,
  onClose,
}: SimulationControlPopupProps) {
  const prefersReducedMotion = useReducedMotion();
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpDay, setJumpDay] = useState(dayIndex);
  const [jumpHour, setJumpHour] = useState(Math.floor(simHour));

  useEffect(() => {
    setJumpDay(dayIndex);
  }, [dayIndex]);

  useEffect(() => {
    setJumpHour(Math.floor(simHour));
  }, [Math.floor(simHour)]);

  const PhaseIcon = ATMOSPHERE_ICON[atmosphere];
  const currentDay = SIMULATION_DAYS[dayIndex] ?? SIMULATION_DAYS[0];

  const handleApplyJump = () => {
    onJumpToTimestamp(jumpDay, jumpHour);
    setJumpOpen(false);
  };

  return (
    <motion.section
      initial={prefersReducedMotion ? false : { opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, y: 28 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Simulation Control"
      className="fixed bottom-4 left-1/2 z-30 w-[calc(100vw-1.5rem)] max-w-[780px] -translate-x-1/2"
    >
      {/* Optional SD-02 Jump to Day / Hour Popover anchored directly above the bottom dock */}
      {jumpOpen && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="mx-auto mb-2.5 flex w-full max-w-[440px] flex-wrap items-center gap-2 rounded-2xl border border-[#3FBFC0]/35 px-3.5 py-2.5 text-[#F2FEFF] shadow-[0_18px_46px_rgba(3,10,28,0.82)] backdrop-blur-2xl"
          style={{
            background:
              'linear-gradient(150deg, rgba(11, 37, 88, 0.88) 0%, rgba(28, 97, 139, 0.62) 100%)',
          }}
        >
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#FFE14D]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Jump
          </span>

          <select
            aria-label="Select simulation day"
            value={jumpDay}
            onChange={(e) => setJumpDay(Number(e.target.value))}
            className="flex-1 rounded-xl border border-[#3FBFC0]/30 bg-[#040D24]/75 px-2.5 py-1.5 text-xs font-medium text-[#F2FEFF] focus:border-[#53F2B8] focus:outline-none"
          >
            {SIMULATION_DAYS.map((d) => (
              <option key={d.index} value={d.index} className="bg-[#040D24] text-[#F2FEFF]">
                {d.dateLabel}
              </option>
            ))}
          </select>

          <select
            aria-label="Select simulation hour"
            value={jumpHour}
            onChange={(e) => setJumpHour(Number(e.target.value))}
            className="w-24 rounded-xl border border-[#3FBFC0]/30 bg-[#040D24]/75 px-2.5 py-1.5 font-mono text-xs font-medium text-[#F2FEFF] focus:border-[#53F2B8] focus:outline-none"
          >
            {Array.from({ length: 24 }, (_, hr) => (
              <option key={hr} value={hr} className="bg-[#040D24] text-[#F2FEFF]">
                {String(hr).padStart(2, '0')}:00
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleApplyJump}
            className="cursor-pointer rounded-xl border border-[#FFE14D]/55 bg-[#FFE14D]/18 px-3.5 py-1.5 text-xs font-semibold text-[#FFE14D] transition-colors hover:bg-[#FFE14D]/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            Go
          </button>
        </motion.div>
      )}

      {/* Sleek Bottom Simulation Control Bar */}
      <div
        className="relative overflow-hidden rounded-[22px] border border-[#3FBFC0]/35 px-3.5 py-2.5 text-[#F2FEFF] shadow-[0_24px_70px_rgba(3,10,28,0.82)] backdrop-blur-2xl sm:px-4"
        style={{
          background:
            'linear-gradient(145deg, rgba(11, 37, 88, 0.84) 0%, rgba(28, 97, 139, 0.56) 52%, rgba(6, 20, 52, 0.88) 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#53F2B8]/60 to-transparent"
        />

        <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap sm:gap-3">
          {/* SD-02: Play / Pause Button */}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
              isPlaying
                ? 'border-[#FFE14D]/60 bg-[#FFE14D]/20 text-[#FFE14D] shadow-[0_0_16px_rgba(255,225,77,0.3)]'
                : 'border-[#53F2B8]/50 bg-[#1C618B]/80 text-[#F2FEFF] shadow-[0_0_16px_rgba(83,242,184,0.28)] hover:border-[#FFE14D]/60'
            }`}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {/* Live Day + Time + Sky Phase Readout */}
          <div className="flex shrink-0 items-center gap-2 rounded-full border border-[#3FBFC0]/25 bg-[#040D24]/55 px-3 py-1">
            <PhaseIcon className="h-3.5 w-3.5 text-[#FFE14D]" aria-hidden="true" />
            <span className="font-mono text-xs font-bold text-[#F2FEFF]">
              {currentDay.short} {formattedTime}
            </span>
            <span className="hidden text-[10px] text-[#53F2B8] md:inline">
              · {atmosphere}
            </span>
          </div>

          {/* Continuous 24-Hour Time Scrubber (00:00 -> 24:00) */}
          <div className="min-w-[160px] flex-1 px-1">
            <div className="relative flex items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none h-2 w-full rounded-full border border-[#3FBFC0]/30"
                style={{
                  background:
                    'linear-gradient(90deg, #061333 0%, #0b2558 21%, #4ea8d8 32%, #86d3f5 50%, #f5b95b 71%, #e88842 78%, #102a5c 86%, #061333 100%)',
                }}
              />
              <input
                type="range"
                min={0}
                max={24}
                step={0.05}
                value={simHour}
                onChange={(e) => onScrubHour(Number(e.target.value))}
                aria-label="Simulated time (24-hour format)"
                className="absolute inset-x-0 h-4 w-full cursor-pointer appearance-none bg-transparent accent-[#FFE14D]"
              />
            </div>
            <div className="mt-1 flex items-center justify-between font-mono text-[9.5px] text-[#D0FEFF]/68">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span className="text-[#FFE14D]/90">18:00</span>
              <span>24:00</span>
            </div>
          </div>

          {/* SD-02: Speed Selector (x1 / x10) */}
          <div
            role="group"
            aria-label="Simulation speed"
            className="flex shrink-0 items-center gap-0.5 rounded-full border border-[#3FBFC0]/25 bg-[#040D24]/60 p-0.5"
          >
            {([1, 10] as const).map((val) => {
              const active = speed === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeSpeed(val)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
                    active
                      ? 'bg-[#1C618B] text-[#53F2B8] shadow-[0_0_10px_rgba(83,242,184,0.3)]'
                      : 'text-[#D0FEFF]/68 hover:text-[#F2FEFF]'
                  }`}
                >
                  x{val}
                </button>
              );
            })}
          </div>

          {/* SD-02: Jump to Day & Hour Toggle Button */}
          <button
            type="button"
            onClick={() => setJumpOpen((v) => !v)}
            aria-expanded={jumpOpen}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] ${
              jumpOpen
                ? 'border-[#FFE14D]/55 bg-[#FFE14D]/18 text-[#FFE14D]'
                : 'border-[#3FBFC0]/28 bg-[#040D24]/55 text-[#D0FEFF]/88 hover:border-[#FFE14D]/55 hover:text-[#FFE14D]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Jump</span>
          </button>

          {/* Dismiss Bottom Dock */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulation controls"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/28 bg-[#040D24]/55 text-[#D0FEFF]/80 transition-colors hover:border-[#FFE14D]/65 hover:text-[#FFE14D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Subtle SD-02 Engine State Indicator Line */}
        <div className="mt-1.5 flex items-center justify-between border-t border-[#3FBFC0]/15 pt-1.5 font-mono text-[10px] text-[#D0FEFF]/62">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isPlaying ? 'animate-pulse bg-[#53F2B8]' : 'bg-[#3FBFC0]/60'
              }`}
            />
            {statusNote}
          </span>
          <span className="text-[#53F2B8]/85">{currentDay.dateLabel}</span>
        </div>
      </div>
    </motion.section>
  );
}
