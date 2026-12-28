export interface HouseProfile {
  id: string;
  code: 'H1' | 'H2' | 'H3' | 'H4';
  name: string;
  address: string;
  style: string;
  roofKwPeak: number;
  breakerBay: string;
  anchor3D: [number, number, number];
  /** 24 hourly baseline demand values (kW) from 00:00 to 23:00 */
  hourlyDemand: number[];
  /** Solar efficiency multiplier (orientation / shading) */
  solarFactor: number;
  hvacShare: number;
  applianceShare: number;
  evShare: number;
}

export interface IncidentAlert {
  id: string;
  assetId: string;
  assetName: string;
  severity: 'warning' | 'critical' | 'info';
  title: string;
  detail: string;
  timeWindow: [number, number];
}

export interface HouseSnapshot {
  profile: HouseProfile;
  solarKw: number;
  demandKw: number;
  netKw: number; // positive = exporting solar, negative = drawing from battery/grid
  nextHourSolarKw: number;
  nextHourDemandKw: number;
  status: 'Exporting' | 'Balanced' | 'High Load' | 'Alert';
  hvacKw: number;
  appliancesKw: number;
  evKw: number;
  hourlySolar: number[];
  alerts: IncidentAlert[];
}

export interface NeighborhoodSnapshot {
  hour: number;
  formattedTime: string;
  totalSolarKw: number;
  totalDemandKw: number;
  netGridKw: number;
  batterySoc: number; // 0..100
  batteryPowerKw: number; // + charging, - discharging
  bess1Soc: number;
  bess2Soc: number;
  nextHour: {
    label: string;
    solarKw: number;
    demandKw: number;
    batterySoc: number;
    gridNetKw: number;
    outlook: 'Surplus Export' | 'Balanced' | 'Peak Watch';
  };
  hourlyTotals: {
    hour: number;
    solarKw: number;
    demandKw: number;
    batterySoc: number;
  }[];
  houses: HouseSnapshot[];
  activeAlerts: IncidentAlert[];
}

// Smooth solar bell curve (0..1) across 24 hours (sunrise ~06:00, peak 13:00, sunset ~19:30)
const SOLAR_CURVE_24H = [
  0, 0, 0, 0, 0, 0,
  0.06, 0.22, 0.45, 0.68, 0.86, 0.96,
  1.0, 0.98, 0.91, 0.79, 0.62, 0.41,
  0.18, 0.04, 0, 0, 0, 0,
];

export const HOUSES: HouseProfile[] = [
  {
    id: 'house-1',
    code: 'H1',
    name: 'Maple Cottage',
    address: '104 Front Avenue',
    style: 'Craftsman Solar Cottage',
    roofKwPeak: 5.2,
    breakerBay: 'Breaker Bay H1',
    anchor3D: [-15.6, 7.6, -7.6],
    solarFactor: 0.96,
    hvacShare: 0.48,
    applianceShare: 0.34,
    evShare: 0.18,
    hourlyDemand: [
      1.1, 1.0, 0.9, 0.9, 1.0, 1.3,
      1.8, 2.4, 2.3, 2.0, 1.9, 2.1,
      2.2, 2.3, 2.4, 2.7, 3.1, 3.6,
      4.1, 3.9, 3.4, 2.8, 2.0, 1.4,
    ],
  },
  {
    id: 'house-2',
    code: 'H2',
    name: 'Cedar Haven',
    address: '108 Front Avenue',
    style: 'Sage Timber Residence',
    roofKwPeak: 5.8,
    breakerBay: 'Breaker Bay H2',
    anchor3D: [16.3, 7.6, -7.6],
    solarFactor: 1.0,
    hvacShare: 0.44,
    applianceShare: 0.31,
    evShare: 0.25,
    hourlyDemand: [
      1.3, 1.1, 1.0, 1.0, 1.1, 1.4,
      2.0, 2.7, 2.5, 2.3, 2.2, 2.4,
      2.6, 2.8, 3.0, 3.3, 3.7, 4.2,
      4.6, 4.3, 3.8, 3.1, 2.3, 1.6,
    ],
  },
  {
    id: 'house-3',
    code: 'H3',
    name: 'Harbor House',
    address: '202 Upper Avenue',
    style: 'Coastal Solar Home',
    roofKwPeak: 4.9,
    breakerBay: 'Breaker Bay H3',
    anchor3D: [-0.5, 7.6, -49.2],
    solarFactor: 0.94,
    hvacShare: 0.52,
    applianceShare: 0.33,
    evShare: 0.15,
    hourlyDemand: [
      0.9, 0.8, 0.8, 0.8, 0.9, 1.1,
      1.6, 2.1, 2.0, 1.8, 1.7, 1.8,
      1.9, 2.0, 2.1, 2.4, 2.8, 3.3,
      3.7, 3.5, 3.0, 2.4, 1.7, 1.2,
    ],
  },
  {
    id: 'house-4',
    code: 'H4',
    name: 'Sunstone Villa',
    address: '206 Upper Avenue',
    style: 'Sandstone Corner Villa',
    roofKwPeak: 6.2,
    breakerBay: 'Breaker Bay H4',
    anchor3D: [20.0, 7.6, -49.2],
    solarFactor: 1.02,
    hvacShare: 0.46,
    applianceShare: 0.29,
    evShare: 0.25,
    hourlyDemand: [
      1.4, 1.2, 1.1, 1.1, 1.2, 1.5,
      2.2, 2.9, 2.8, 2.6, 2.5, 2.7,
      2.9, 3.1, 3.5, 4.0, 4.7, 5.4,
      5.8, 5.1, 4.3, 3.5, 2.6, 1.8,
    ],
  },
];

