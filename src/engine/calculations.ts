import { CATEGORIES } from "../data/categories";
import type { CategoryId, CategoryResult, CompanyInput, Metrics, Question } from "../types";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Ангиллын эрсдэл = Σ(жин × оноо) / Σ(жин × дээд оноо) × 100 */
export function categoryRisk(category: CategoryId, questions: Question[], answers: Record<string, number>) {
  let got = 0, max = 0;
  for (const q of questions) {
    const picked = answers[q.id];
    if (q.category !== category || !q.active || picked === undefined || !q.options[picked]) continue;
    got += q.weight * q.options[picked].points;
    max += q.weight * Math.max(...q.options.map((o) => o.points));
  }
  return max ? (got / max) * 100 : 0;
}

/** Ашгийн маржинд суурилсан эрсдэл: ≥20% → 10, 0% → 70, ≤−20% → 100 */
export function financialRisk(margin: number) {
  if (margin >= 20) return 10;
  if (margin >= 0) return 70 - margin * 3;
  return clamp(70 - margin * 1.5, 70, 100);
}

/** Эрсдэл 100% үед алдагдаж болох дээд хувь. MVP-ийн таамаг коэффициент. */
export const LEAK_RATES = {
  financial: 0.03, sales: 0.06, employee: 0.15, inventory: 0.1, marketing: 0.35, operations: 0.12, retention: 0.05,
} as const;
export const SAVINGS_LOW = 0.35;
export const SAVINGS_HIGH = 0.65;

export function calculate(input: CompanyInput, questions: Question[], answers: Record<string, number>): Metrics {
  const { revenue, expenses, rent, salaries, inventory, marketing, other } = input;
  const profit = revenue - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const unclassified = Math.max(0, expenses - (rent + salaries + inventory + marketing + other));
  /** Бараа материалын өртөг хассаны дараах ашгийн хувь */
  const contribution = revenue > 0 ? clamp(1 - inventory / revenue, 0.1, 1) : 0.1;

  const bases: Record<CategoryId, { base: number; kind: "cost" | "opportunity"; basis: string }> = {
    financial: { base: expenses, kind: "cost", basis: "Нийт зарлагын 3% хүртэл" },
    sales: { base: revenue * contribution, kind: "opportunity", basis: "Орлогын бохир ашгийн 6% хүртэл" },
    employee: { base: salaries, kind: "cost", basis: "Цалингийн зардлын 15% хүртэл" },
    inventory: { base: inventory, kind: "cost", basis: "Бараа материалын зардлын 10% хүртэл" },
    marketing: { base: marketing, kind: "cost", basis: "Маркетингийн зардлын 35% хүртэл" },
    operations: { base: rent + other + unclassified, kind: "cost", basis: "Түрээс, бусад зардлын 12% хүртэл" },
    retention: { base: revenue * contribution, kind: "opportunity", basis: "Орлогын бохир ашгийн 5% хүртэл" },
  };

  const categories: CategoryResult[] = CATEGORIES.map(({ id }) => {
    const risk = categoryRisk(id, questions, answers);
    // Бараа материалын зардалгүй бизнест энэ ангиллыг нийт оноонд тооцохгүй
    const applicable = !(id === "inventory" && inventory === 0);
    const { base, kind, basis } = bases[id];
    const loss = applicable ? Math.round((base * LEAK_RATES[id] * risk) / 100) : 0;
    return {
      id, kind, basis, applicable,
      risk: Math.round(risk),
      loss,
      savingsLow: Math.round(loss * SAVINGS_LOW),
      savingsHigh: Math.round(loss * SAVINGS_HIGH),
    };
  });

  let weighted = 0, weights = 0;
  for (const c of CATEGORIES) {
    const r = categories.find((x) => x.id === c.id)!;
    if (!r.applicable) continue;
    weighted += r.risk * c.weight;
    weights += c.weight;
  }
  const riskScore = Math.round(weighted / weights);
  const fin = Math.round(financialRisk(margin));
  const sum = (k: "loss" | "savingsLow" | "savingsHigh") => categories.reduce((a, c) => a + c[k], 0);

  return {
    revenue, expenses, profit, margin, unclassified,
    riskScore,
    financialRisk: fin,
    healthScore: clamp(Math.round(100 - (0.7 * riskScore + 0.3 * fin)), 0, 100),
    totalLoss: sum("loss"),
    savingsLow: sum("savingsLow"),
    savingsHigh: sum("savingsHigh"),
    categories,
  };
}
