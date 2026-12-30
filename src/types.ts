export type CategoryId = "rent" | "salaries" | "inventory" | "marketing" | "unclassified";

import type { Evidence } from "./documents/types";

export interface CompanyInput {
  name: string;
  businessType: string;
  revenue: number;
  expenses: number;
  employees: number;
  rent: number;
  salaries: number;
  inventory: number;
  marketing: number;
  other: number;
}

export interface Company extends CompanyInput {
  id: string;
  createdAt: string;
  demo?: boolean;
  /** Баримтаас баталгаажуулсан утгын эх сурвалж */
  evidence?: Evidence[];
}

export interface CategoryResult {
  id: CategoryId;
  risk: number;
  /** Орлогод эзлэх хувь (0–1) */
  share: number;
  /** Салбарын таамаг жишиг (0–1) */
  bench: number;
  loss: number;
  savingsLow: number;
  savingsHigh: number;
  applicable: boolean;
}

export interface Metrics {
  revenue: number;
  expenses: number;
  profit: number;
  margin: number;
  unclassified: number;
  riskScore: number;
  financialRisk: number;
  healthScore: number;
  totalLoss: number;
  savingsLow: number;
  savingsHigh: number;
  categories: CategoryResult[];
}

export interface Finding { title: string; detail: string; amount?: number; }

/** Тайлангийн текст хэсэг. Дүрмийн хөдөлгүүр эсвэл Claude API үүсгэнэ. */
export interface Narrative {
  source: "rules" | "claude";
  riskAssessment: string;
  causes: Finding[];
  hiddenExpenses: Finding[];
  improvements: Finding[];
}

export interface Analysis {
  id: string;
  companyId: string;
  createdAt: string;
  input: CompanyInput;
  metrics: Metrics;
  narrative: Narrative;
  evidence?: Evidence[];
  demo?: boolean;
}