// Realistic neighborhood incident alerts across all houses & microgrid
export const INCIDENT_ALERTS: IncidentAlert[] = [
  {
    id: 'alert-h4-peak',
    assetId: 'house-4',
    assetName: 'Sunstone Villa',
    severity: 'critical',
    title: 'Evening HVAC & EV Load Spike',
    detail: 'Feeder H4 approaching 5.8 kW peak threshold; battery bank assisting voltage stability.',
    timeWindow: [16, 20.5],
  },
  {
    id: 'alert-h4-night-ev',
    assetId: 'house-4',
    assetName: 'Sunstone Villa',
    severity: 'warning',
    title: 'Sustained Night EV Charging Draw',
    detail: 'Level-2 home charger drawing 3.5 kW after sunset; BESS-02 balancing feeder H4.',
    timeWindow: [20.5, 23.5],
  },
  {
    id: 'alert-h1-ramp',
    assetId: 'house-1',
    assetName: 'Maple Cottage',
    severity: 'warning',
    title: 'Golden-Hour Solar Ramp-Down',
    detail: 'South rooftop PV array ramping down -1.4 kW/hr while evening HVAC load rises.',
    timeWindow: [15.5, 18.5],
  },
  {
    id: 'alert-h2-ev',
    assetId: 'house-2',
    assetName: 'Cedar Haven',
    severity: 'warning',
    title: 'High Evening Feeder Draw',
    detail: 'Sustained 4.2+ kW draw detected on Breaker Bay H2 during twilight ramp.',
    timeWindow: [17, 22.0],
  },
  {
    id: 'alert-h3-meter',
    assetId: 'house-3',
    assetName: 'Harbor House',
    severity: 'info',
    title: 'Heat-Pump Thermal Buffer Active',
    detail: 'Automated low-tariff thermal pre-conditioning running smoothly on Smart Meter H3.',
    timeWindow: [20.0, 23.5],
  },
  {
    id: 'alert-bess-night',
    assetId: 'battery-yard',
    assetName: 'Community Battery Bank',
    severity: 'info',
    title: 'Night Islanding Discharge',
    detail: 'BESS-01 & BESS-02 supplying 100% of cottage & courtyard night demand.',
    timeWindow: [19.5, 24],
  },
  {
    id: 'alert-bess-low',
    assetId: 'battery-yard',
    assetName: 'Community Battery Bank',
    severity: 'warning',
    title: 'Pre-Dawn Reserve Watch',
    detail: 'Combined SoC dipped below 48%; awaiting sunrise PV recharge at 06:15.',
    timeWindow: [0, 6.5],
  },
];

// Precompute 24-hour neighborhood battery SoC trajectory so graphs & live readout stay physically coherent
const BATTERY_CAPACITY_KWH = 120; // Usable fast-cycle microgrid reserve for vivid daily swing

function sampleSeries(arr: number[], hourFloat: number): number {
  const h = ((hourFloat % 24) + 24) % 24;
  const i0 = Math.floor(h);
  const i1 = (i0 + 1) % 24;
  const f = h - i0;
  return arr[i0] + (arr[i1] - arr[i0]) * f;
}

const HOURLY_BASE = (() => {
  const rows: { hour: number; solarKw: number; demandKw: number; batterySoc: number }[] = [];
  let soc = 52; // Midnight start (%)
  for (let h = 0; h < 24; h++) {
    let solar = 0;
    let demand = 0.65; // Courtyard fountain, bollards & common area baseline
    for (const house of HOUSES) {
      solar += house.roofKwPeak * house.solarFactor * SOLAR_CURVE_24H[h];
      demand += house.hourlyDemand[h];
    }
    const net = solar - demand;
    const batteryFlow = Math.max(-11, Math.min(12, net * 0.85));
    soc = Math.max(24, Math.min(96, soc + (batteryFlow / BATTERY_CAPACITY_KWH) * 100));
    rows.push({
      hour: h,
      solarKw: Number(solar.toFixed(1)),
      demandKw: Number(demand.toFixed(1)),
      batterySoc: Math.round(soc),
    });
  }
  return rows;
})();

