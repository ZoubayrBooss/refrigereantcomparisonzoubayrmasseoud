import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { CycleInputs, CycleResult } from "./thermo";
import type { Recommendation } from "./recommendations";

export function exportCSV(input: CycleInputs, result: CycleResult) {
  const lines: string[] = [];
  lines.push("Section,Key,Value,Unit");
  lines.push(`Inputs,Refrigerant,${input.refrigerant.name},`);
  lines.push(`Inputs,Evaporation Temperature,${input.tEvapC},°C`);
  lines.push(`Inputs,Condensation Temperature,${input.tCondC},°C`);
  lines.push(`Inputs,Superheat,${input.superheatK},K`);
  lines.push(`Inputs,Subcooling,${input.subcoolK},K`);
  lines.push(`Inputs,Cooling Load,${input.coolingLoadKW},kW`);
  lines.push(`Results,COP,${result.cop.toFixed(3)},-`);
  lines.push(`Results,Carnot COP,${result.copCarnot.toFixed(3)},-`);
  lines.push(`Results,Compressor Power,${result.compressorPowerKW.toFixed(3)},kW`);
  lines.push(`Results,Refrigeration Capacity,${result.refrigerationKW.toFixed(3)},kW`);
  lines.push(`Results,Condenser Heat,${result.condenserKW.toFixed(3)},kW`);
  lines.push(`Results,Mass Flow,${result.massFlow.toFixed(4)},kg/s`);
  lines.push(`Results,Daily Energy,${result.dailyEnergyKWh.toFixed(2)},kWh`);
  lines.push(`Results,Yearly Energy,${result.yearlyEnergyKWh.toFixed(0)},kWh`);
  lines.push(`Results,Yearly Cost,${result.yearlyCost.toFixed(2)},currency`);
  lines.push("");
  lines.push("State,T(°C),P(kPa),h(kJ/kg),s(kJ/kg.K)");
  for (const s of result.states) {
    lines.push(`${s.label},${s.T.toFixed(2)},${s.P.toFixed(2)},${s.h.toFixed(2)},${s.s.toFixed(3)}`);
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "refrigeration_simulation.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPDF(
  input: CycleInputs,
  result: CycleResult,
  recs: Recommendation[]
) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text("Refrigeration Cycle Simulation Report", 14, 20);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated ${new Date().toLocaleString()}`, 14, 27);

  autoTable(doc, {
    startY: 34,
    head: [["Input", "Value"]],
    body: [
      ["Refrigerant", `${input.refrigerant.name} (${input.refrigerant.formula})`],
      ["Evaporation Temperature", `${input.tEvapC} °C`],
      ["Condensation Temperature", `${input.tCondC} °C`],
      ["Superheat", `${input.superheatK} K`],
      ["Subcooling", `${input.subcoolK} K`],
      ["Cooling Load", `${input.coolingLoadKW} kW`],
      ["Operating Hours", `${input.hoursPerDay} h/day`],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 80, 110] },
  });

  autoTable(doc, {
    head: [["Performance Metric", "Value"]],
    body: [
      ["COP", result.cop.toFixed(3)],
      ["Carnot COP", result.copCarnot.toFixed(3)],
      ["2nd-law efficiency", `${(result.efficiency * 100).toFixed(1)} %`],
      ["Compressor power", `${result.compressorPowerKW.toFixed(2)} kW`],
      ["Refrigeration capacity", `${result.refrigerationKW.toFixed(2)} kW`],
      ["Condenser heat rejection", `${result.condenserKW.toFixed(2)} kW`],
      ["Mass flow", `${result.massFlow.toFixed(4)} kg/s`],
      ["Pressure ratio", result.pressureRatio.toFixed(2)],
      ["Yearly energy", `${result.yearlyEnergyKWh.toFixed(0)} kWh`],
      ["Yearly cost", `${result.yearlyCost.toFixed(2)}`],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 80, 110] },
  });

  autoTable(doc, {
    head: [["State", "T (°C)", "P (kPa)", "h (kJ/kg)", "s (kJ/kg·K)"]],
    body: result.states.map((s) => [
      s.label,
      s.T.toFixed(2),
      s.P.toFixed(2),
      s.h.toFixed(2),
      s.s.toFixed(3),
    ]),
    theme: "striped",
    headStyles: { fillColor: [30, 80, 110] },
  });

  autoTable(doc, {
    head: [["Recommendation", "Severity", "Detail"]],
    body: recs.map((r) => [r.title, r.severity, r.detail]),
    theme: "grid",
    headStyles: { fillColor: [30, 80, 110] },
    styles: { fontSize: 9 },
  });

  doc.save("refrigeration_report.pdf");
}