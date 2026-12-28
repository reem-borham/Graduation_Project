import {
  getNeighborhoodSnapshot,
  type HouseSnapshot,
  type NeighborhoodSnapshot,
} from '../data/operatorTwinData';
import {
  getAtmospherePhase,
  SIMULATION_DAYS,
  type AtmospherePhase,
} from './simulationEngineService';

export interface HouseQuickSummary {
  id: string;
  code: string;
  name: string;
  status: HouseSnapshot['status'];
  solarKw: number;
  demandKw: number;
  netKw: number;
  hasAlert: boolean;
  simulationTime: string;
}

export interface HistoricalDataPoint {
  label: string;
  fullLabel: string;
  consumption: number;
  solar: number;
  net: number;
}

export interface HouseHistoryBundle {
  hourly24h: HistoricalDataPoint[];
  daily7d: HistoricalDataPoint[];
  weekly30d: HistoricalDataPoint[];
  peakHourLabel: string;
  peakDemandKw: number;
  solarSelfSupplyPct: number;
}

export interface HouseDetailedReading {
  house: HouseSnapshot;
  batterySoc: number;
  dayIndex: number;
  dayLabel: string;
  simulationHour: number;
  simulationTime: string;
  atmospherePhase: AtmospherePhase;
  voltageV: string;
  powerFactor: string;
  meterId: string;
  dailySolarKwh: string;
  dailyLoadKwh: string;
  history: HouseHistoryBundle;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_LOAD_MODS = [0.95, 0.98, 1.02, 0.97, 1.06, 1.14, 1.09];
const DAY_SOLAR_MODS = [1.04, 0.88, 0.96, 1.08, 0.79, 1.05, 1.0];

const WEEK_LOAD_MODS = [0.96, 1.01, 1.05, 1.0];
const WEEK_SOLAR_MODS = [0.92, 1.03, 0.97, 1.04];

function buildHouseHistory(house: HouseSnapshot, houseIdx: number): HouseHistoryBundle {
  const hourly24h: HistoricalDataPoint[] = house.profile.hourlyDemand.map((load, hr) => {
    const solar = Number(house.hourlySolar[hr].toFixed(2));
    const consumption = Number(load.toFixed(2));
    return {
      label: `${String(hr).padStart(2, '0')}:00`,
      fullLabel: `${String(hr).padStart(2, '0')}:00 – ${String((hr + 1) % 24).padStart(2, '0')}:00`,
      consumption,
      solar,
      net: Number((solar - consumption).toFixed(2)),
    };
  });

  const baseDailyLoad = house.profile.hourlyDemand.reduce((a, b) => a + b, 0);
  const baseDailySolar = house.hourlySolar.reduce((a, b) => a + b, 0);

  const daily7d: HistoricalDataPoint[] = WEEKDAYS.map((day, idx) => {
    const phaseShift = ((idx + houseIdx) % 7);
    const consumption = Number((baseDailyLoad * DAY_LOAD_MODS[phaseShift]).toFixed(1));
    const solar = Number((baseDailySolar * DAY_SOLAR_MODS[phaseShift]).toFixed(1));
    return {
      label: day,
      fullLabel: `${day} (Past 7d)`,
      consumption,
      solar,
      net: Number((solar - consumption).toFixed(1)),
    };
  });

  const weekly30d: HistoricalDataPoint[] = [0, 1, 2, 3].map((wk) => {
    const modIdx = (wk + houseIdx) % 4;
    const consumption = Number((baseDailyLoad * 7 * WEEK_LOAD_MODS[modIdx]).toFixed(0));
    const solar = Number((baseDailySolar * 7 * WEEK_SOLAR_MODS[modIdx]).toFixed(0));
    return {
      label: `Wk ${wk + 1}`,
      fullLabel: `Week ${wk + 1} (30-Day History)`,
      consumption,
      solar,
      net: Number((solar - consumption).toFixed(0)),
    };
  });

  let peakHr = 0;
  let peakDemandKw = 0;
  house.profile.hourlyDemand.forEach((v, hr) => {
    if (v > peakDemandKw) {
      peakDemandKw = v;
      peakHr = hr;
    }
  });

  const solarSelfSupplyPct = Math.min(
    100,
    Math.round((baseDailySolar / Math.max(0.1, baseDailyLoad)) * 100)
  );

  return {
    hourly24h,
    daily7d,
    weekly30d,
    peakHourLabel: `${String(peakHr).padStart(2, '0')}:00`,
    peakDemandKw: Number(peakDemandKw.toFixed(1)),
    solarSelfSupplyPct,
  };
}

/**
 * Models the House Monitoring Service from SD-03 (3D Digital Twin Monitoring):
 * 1. Request Digital twin overview -> Retrieve houses & current readings
 * 2. Hover over house -> Display quick house summary
 * 3. Click house -> Retrieve selected house readings, historical curves & active alerts
 */
export const houseMonitoringService = {
  getDigitalTwinOverview(simHour: number): NeighborhoodSnapshot {
    return getNeighborhoodSnapshot(simHour);
  },

  getHouseQuickSummary(houseId: string, simHour: number): HouseQuickSummary | null {
    const snap = getNeighborhoodSnapshot(simHour);
    const h = snap.houses.find((item) => item.profile.id === houseId);
    if (!h) return null;
    return {
      id: h.profile.id,
      code: h.profile.code,
      name: h.profile.name,
      status: h.status,
      solarKw: h.solarKw,
      demandKw: h.demandKw,
      netKw: h.netKw,
      hasAlert: h.alerts.length > 0,
      simulationTime: snap.formattedTime,
    };
  },

  getHouseDetails(
    houseId: string,
    simHour: number,
    dayIndex = 0
  ): HouseDetailedReading | null {
    const snap = getNeighborhoodSnapshot(simHour);
    const houseIdx = snap.houses.findIndex((item) => item.profile.id === houseId);
    if (houseIdx < 0) return null;
    const house = snap.houses[houseIdx];
    const safeDay = ((dayIndex % SIMULATION_DAYS.length) + SIMULATION_DAYS.length) % SIMULATION_DAYS.length;
    const dayInfo = SIMULATION_DAYS[safeDay];

    const houseNum = house.profile.code.replace('H', '');
    const dailySolarKwh = house.hourlySolar.reduce((acc, v) => acc + v, 0).toFixed(1);
    const dailyLoadKwh = house.profile.hourlyDemand.reduce((acc, v) => acc + v, 0).toFixed(1);
    const voltage = (230.2 + (house.netKw >= 0 ? 0.8 : -0.9) + Number(houseNum) * 0.1).toFixed(1);

    return {
      house,
      batterySoc: snap.batterySoc,
      dayIndex: safeDay,
      dayLabel: dayInfo.short,
      simulationHour: snap.hour,
      simulationTime: snap.formattedTime,
      atmospherePhase: getAtmospherePhase(snap.hour),
      voltageV: `${voltage} V`,
      powerFactor: house.demandKw > 4 ? '0.96' : '0.99',
      meterId: `SM-A1-0${houseNum}`,
      dailySolarKwh: `${dailySolarKwh} kWh`,
      dailyLoadKwh: `${dailyLoadKwh} kWh`,
      history: buildHouseHistory(house, houseIdx),
    };
  },
};
