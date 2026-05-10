import type { RefrigerantProps } from "./refrigerants";

export interface CycleInputs {
  refrigerant: RefrigerantProps;
  tEvapC: number;       // evaporation temperature, °C
  tCondC: number;       // condensation temperature, °C
  superheatK: number;   // superheat at evaporator outlet, K
  subcoolK: number;     // subcooling at condenser outlet, K
  coolingLoadKW: number; // required refrigeration capacity, kW
  hoursPerDay: number;
  electricityRate: number; // currency per kWh
}

export interface CycleState {
  T: number;  // °C
  P: number;  // kPa
  h: number;  // kJ/kg
  s: number;  // kJ/kg.K
  label: string;
}

export interface CycleResult {
  states: CycleState[];        // 1..4 (and 1', 3' for SH/SC)
  cop: number;
  copCarnot: number;
  efficiency: number;          // cycle / carnot
  qEvapKJ: number;             // kJ/kg
  qCondKJ: number;             // kJ/kg
  wCompKJ: number;             // kJ/kg
  massFlow: number;            // kg/s
  compressorPowerKW: number;
  refrigerationKW: number;
  condenserKW: number;
  dailyEnergyKWh: number;
  yearlyEnergyKWh: number;
  yearlyCost: number;
  pressureRatio: number;
}

/** Saturation pressure in kPa from Antoine-like coefficients. */
export function pSat(r: RefrigerantProps, tC: number): number {
  const T = tC + 273.15;
  const { A, B, C } = r.antoine;
  return Math.pow(10, A - B / (T + C));
}

/** Latent heat of vaporization (kJ/kg) at temperature T(°C). */
export function hfg(r: RefrigerantProps, tC: number): number {
  return Math.max(40, r.hfg0 + r.hfgSlope * tC);
}

/** Saturated liquid enthalpy at T(°C), referenced to hLiq0 at 0°C. */
export function hLiqSat(r: RefrigerantProps, tC: number): number {
  return r.hLiq0 + r.cpLiquid * tC;
}

/** Saturated vapor enthalpy at T(°C). */
export function hVapSat(r: RefrigerantProps, tC: number): number {
  return hLiqSat(r, tC) + hfg(r, tC);
}

/** Saturated vapor entropy approximation (kJ/kg.K). */
export function sVapSat(r: RefrigerantProps, tC: number): number {
  const T = tC + 273.15;
  return r.cpVapor * Math.log(T / 273.15) + hfg(r, tC) / T + 1.0;
}

export function simulateCycle(input: CycleInputs): CycleResult {
  const { refrigerant: r, tEvapC, tCondC, superheatK, subcoolK, coolingLoadKW } =
    input;

  const pEvap = pSat(r, tEvapC);
  const pCond = pSat(r, tCondC);

  // State 1: superheated vapor leaving evaporator
  const t1 = tEvapC + superheatK;
  const h1 = hVapSat(r, tEvapC) + r.cpVapor * superheatK;
  const s1 = sVapSat(r, tEvapC) + r.cpVapor * Math.log((t1 + 273.15) / (tEvapC + 273.15));

  // State 2: compressor outlet (isentropic) approximated via polytropic temperature rise
  // T2/T1 = (P2/P1)^((k-1)/k)
  const ratio = pCond / pEvap;
  const t2K = (t1 + 273.15) * Math.pow(ratio, (r.k - 1) / r.k);
  const t2 = t2K - 273.15;
  const h2s = h1 + r.cpVapor * (t2 - t1);
  // account for isentropic compressor efficiency
  const etaIsen = r.efficiencyFactor;
  const h2 = h1 + (h2s - h1) / etaIsen;
  const s2 = s1; // ideal reference; real state slightly higher

  // State 3: condenser outlet (subcooled liquid)
  const t3 = tCondC - subcoolK;
  const h3 = hLiqSat(r, tCondC) - r.cpLiquid * subcoolK;
  const s3 = (r.cpLiquid * Math.log((t3 + 273.15) / 273.15));

  // State 4: after expansion (isenthalpic), saturated mixture at evap pressure
  const h4 = h3;
  const s4 = s3 + (h4 - hLiqSat(r, tEvapC)) / (tEvapC + 273.15);

  const qEvapKJ = h1 - h4;
  const wCompKJ = h2 - h1;
  const qCondKJ = h2 - h3;

  const cop = qEvapKJ / wCompKJ;
  const tEvapK = tEvapC + 273.15;
  const tCondK = tCondC + 273.15;
  const copCarnot = tEvapK / Math.max(0.1, tCondK - tEvapK);
  const efficiency = cop / copCarnot;

  const massFlow = coolingLoadKW / qEvapKJ; // kg/s
  const compressorPowerKW = massFlow * wCompKJ;
  const condenserKW = massFlow * qCondKJ;
  const dailyEnergyKWh = compressorPowerKW * input.hoursPerDay;
  const yearlyEnergyKWh = dailyEnergyKWh * 365;
  const yearlyCost = yearlyEnergyKWh * input.electricityRate;

  const states: CycleState[] = [
    { T: t1, P: pEvap, h: h1, s: s1, label: "1 — Evap. outlet (SH)" },
    { T: t2, P: pCond, h: h2, s: s2, label: "2 — Compressor outlet" },
    { T: t3, P: pCond, h: h3, s: s3, label: "3 — Condenser outlet (SC)" },
    { T: tEvapC, P: pEvap, h: h4, s: s4, label: "4 — Expansion outlet" },
  ];

  return {
    states,
    cop,
    copCarnot,
    efficiency,
    qEvapKJ,
    qCondKJ,
    wCompKJ,
    massFlow,
    compressorPowerKW,
    refrigerationKW: coolingLoadKW,
    condenserKW,
    dailyEnergyKWh,
    yearlyEnergyKWh,
    yearlyCost,
    pressureRatio: ratio,
  };
}

/** Sweep COP across a range of one variable, holding others constant. */
export function sweep(
  base: CycleInputs,
  field: "tEvapC" | "tCondC",
  range: number[]
) {
  return range.map((v) => {
    const result = simulateCycle({ ...base, [field]: v });
    return {
      x: v,
      cop: Number(result.cop.toFixed(3)),
      power: Number(result.compressorPowerKW.toFixed(3)),
      capacity: Number(result.refrigerationKW.toFixed(3)),
    };
  });
}