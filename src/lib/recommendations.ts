import type { CycleInputs, CycleResult } from "./thermo";
import { REFRIGERANTS, type RefrigerantProps } from "./refrigerants";
import { simulateCycle } from "./thermo";

export interface Recommendation {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
  estimatedGain?: string;
}

export function buildRecommendations(
  input: CycleInputs,
  result: CycleResult
): Recommendation[] {
  const recs: Recommendation[] = [];
  const dT = input.tCondC - input.tEvapC;

  if (dT > 50) {
    recs.push({
      id: "lift",
      severity: "critical",
      title: "Excessive thermal lift",
      detail: `Condensation–evaporation difference is ${dT.toFixed(1)} K. Each 1 K of reduced lift typically improves COP by ~2–3%.`,
      estimatedGain: "+8–15% COP",
    });
  }

  if (input.tCondC > 45) {
    const alt = simulateCycle({ ...input, tCondC: input.tCondC - 5 });
    recs.push({
      id: "cond",
      severity: "warning",
      title: "Reduce condensation temperature",
      detail: `Improving condenser airflow or cleaning coils to drop Tc by 5 K would raise COP from ${result.cop.toFixed(2)} to ${alt.cop.toFixed(2)}.`,
      estimatedGain: `+${(((alt.cop - result.cop) / result.cop) * 100).toFixed(1)}%`,
    });
  }

  if (input.tEvapC < -25) {
    const alt = simulateCycle({ ...input, tEvapC: input.tEvapC + 3 });
    recs.push({
      id: "evap",
      severity: "warning",
      title: "Raise evaporation temperature",
      detail: `Setpoint is aggressive. Increasing Te by 3 K (better airflow inside cold room, larger evaporator) would lift COP to ${alt.cop.toFixed(2)}.`,
      estimatedGain: `+${(((alt.cop - result.cop) / result.cop) * 100).toFixed(1)}%`,
    });
  }

  if (input.superheatK > 12) {
    recs.push({
      id: "sh",
      severity: "info",
      title: "Superheat is high",
      detail: `Superheat = ${input.superheatK} K. Excessive superheat reduces volumetric efficiency. Target 5–8 K with a properly sized TXV/EEV.`,
    });
  }

  if (input.subcoolK < 3) {
    recs.push({
      id: "sc",
      severity: "info",
      title: "Increase subcooling",
      detail: `Adding 5 K of subcooling typically yields 2–4% more refrigeration capacity at no compressor cost.`,
      estimatedGain: "+2–4% capacity",
    });
  }

  // Look for a more efficient refrigerant in same class
  let best: { ref: RefrigerantProps; cop: number } | null = null;
  for (const r of REFRIGERANTS) {
    if (r.id === input.refrigerant.id) continue;
    try {
      const sim = simulateCycle({ ...input, refrigerant: r });
      if (!best || sim.cop > best.cop) best = { ref: r, cop: sim.cop };
    } catch {
      /* skip */
    }
  }
  if (best && best.cop > result.cop * 1.05) {
    recs.push({
      id: "fluid",
      severity: "info",
      title: `Consider switching to ${best.ref.name}`,
      detail: `Under identical operating conditions ${best.ref.name} would yield COP ≈ ${best.cop.toFixed(2)} (vs. ${result.cop.toFixed(2)}). GWP = ${best.ref.gwp}.`,
      estimatedGain: `+${(((best.cop - result.cop) / result.cop) * 100).toFixed(1)}% COP`,
    });
  }

  if (result.pressureRatio > 8) {
    recs.push({
      id: "stage",
      severity: "warning",
      title: "High pressure ratio",
      detail: `Pressure ratio = ${result.pressureRatio.toFixed(1)}. Two-stage compression or an economizer would significantly reduce compressor work.`,
      estimatedGain: "+10–20% efficiency",
    });
  }

  if (recs.length === 0) {
    recs.push({
      id: "ok",
      severity: "info",
      title: "Operating point is well balanced",
      detail: "No major energy-efficiency issues detected for the current configuration.",
    });
  }

  return recs;
}