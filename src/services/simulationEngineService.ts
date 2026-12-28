import {
  getNeighborhoodSnapshot,
  type NeighborhoodSnapshot,
} from '../data/operatorTwinData';

export type SimulationSpeed = 1 | 10;
export type AtmospherePhase = 'Night' | 'Morning' | 'Midday' | 'Golden Hour';

export interface SimulationDayInfo {
  index: number; // 0..6
  short: string;
  label: string;
  dateLabel: string;
  demandFactor: number;
  solarFactor: number;
}

export const SIMULATION_DAYS: SimulationDayInfo[] = [
  { index: 0, short: 'Mon', label: 'Monday', dateLabel: 'Day 1 · Mon', demandFactor: 0.96, solarFactor: 1.03 },
  { index: 1, short: 'Tue', label: 'Tuesday', dateLabel: 'Day 2 · Tue', demandFactor: 0.99, solarFactor: 0.92 },
  { index: 2, short: 'Wed', label: 'Wednesday', dateLabel: 'Day 3 · Wed', demandFactor: 1.01, solarFactor: 0.98 },
  { index: 3, short: 'Thu', label: 'Thursday', dateLabel: 'Day 4 · Thu', demandFactor: 0.98, solarFactor: 1.05 },
  { index: 4, short: 'Fri', label: 'Friday', dateLabel: 'Day 5 · Fri', demandFactor: 1.04, solarFactor: 0.86 },
  { index: 5, short: 'Sat', label: 'Saturday', dateLabel: 'Day 6 · Sat', demandFactor: 1.09, solarFactor: 1.04 },
  { index: 6, short: 'Sun', label: 'Sunday', dateLabel: 'Day 7 · Sun', demandFactor: 1.05, solarFactor: 1.0 },
];

export function getAtmospherePhase(hourFloat: number): AtmospherePhase {
  const h = ((hourFloat % 24) + 24) % 24;
  if (h >= 6 && h < 11.5) return 'Morning';
  if (h >= 11.5 && h < 16) return 'Midday';
  if (h >= 16 && h < 19.5) return 'Golden Hour';
  return 'Night';
}

export function formatSimHour(hourFloat: number, includeSeconds = false): string {
  if (hourFloat >= 24) return includeSeconds ? '24:00:00' : '24:00';
  const totalSec = Math.floor((((hourFloat % 24) + 24) % 24) * 3600);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const hhmm = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  return includeSeconds ? `${hhmm}:${String(secs).padStart(2, '0')}` : hhmm;
}

export interface SimulationStepState {
  dayIndex: number;
  day: SimulationDayInfo;
  hour: number;
  formattedTime: string;
  atmosphere: AtmospherePhase;
  snapshot: NeighborhoodSnapshot;
}

/**
 * Models the Simulation Engine (Backend) from SD-02 – Simulation Control:
 * - Start / Pause simulation playback
 * - Set playback speed (x1 or x10)
 * - Jump to selected Day & Hour and retrieve synchronized readings
 */
export const simulationEngineService = {
  retrieveReadings(dayIndex: number, hourFloat: number): SimulationStepState {
    const safeDay = ((dayIndex % SIMULATION_DAYS.length) + SIMULATION_DAYS.length) % SIMULATION_DAYS.length;
    const safeHour = ((hourFloat % 24) + 24) % 24;
    const day = SIMULATION_DAYS[safeDay];
    const snapshot = getNeighborhoodSnapshot(safeHour);

    return {
      dayIndex: safeDay,
      day,
      hour: safeHour,
      formattedTime: formatSimHour(hourFloat >= 24 ? 24 : safeHour, true),
      atmosphere: getAtmospherePhase(safeHour),
      snapshot,
    };
  },
};
