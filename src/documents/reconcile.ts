import { NUMERIC_FIELDS } from "./fields";
import type { Candidate, Extraction, NumericFieldId } from "./types";

export function merge(list: Extraction[]): Extraction {
  return {
    candidates: list.flatMap((e) => e.candidates),
    texts: list.flatMap((e) => e.texts),
    emptyLabels: list.flatMap((e) => e.emptyLabels),
    unrecognized: list.reduce((a, e) => a + e.unrecognized, 0),
    warnings: list.flatMap((e) => e.warnings),
  };
}

export interface FieldSummary {
  candidates: Candidate[];
  status: "missing" | "found" | "duplicate" | "conflict" | "unreadable";
  /** Зөвхөн бүх эх сурвалж нэг утгатай үед */
  value: number | null;
}

export function summarize(candidates: Candidate[], field: NumericFieldId): FieldSummary {
  const list = candidates.filter((c) => c.field === field);
  if (!list.length) return { candidates: list, status: "missing", value: null };
  const values = [...new Set(list.map((c) => c.value).filter((v): v is number => v !== null))];
  const unreadable = list.some((c) => c.value === null);
  if (!values.length) return { candidates: list, status: "unreadable", value: null };
  if (values.length > 1 || unreadable) return { candidates: list, status: "conflict", value: null };
  return { candidates: list, status: list.length > 1 ? "duplicate" : "found", value: values[0] };
}

/** Нийт дүнгийн зөрчил. Зөвхөн анхааруулна, тоог өөрөө засахгүй. */
export function checkTotals(v: Partial<Record<NumericFieldId, number | null>>): string[] {
  const out: string[] = [];
  const money = (n: number) => `₮${Math.round(n).toLocaleString("en-US")}`;
  const has = (k: NumericFieldId): k is NumericFieldId => v[k] !== undefined && v[k] !== null;
  const parts = (["salaries", "rent", "inventory", "marketing", "other"] as const).filter(has);
  const sum = parts.reduce((a, k) => a + v[k]!, 0);
  if (has("expenses") && sum > v.expenses! * 1.001)
    out.push(`Зардлын задаргааны нийлбэр (${money(sum)}) нийт зарлагаас (${money(v.expenses!)}) их байна.`);
  if (has("expenses") && has("operatingExpenses") && v.operatingExpenses! > v.expenses!)
    out.push("Үйл ажиллагааны зардал нийт зарлагаас их байна.");
  if (has("revenue") && has("expenses") && has("profit")) {
    const expected = v.revenue! - v.expenses!;
    if (Math.abs(expected - v.profit!) > Math.max(1000, v.revenue! * 0.01))
      out.push(`Орлого − зарлага = ${money(expected)}, харин баримтын ашиг ${money(v.profit!)}. Татвар, бусад орлого эсвэл алдаа эсэхийг шалгана уу.`);
  }
  for (const k of Object.keys(v) as NumericFieldId[])
    if (has(k) && v[k]! < 0 && k !== "profit" && k !== "cashFlow") out.push(`${NUMERIC_FIELDS[k].name} сөрөг утгатай байна.`);
  return out;
}
