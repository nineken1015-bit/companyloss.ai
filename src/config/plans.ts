/**
 * Үнийн тохиргоо. FREE_MODE = true үед бүх боломж үнэгүй, ямар ч хязгаар, төлбөр байхгүй.
 * Төлбөр нэвтрүүлэхдээ FREE_MODE-г унтраахаас гадна серверт (RLS/функц) багцын шалгалт нэмэх ёстой:
 * frontend-ийн шалгалт дангаараа хамгаалалт биш.
 */
export const FREE_MODE: boolean = true;

export type PlanId = "starter" | "business" | "enterprise";
export type Feature = "analysis" | "documents" | "cloudReports" | "organizations" | "members";

export const PLANS: { id: PlanId; code: string; name: string; priceMnt: number; features: Feature[]; items: string[] }[] = [
  { id: "starter", code: "STARTER", name: "Эхлэл", priceMnt: 0, features: ["analysis", "documents"],
    items: ["Санхүүгийн шинжилгээ", "Баримт унших", "Тайлан ба PDF"] },
  { id: "business", code: "BUSINESS", name: "Бизнес", priceMnt: 49_000, features: ["analysis", "documents", "cloudReports", "organizations"],
    items: ["Эхлэл багцын бүх боломж", "Үүлэн хадгалалт", "Байгууллагын бүртгэл"] },
  { id: "enterprise", code: "ENTERPRISE", name: "Байгууллага", priceMnt: 149_000, features: ["analysis", "documents", "cloudReports", "organizations", "members"],
    items: ["Бизнес багцын бүх боломж", "Олон гишүүн, эрхийн түвшин", "Урилга"] },
];

export const canUseFeature = (feature: Feature, plan: PlanId = "starter", freeMode = FREE_MODE) =>
  freeMode || PLANS.find((p) => p.id === plan)!.features.includes(feature);
