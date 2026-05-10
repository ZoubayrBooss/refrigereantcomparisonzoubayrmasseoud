import { useMemo, useRef, useState } from "react";
import {
  Activity,
  Beaker,
  Cpu,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  Gauge,
  Snowflake,
  Upload,
  Wind,
  Zap,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";

import { CycleDiagram } from "./CycleDiagram";
import { MetricCard } from "./MetricCard";
import { REFRIGERANTS, getRefrigerant } from "@/lib/refrigerants";
import { simulateCycle, sweep, type CycleInputs } from "@/lib/thermo";
import { buildRecommendations } from "@/lib/recommendations";
import { exportCSV, exportPDF } from "@/lib/exporters";
import { parseDataset, type ParsedDataset } from "@/lib/datasetParser";

const range = (from: number, to: number, step: number) => {
  const out: number[] = [];
  for (let v = from; v <= to + 1e-9; v += step) out.push(Number(v.toFixed(2)));
  return out;
};

const severityStyles = {
  info: {
    icon: Lightbulb,
    border: "border-primary/40",
    bg: "bg-primary/5",
    text: "text-primary",
  },
  warning: {
    icon: AlertTriangle,
    border: "border-warning/40",
    bg: "bg-warning/5",
    text: "text-warning",
  },
  critical: {
    icon: AlertTriangle,
    border: "border-destructive/40",
    bg: "bg-destructive/10",
    text: "text-destructive",
  },
};

export function Dashboard() {
  const [refrigerantId, setRefrigerantId] = useState("R134a");
  const [tEvap, setTEvap] = useState(-10);
  const [tCond, setTCond] = useState(40);
  const [superheat, setSuperheat] = useState(7);
  const [subcool, setSubcool] = useState(5);
  const [load, setLoad] = useState(15);
  const [hours, setHours] = useState(18);
  const [rate, setRate] = useState(0.18);
  const [dataset, setDataset] = useState<ParsedDataset | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const inputs: CycleInputs = useMemo(
    () => ({
      refrigerant: getRefrigerant(refrigerantId),
      tEvapC: tEvap,
      tCondC: tCond,
      superheatK: superheat,
      subcoolK: subcool,
      coolingLoadKW: load,
      hoursPerDay: hours,
      electricityRate: rate,
    }),
    [refrigerantId, tEvap, tCond, superheat, subcool, load, hours, rate],
  );

  const result = useMemo(() => simulateCycle(inputs), [inputs]);
  const recs = useMemo(() => buildRecommendations(inputs, result), [inputs, result]);

  const sweepCond = useMemo(
    () => sweep(inputs, "tCondC", range(25, 60, 1)),
    [inputs],
  );
  const sweepEvap = useMemo(
    () => sweep(inputs, "tEvapC", range(-30, 5, 1)),
    [inputs],
  );

  const phData = useMemo(() => {
    const pts = result.states.map((s, i) => ({
      h: Number(s.h.toFixed(2)),
      P: Number(s.P.toFixed(2)),
      label: `${i + 1}`,
    }));
    return [...pts, pts[0]];
  }, [result]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const ds = await parseDataset(file);
      setDataset(ds);
      toast.success(`Loaded ${ds.rows.length} rows from ${ds.name}`, {
        description: `Columns: ${ds.columns.slice(0, 6).join(", ")}${ds.columns.length > 6 ? "…" : ""}`,
      });
    } catch (err) {
      toast.error("Failed to parse dataset", {
        description: (err as Error).message,
      });
    }
  }

  const energyBalance = [
    { name: "Q̇ Evaporator (in)", value: result.refrigerationKW, fill: "var(--color-primary)" },
    { name: "Ẇ Compressor (in)", value: result.compressorPowerKW, fill: "var(--color-accent)" },
    { name: "Q̇ Condenser (out)", value: result.condenserKW, fill: "var(--color-chart-4)" },
  ];
  const balanceMax = Math.max(...energyBalance.map((b) => b.value));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Toaster richColors position="top-right" />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-lg shadow-[var(--shadow-glow)]"
              style={{ background: "var(--gradient-primary)" }}
            >
              <Snowflake className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">CryoLab</h1>
              <p className="text-xs text-muted-foreground">
                Refrigeration Cycle Simulator · Energy Optimization Suite
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls,.json"
              className="hidden"
              onChange={handleUpload}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="mr-2 h-4 w-4" />
              Upload dataset
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportCSV(inputs, result)}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              CSV
            </Button>
            <Button size="sm" onClick={() => exportPDF(inputs, result, recs)}>
              <FileText className="mr-2 h-4 w-4" />
              PDF report
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-6 py-8">
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* Sidebar inputs */}
          <aside className="space-y-5">
            <section className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-elegant)]">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <Beaker className="h-4 w-4 text-primary" /> Working fluid
              </h2>
              <Select value={refrigerantId} onValueChange={setRefrigerantId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REFRIGERANTS.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ background: r.color }}
                        />
                        {r.name}
                        <span className="text-xs text-muted-foreground">
                          GWP {r.gwp}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-2 text-xs text-muted-foreground">
                {inputs.refrigerant.formula} · k = {inputs.refrigerant.k} · η<sub>is</sub> ≈{" "}
                {(inputs.refrigerant.efficiencyFactor * 100).toFixed(0)}%
              </p>
              {dataset && (
                <p className="mt-2 rounded-md border border-accent/30 bg-accent/10 p-2 text-xs text-accent">
                  Custom dataset active: <strong>{dataset.name}</strong> ({dataset.rows.length} rows)
                </p>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-elegant)]">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <Gauge className="h-4 w-4 text-primary" /> Operating conditions
              </h2>
              <SliderField
                label="Evaporation T"
                value={tEvap}
                min={-40}
                max={10}
                step={1}
                unit="°C"
                onChange={setTEvap}
              />
              <SliderField
                label="Condensation T"
                value={tCond}
                min={20}
                max={65}
                step={1}
                unit="°C"
                onChange={setTCond}
              />
              <SliderField
                label="Superheat"
                value={superheat}
                min={0}
                max={20}
                step={0.5}
                unit="K"
                onChange={setSuperheat}
              />
              <SliderField
                label="Subcooling"
                value={subcool}
                min={0}
                max={15}
                step={0.5}
                unit="K"
                onChange={setSubcool}
              />
            </section>

            <section className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-elegant)]">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <Zap className="h-4 w-4 text-primary" /> Cold-room load
              </h2>
              <SliderField
                label="Cooling load"
                value={load}
                min={1}
                max={100}
                step={0.5}
                unit="kW"
                onChange={setLoad}
              />
              <SliderField
                label="Operating hours"
                value={hours}
                min={1}
                max={24}
                step={1}
                unit="h/day"
                onChange={setHours}
              />
              <SliderField
                label="Electricity rate"
                value={rate}
                min={0.05}
                max={0.6}
                step={0.01}
                unit="/kWh"
                onChange={setRate}
              />
            </section>
          </aside>

          {/* Main column */}
          <section className="space-y-6">
            {/* Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                icon={TrendingUp}
                label="COP"
                value={result.cop.toFixed(2)}
                hint={`Carnot ${result.copCarnot.toFixed(2)} · η₂ = ${(result.efficiency * 100).toFixed(0)}%`}
                accent="primary"
              />
              <MetricCard
                icon={Cpu}
                label="Compressor power"
                value={result.compressorPowerKW.toFixed(2)}
                unit="kW"
                hint={`PR = ${result.pressureRatio.toFixed(2)}`}
                accent="accent"
              />
              <MetricCard
                icon={Snowflake}
                label="Refrigeration capacity"
                value={result.refrigerationKW.toFixed(2)}
                unit="kW"
                hint={`ṁ = ${result.massFlow.toFixed(3)} kg/s`}
                accent="primary"
              />
              <MetricCard
                icon={Flame}
                label="Condenser heat"
                value={result.condenserKW.toFixed(2)}
                unit="kW"
                hint="rejected to ambient"
                accent="warning"
              />
              <MetricCard
                icon={Activity}
                label="Daily energy"
                value={result.dailyEnergyKWh.toFixed(1)}
                unit="kWh"
                hint={`${hours} h/day @ ${load} kW`}
                accent="accent"
              />
              <MetricCard
                icon={Zap}
                label="Yearly energy"
                value={(result.yearlyEnergyKWh / 1000).toFixed(1)}
                unit="MWh"
                hint="365-day projection"
                accent="primary"
              />
              <MetricCard
                icon={Wind}
                label="Mass flow"
                value={(result.massFlow * 1000).toFixed(1)}
                unit="g/s"
                hint="refrigerant circulation"
                accent="accent"
              />
              <MetricCard
                icon={FileText}
                label="Yearly cost"
                value={result.yearlyCost.toFixed(0)}
                unit="/yr"
                hint={`@ ${rate.toFixed(2)} per kWh`}
                accent="warning"
              />
            </div>

            {/* Cycle + recommendations */}
            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <div>
                <SectionTitle>Cycle visualization</SectionTitle>
                <CycleDiagram result={result} />
              </div>
              <div>
                <SectionTitle>Recommendation engine</SectionTitle>
                <div className="space-y-3">
                  {recs.map((rec) => {
                    const s = severityStyles[rec.severity];
                    const Icon = rec.severity === "info" && rec.id === "ok" ? CheckCircle2 : s.icon;
                    return (
                      <div
                        key={rec.id}
                        className={`rounded-lg border ${s.border} ${s.bg} p-4`}
                      >
                        <div className="flex items-start gap-3">
                          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${s.text}`} />
                          <div className="flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className={`text-sm font-semibold ${s.text}`}>
                                {rec.title}
                              </h4>
                              {rec.estimatedGain && (
                                <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-xs text-foreground">
                                  {rec.estimatedGain}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {rec.detail}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Charts tabs */}
            <Tabs defaultValue="cop-cond">
              <SectionTitle>Scientific analysis</SectionTitle>
              <TabsList className="bg-card">
                <TabsTrigger value="cop-cond">COP vs T<sub>cond</sub></TabsTrigger>
                <TabsTrigger value="cop-evap">COP vs T<sub>evap</sub></TabsTrigger>
                <TabsTrigger value="ph">P-h diagram</TabsTrigger>
                <TabsTrigger value="balance">Energy balance</TabsTrigger>
                <TabsTrigger value="states">Cycle states</TabsTrigger>
                {dataset && <TabsTrigger value="dataset">Uploaded data</TabsTrigger>}
              </TabsList>

              <TabsContent value="cop-cond" className="mt-4">
                <ChartShell title="COP vs Condensation temperature" subtitle="Lower Tc → higher efficiency">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sweepCond}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="x" stroke="var(--color-muted-foreground)" label={{ value: "Tc (°C)", position: "insideBottom", offset: -2, fill: "var(--color-muted-foreground)" }} />
                      <YAxis stroke="var(--color-muted-foreground)" label={{ value: "COP", angle: -90, position: "insideLeft", fill: "var(--color-muted-foreground)" }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend />
                      <Line type="monotone" dataKey="cop" stroke="var(--color-primary)" strokeWidth={2.5} dot={false} name="COP" />
                      <Line type="monotone" dataKey="power" stroke="var(--color-accent)" strokeWidth={2} dot={false} name="Compressor (kW)" />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartShell>
              </TabsContent>

              <TabsContent value="cop-evap" className="mt-4">
                <ChartShell title="COP vs Evaporation temperature" subtitle="Higher Te → higher efficiency">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sweepEvap}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="x" stroke="var(--color-muted-foreground)" label={{ value: "Te (°C)", position: "insideBottom", offset: -2, fill: "var(--color-muted-foreground)" }} />
                      <YAxis stroke="var(--color-muted-foreground)" label={{ value: "COP", angle: -90, position: "insideLeft", fill: "var(--color-muted-foreground)" }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend />
                      <Line type="monotone" dataKey="cop" stroke="var(--color-primary)" strokeWidth={2.5} dot={false} name="COP" />
                      <Line type="monotone" dataKey="power" stroke="var(--color-accent)" strokeWidth={2} dot={false} name="Compressor (kW)" />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartShell>
              </TabsContent>

              <TabsContent value="ph" className="mt-4">
                <ChartShell title="Cycle on P-h plane" subtitle="State points 1→2→3→4→1">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis type="number" dataKey="h" name="h" unit=" kJ/kg" stroke="var(--color-muted-foreground)" />
                      <YAxis type="number" dataKey="P" name="P" unit=" kPa" scale="log" domain={["auto", "auto"]} stroke="var(--color-muted-foreground)" />
                      <Tooltip contentStyle={tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
                      <Scatter data={phData} line={{ stroke: "var(--color-primary)", strokeWidth: 2 }} fill="var(--color-accent)" />
                      {result.states.map((s, i) => (
                        <ReferenceDot key={i} x={s.h} y={s.P} r={6} fill="var(--color-primary)" stroke="var(--color-foreground)" label={{ value: `${i + 1}`, position: "top", fill: "var(--color-foreground)", fontSize: 11 }} />
                      ))}
                    </ScatterChart>
                  </ResponsiveContainer>
                </ChartShell>
              </TabsContent>

              <TabsContent value="balance" className="mt-4">
                <ChartShell title="Simplified energy balance" subtitle="Q̇c = Q̇e + Ẇc (1st law)">
                  <div className="grid h-full gap-4 p-6 sm:grid-cols-3">
                    {energyBalance.map((b) => (
                      <div key={b.name} className="flex flex-col">
                        <div className="text-xs text-muted-foreground">{b.name}</div>
                        <div className="mt-1 font-mono text-2xl font-semibold">
                          {b.value.toFixed(2)} <span className="text-sm text-muted-foreground">kW</span>
                        </div>
                        <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(b.value / balanceMax) * 100}%`,
                              background: b.fill,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                    <div className="sm:col-span-3 mt-4 rounded-lg border border-border bg-muted/40 p-4 text-sm">
                      <span className="text-muted-foreground">Verification: </span>
                      <span className="font-mono">
                        Q̇e + Ẇc = {(result.refrigerationKW + result.compressorPowerKW).toFixed(2)} kW
                      </span>
                      <span className="text-muted-foreground"> ≈ Q̇c = </span>
                      <span className="font-mono">{result.condenserKW.toFixed(2)} kW</span>
                    </div>
                  </div>
                </ChartShell>
              </TabsContent>

              <TabsContent value="states" className="mt-4">
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 text-left">State</th>
                        <th className="px-4 py-3 text-right">T (°C)</th>
                        <th className="px-4 py-3 text-right">P (kPa)</th>
                        <th className="px-4 py-3 text-right">h (kJ/kg)</th>
                        <th className="px-4 py-3 text-right">s (kJ/kg·K)</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono">
                      {result.states.map((s, i) => (
                        <tr key={i} className="border-t border-border">
                          <td className="px-4 py-3 font-sans">{s.label}</td>
                          <td className="px-4 py-3 text-right">{s.T.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right">{s.P.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right">{s.h.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right">{s.s.toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              {dataset && (
                <TabsContent value="dataset" className="mt-4">
                  <div className="overflow-auto rounded-xl border border-border bg-card">
                    <table className="w-full text-xs">
                      <thead className="bg-muted/40 uppercase tracking-wider text-muted-foreground">
                        <tr>
                          {dataset.columns.map((c) => (
                            <th key={c} className="px-3 py-2 text-left">{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {dataset.rows.slice(0, 20).map((row, i) => (
                          <tr key={i} className="border-t border-border">
                            {dataset.columns.map((c) => (
                              <td key={c} className="px-3 py-1.5">
                                {typeof row[c] === "number"
                                  ? (row[c] as number).toFixed(3)
                                  : String(row[c] ?? "")}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {dataset.rows.length > 20 && (
                      <div className="border-t border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                        Showing 20 of {dataset.rows.length} rows
                      </div>
                    )}
                  </div>
                </TabsContent>
              )}
            </Tabs>

            <footer className="flex items-center justify-between border-t border-border pt-6 text-xs text-muted-foreground">
              <span>
                CryoLab simulation kernel · simplified vapor-compression model · for educational use
              </span>
              <Button variant="ghost" size="sm" onClick={() => exportPDF(inputs, result, recs)}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> Download report
              </Button>
            </footer>
          </section>
        </div>
      </main>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
      {children}
    </h3>
  );
}

function ChartShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-elegant)]">
      <div className="mb-3 flex items-baseline justify-between">
        <h4 className="text-sm font-semibold">{title}</h4>
        {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
      </div>
      <div className="h-[340px] w-full">{children}</div>
    </div>
  );
}

const tooltipStyle: React.CSSProperties = {
  background: "var(--color-popover)",
  border: "1px solid var(--color-border)",
  borderRadius: "8px",
  fontSize: "12px",
  color: "var(--color-foreground)",
};

function SliderField({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-xs text-muted-foreground">{label}</label>
        <span className="font-mono text-sm tabular-nums text-foreground">
          {value} <span className="text-muted-foreground">{unit}</span>
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0])}
      />
    </div>
  );
}