export function formatSimHour(hourFloat: number): string {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const hh = Math.floor(wrapped);
  const mm = Math.round((wrapped - hh) * 60) % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getNeighborhoodSnapshot(hourFloat: number): NeighborhoodSnapshot {
  const h = ((hourFloat % 24) + 24) % 24;
  const nextH = (h + 1) % 24;
  const solarFactorNow = sampleSeries(SOLAR_CURVE_24H, h);
  const solarFactorNext = sampleSeries(SOLAR_CURVE_24H, nextH);

  const activeAlerts = INCIDENT_ALERTS.filter(
    (a) => h >= a.timeWindow[0] && h <= a.timeWindow[1]
  );

  const houses: HouseSnapshot[] = HOUSES.map((profile) => {
    const solarKw = Number((profile.roofKwPeak * profile.solarFactor * solarFactorNow).toFixed(1));
    const demandKw = Number(sampleSeries(profile.hourlyDemand, h).toFixed(1));
    const netKw = Number((solarKw - demandKw).toFixed(1));
    const nextHourSolarKw = Number(
      (profile.roofKwPeak * profile.solarFactor * solarFactorNext).toFixed(1)
    );
    const nextHourDemandKw = Number(sampleSeries(profile.hourlyDemand, nextH).toFixed(1));
    const houseAlerts = activeAlerts.filter((a) => a.assetId === profile.id);

    let status: HouseSnapshot['status'] = 'Balanced';
    if (houseAlerts.some((a) => a.severity === 'critical')) {
      status = 'Alert';
    } else if (demandKw >= 4.2) {
      status = 'High Load';
    } else if (netKw > 0.6) {
      status = 'Exporting';
    }

    const hourlySolar = SOLAR_CURVE_24H.map((f) =>
      Number((profile.roofKwPeak * profile.solarFactor * f).toFixed(1))
    );

    return {
      profile,
      solarKw,
      demandKw,
      netKw,
      nextHourSolarKw,
      nextHourDemandKw,
      status,
      hvacKw: Number((demandKw * profile.hvacShare).toFixed(1)),
      appliancesKw: Number((demandKw * profile.applianceShare).toFixed(1)),
      evKw: Number((demandKw * profile.evShare).toFixed(1)),
      hourlySolar,
      alerts: houseAlerts,
    };
  });

  const totalSolarKw = Number(
    houses.reduce((sum, item) => sum + item.solarKw, 0).toFixed(1)
  );
  const totalDemandKw = Number(
    (houses.reduce((sum, item) => sum + item.demandKw, 0) + 0.65).toFixed(1)
  );
  const netBalance = totalSolarKw - totalDemandKw;
  const batterySoc = Math.round(
    sampleSeries(
      HOURLY_BASE.map((r) => r.batterySoc),
      h
    )
  );
  const batteryPowerKw = Number(Math.max(-11, Math.min(12, netBalance * 0.85)).toFixed(1));
  const netGridKw = Number((netBalance - batteryPowerKw).toFixed(1));

  // Next-hour prediction (+1h)
  const nextSolarKw = Number(
    houses.reduce((sum, item) => sum + item.nextHourSolarKw, 0).toFixed(1)
  );
  const nextDemandKw = Number(
    (houses.reduce((sum, item) => sum + item.nextHourDemandKw, 0) + 0.65).toFixed(1)
  );
  const nextSoc = Math.round(
    sampleSeries(
      HOURLY_BASE.map((r) => r.batterySoc),
      nextH
    )
  );
  const nextBalance = nextSolarKw - nextDemandKw;
  const nextGridNetKw = Number((nextBalance - Math.max(-11, Math.min(12, nextBalance * 0.85))).toFixed(1));
  const outlook: NeighborhoodSnapshot['nextHour']['outlook'] =
    nextDemandKw >= 16.5 ? 'Peak Watch' : nextSolarKw > nextDemandKw + 1 ? 'Surplus Export' : 'Balanced';

  return {
    hour: h,
    formattedTime: formatSimHour(h),
    totalSolarKw,
    totalDemandKw,
    netGridKw,
    batterySoc,
    batteryPowerKw,
    bess1Soc: Math.min(99, batterySoc + 2),
    bess2Soc: Math.max(18, batterySoc - 2),
    nextHour: {
      label: formatSimHour(nextH),
      solarKw: nextSolarKw,
      demandKw: nextDemandKw,
      batterySoc: nextSoc,
      gridNetKw: nextGridNetKw,
      outlook,
    },
    hourlyTotals: HOURLY_BASE,
    houses,
    activeAlerts,
  };
}
