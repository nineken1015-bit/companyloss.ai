export type CategoryId =
  | "financial" | "sales" | "employee" | "inventory" | "marketing" | "operations" | "retention";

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
}

export interface Option {
  label: string;
  /** Эрсдэлийн оноо: 0 = хамгийн сайн, 3 = хамгийн муу */
  points: number;
}

export interface Question {
  id: string;
  category: CategoryId;
  text: string;
  /** Жин: 1–3 */
  weight: number;
  options: Option[];
  cause: string;
  advice: string;
  action: string;
  hiddenCost?: string;
  active: boolean;
}

export interface CategoryResult {
  id: CategoryId;
  risk: number;
  loss: number;
  savingsLow: number;
  savingsHigh: number;
  kind: "cost" | "opportunity";
  basis: string;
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
export interface PlanWeek { week: number; theme: string; tasks: string[]; }

/** Тайлангийн текст хэсэг. Дүрмийн хөдөлгүүр эсвэл Claude API үүсгэнэ. */
export interface Narrative {
  source: "rules" | "claude";
  riskAssessment: string;
  causes: Finding[];
  hiddenExpenses: Finding[];
  improvements: Finding[];
  plan: PlanWeek[];
}

export interface Analysis {
  id: string;
  companyId: string;
  createdAt: string;
  input: CompanyInput;
  answers: Record<string, number>;
  answeredCount: number;
  metrics: Metrics;
  narrative: Narrative;
  donePlan: string[];
  demo?: boolean;
}
