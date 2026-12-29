import { businessType } from "../data/businessTypes";
import { CATEGORIES } from "../data/categories";
import type { CategoryResult, CompanyInput, Metrics } from "../types";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Ашгийн маржинд суурилсан эрсдэл: ≥20% → 10, 0% → 70, ≤−20% → 100 */
export function financialRisk(margin: number) {
  if (margin >= 20) return 10;
  if (margin >= 0) return 70 - margin * 3;
  return clamp(70 - margin * 1.5, 70, 100);
}

export const SAVINGS_LOW = 0.35;
export const SAVINGS_HIGH = 0.65;

export function calculate(input: CompanyInput): Metrics {
  const { revenue, expenses, rent, salaries, inventory, marketing, other } = input;
  const profit = revenue - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const unclassified = Math.max(0, expenses - (rent + salaries + inventory + marketing + other));
  const { bench } = businessType(input.businessType);

  const categories: CategoryResult[] = CATEGORIES.map(({ id }) => {
    let share = 0, target = 0, loss = 0, risk = 0;
    if (id === "unclassified") {
      share = unclassified / revenue;
      loss = unclassified;
      // Зарлагын 20% нь ангилагдаагүй бол эрсдэл 100
      risk = (unclassified / expenses) * 500;
    } else {
      share = input[id] / revenue;
      target = bench[id];
      loss = Math.max(0, input[id] - target * revenue);
      // Жишгээс 50% давбал эрсдэл 100
      risk = (loss / (target * revenue)) * 200;
    }
    loss = Math.round(loss);
    return {
      id, share, bench: target, loss,
      risk: Math.round(clamp(risk, 0, 100)),
      savingsLow: Math.round(loss * SAVINGS_LOW),
      savingsHigh: Math.round(loss * SAVINGS_HIGH),
      applicable: !(id === "inventory" && inventory === 0),
    };
  });

  const applicable = categories.filter((c) => c.applicable);
  const costRisk = applicable.reduce((a, c) => a + c.risk, 0) / applicable.length;
  const fin = Math.round(financialRisk(margin));
  const riskScore = Math.round(0.7 * fin + 0.3 * costRisk);
  const sum = (k: "loss" | "savingsLow" | "savingsHigh") => categories.reduce((a, c) => a + c[k], 0);

  return {
    revenue, expenses, profit, margin, unclassified,
    riskScore,
    financialRisk: fin,
    healthScore: 100 - riskScore,
    totalLoss: sum("loss"),
    savingsLow: sum("savingsLow"),
    savingsHigh: sum("savingsHigh"),
    categories,
  };
}
