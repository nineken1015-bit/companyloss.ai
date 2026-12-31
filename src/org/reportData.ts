import { calculate } from "../engine/calculations";
import type { Analysis, CompanyInput, Finding, Narrative } from "../types";

const NUMBERS = ["revenue", "expenses", "employees", "rent", "salaries", "inventory", "marketing", "other"] as const;
const isFinding = (f: any): f is Finding =>
  !!f && typeof f.title === "string" && typeof f.detail === "string" && (f.amount === undefined || Number.isFinite(f.amount));

/** Үүлэнд хадгалах хэсэг. Тоон үзүүлэлтийг хадгалахгүй, унших бүрдээ дахин тооцно. */
export function toReportData(a: Analysis) {
  const { input, narrative, evidence, createdAt, demo } = a;
  return { input, narrative, evidence: evidence ?? [], createdAt, demo: !!demo };
}

/** Өөр гишүүний бичсэн JSON тул хэлбэрийг шалгана. Буруу бол null. */
export function fromReportData(id: string, data: any): Analysis | null {
  const input = data?.input as CompanyInput | undefined;
  const n = data?.narrative as Narrative | undefined;
  if (!input || typeof input.name !== "string" || typeof input.businessType !== "string") return null;
  if (!NUMBERS.every((k) => Number.isFinite(input[k]) && input[k] >= 0)) return null;
  if (!n || typeof n.riskAssessment !== "string" || (n.source !== "rules" && n.source !== "claude")) return null;
  if (![n.causes, n.hiddenExpenses, n.improvements].every((l) => Array.isArray(l) && l.every(isFinding))) return null;
  const evidence = Array.isArray(data.evidence)
    ? data.evidence.filter((e: any) => e && typeof e.field === "string" && typeof e.source === "string" && ["string", "number"].includes(typeof e.value))
    : [];
  return {
    id, companyId: id, input, narrative: n, evidence, demo: !!data.demo,
    createdAt: typeof data.createdAt === "string" && !Number.isNaN(Date.parse(data.createdAt)) ? data.createdAt : new Date(0).toISOString(),
    metrics: calculate(input),
  };
}
