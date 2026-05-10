// Built-in refrigerant property dataset.
// Values are simplified engineering approximations suitable for educational
// vapor-compression cycle simulation. Each refrigerant exposes coefficients
// used by the saturation/enthalpy approximations in lib/thermo.ts.

export interface RefrigerantProps {
  id: string;
  name: string;
  formula: string;
  gwp: number;
  odp: number;
  // Antoine-like saturation: log10(P[kPa]) = A - B/(T[K]+C)
  antoine: { A: number; B: number; C: number };
  // Latent heat at reference (kJ/kg) and slope wrt T(C)
  hfg0: number;
  hfgSlope: number;
  // Specific heats (kJ/kg.K)
  cpLiquid: number;
  cpVapor: number;
  // Reference saturated liquid enthalpy at 0°C (kJ/kg)
  hLiq0: number;
  // Isentropic exponent (k = cp/cv) approx for vapor
  k: number;
  // Vapor specific volume reference at 0°C, 1 atm equivalent (m3/kg)
  vRef: number;
  efficiencyFactor: number; // relative isentropic efficiency baseline
  color: string;
}

export const REFRIGERANTS: RefrigerantProps[] = [
  {
    id: "R134a",
    name: "R-134a",
    formula: "CH2FCF3",
    gwp: 1430,
    odp: 0,
    antoine: { A: 6.789, B: 1212.0, C: -33.0 },
    hfg0: 198,
    hfgSlope: -0.85,
    cpLiquid: 1.34,
    cpVapor: 0.92,
    hLiq0: 200,
    k: 1.12,
    vRef: 0.073,
    efficiencyFactor: 0.78,
    color: "oklch(0.78 0.15 200)",
  },
  {
    id: "R290",
    name: "R-290 (Propane)",
    formula: "C3H8",
    gwp: 3,
    odp: 0,
    antoine: { A: 6.81, B: 803.81, C: -26.11 },
    hfg0: 425,
    hfgSlope: -1.6,
    cpLiquid: 2.5,
    cpVapor: 1.7,
    hLiq0: 200,
    k: 1.13,
    vRef: 0.16,
    efficiencyFactor: 0.83,
    color: "oklch(0.74 0.17 155)",
  },
  {
    id: "R744",
    name: "R-744 (CO₂)",
    formula: "CO2",
    gwp: 1,
    odp: 0,
    antoine: { A: 7.59, B: 861.34, C: -10.0 },
    hfg0: 250,
    hfgSlope: -2.6,
    cpLiquid: 2.2,
    cpVapor: 0.85,
    hLiq0: 200,
    k: 1.3,
    vRef: 0.018,
    efficiencyFactor: 0.7,
    color: "oklch(0.82 0.17 80)",
  },
  {
    id: "R410A",
    name: "R-410A",
    formula: "R-32/R-125",
    gwp: 2088,
    odp: 0,
    antoine: { A: 6.95, B: 1100, C: -30 },
    hfg0: 220,
    hfgSlope: -1.0,
    cpLiquid: 1.7,
    cpVapor: 1.0,
    hLiq0: 200,
    k: 1.18,
    vRef: 0.05,
    efficiencyFactor: 0.76,
    color: "oklch(0.7 0.18 295)",
  },
  {
    id: "R717",
    name: "R-717 (Ammonia)",
    formula: "NH3",
    gwp: 0,
    odp: 0,
    antoine: { A: 7.36, B: 926.13, C: -32.98 },
    hfg0: 1370,
    hfgSlope: -2.5,
    cpLiquid: 4.7,
    cpVapor: 2.2,
    hLiq0: 200,
    k: 1.31,
    vRef: 0.51,
    efficiencyFactor: 0.85,
    color: "oklch(0.65 0.22 25)",
  },
  {
    id: "R32",
    name: "R-32",
    formula: "CH2F2",
    gwp: 675,
    odp: 0,
    antoine: { A: 7.05, B: 1050, C: -30 },
    hfg0: 270,
    hfgSlope: -1.2,
    cpLiquid: 1.9,
    cpVapor: 1.05,
    hLiq0: 200,
    k: 1.22,
    vRef: 0.06,
    efficiencyFactor: 0.8,
    color: "oklch(0.72 0.18 165)",
  },
];

export const getRefrigerant = (id: string): RefrigerantProps =>
  REFRIGERANTS.find((r) => r.id === id) ?? REFRIGERANTS[0];