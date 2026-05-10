import Papa from "papaparse";
import * as XLSX from "xlsx";

export interface DatasetRow {
  temperature?: number;
  pressure?: number;
  enthalpyLiquid?: number;
  enthalpyVapor?: number;
  entropyLiquid?: number;
  entropyVapor?: number;
  latentHeat?: number;
  density?: number;
  [key: string]: number | string | undefined;
}

export interface ParsedDataset {
  name: string;
  rows: DatasetRow[];
  columns: string[];
}

const FIELD_MAP: Record<string, keyof DatasetRow> = {
  t: "temperature",
  temp: "temperature",
  temperature: "temperature",
  p: "pressure",
  pressure: "pressure",
  hl: "enthalpyLiquid",
  hf: "enthalpyLiquid",
  enthalpyliquid: "enthalpyLiquid",
  hv: "enthalpyVapor",
  hg: "enthalpyVapor",
  enthalpyvapor: "enthalpyVapor",
  sl: "entropyLiquid",
  sf: "entropyLiquid",
  sv: "entropyVapor",
  sg: "entropyVapor",
  hfg: "latentHeat",
  latent: "latentHeat",
  latentheat: "latentHeat",
  density: "density",
  rho: "density",
};

function normaliseRow(raw: Record<string, unknown>): DatasetRow {
  const out: DatasetRow = {};
  for (const [k, v] of Object.entries(raw)) {
    const key = k.toLowerCase().replace(/[^a-z]/g, "");
    const mapped = FIELD_MAP[key];
    const num = typeof v === "number" ? v : parseFloat(String(v ?? ""));
    if (mapped) out[mapped] = isNaN(num) ? undefined : num;
    else out[k] = isNaN(num) ? String(v ?? "") : num;
  }
  return out;
}

export async function parseDataset(file: File): Promise<ParsedDataset> {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "json") {
    const text = await file.text();
    const data = JSON.parse(text);
    const arr: Record<string, unknown>[] = Array.isArray(data)
      ? data
      : Array.isArray(data.rows)
        ? data.rows
        : Array.isArray(data.data)
          ? data.data
          : [data];
    const rows = arr.map(normaliseRow);
    return { name: file.name, rows, columns: Object.keys(rows[0] ?? {}) };
  }
  if (ext === "xlsx" || ext === "xls") {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
    const rows = json.map(normaliseRow);
    return { name: file.name, rows, columns: Object.keys(rows[0] ?? {}) };
  }
  // CSV (default)
  const text = await file.text();
  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  });
  const rows = parsed.data.map(normaliseRow);
  return { name: file.name, rows, columns: Object.keys(rows[0] ?? {}) };
}