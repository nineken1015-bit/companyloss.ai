import type { CompanyInput, Metrics, Narrative } from "../../types";

export interface AnalysisContext {
  input: CompanyInput;
  metrics: Metrics;
}

/** Тайлангийн текст үүсгэгчийн нэгдсэн интерфэйс. Тоон үзүүлэлт үргэлж calculate()-аас гарна. */
export interface AnalysisProvider {
  id: "rules" | "claude";
  generate(context: AnalysisContext): Promise<Narrative>;
}
