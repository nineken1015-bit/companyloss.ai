import { businessType } from "../data/businessTypes";
import { categoryName } from "../data/categories";
import { mnt, pct } from "../lib/format";
import type { CompanyInput, Finding, Metrics, Narrative, Question } from "../types";

/** Муу хариулсан асуултуудыг нөлөөгөөр нь эрэмбэлнэ */
export function weakSpots(questions: Question[], answers: Record<string, number>, metrics: Metrics) {
  return questions
    .filter((q) => q.active)
    .map((q) => {
      const points = q.options[answers[q.id]]?.points ?? 0;
      const cat = metrics.categories.find((c) => c.id === q.category)!;
      return { q, points, applicable: cat.applicable, impact: q.weight * points * (1 + cat.loss / Math.max(1, metrics.revenue) * 100) };
    })
    .filter((x) => x.points >= 1 && x.applicable)
    .sort((a, b) => b.impact - a.impact);
}

const BENCH_LABELS = { rent: "Түрээс", salaries: "Цалин", inventory: "Бараа материал", marketing: "Маркетинг" } as const;

export function benchmarkGaps(input: CompanyInput): Finding[] {
  const type = businessType(input.businessType);
  return (Object.keys(BENCH_LABELS) as (keyof typeof BENCH_LABELS)[]).flatMap((k) => {
    const share = input[k] / input.revenue;
    const excess = input[k] - type.bench[k] * input.revenue;
    if (excess <= input.revenue * 0.01) return [];
    return [{
      title: `${BENCH_LABELS[k]}ийн зардал жишгээс өндөр`,
      detail: `Орлогын ${pct(share * 100)} байна. “${type.name}” төрлийн таамаг жишиг ${pct(type.bench[k] * 100)}.`,
      amount: Math.round(excess),
    }];
  });
}

export function buildNarrative(input: CompanyInput, metrics: Metrics, questions: Question[], answers: Record<string, number>): Narrative {
  const weak = weakSpots(questions, answers, metrics);
  const top = [...metrics.categories].filter((c) => c.applicable).sort((a, b) => b.risk - a.risk);

  const causes: Finding[] = [];
  if (metrics.profit < 0)
    causes.push({ title: "Зарлага орлогоосоо давсан", detail: `Сар бүр ${mnt(-metrics.profit)}-ийн алдагдалтай ажиллаж байна.` });
  else if (metrics.margin < 10)
    causes.push({ title: "Ашгийн маржин нимгэн", detail: `Маржин ${pct(metrics.margin)} тул орлого бага зэрэг буурахад алдагдалд орно.` });
  causes.push(...weak.slice(0, 5).map(({ q }) => ({ title: categoryName(q.category), detail: q.cause })));
  if (!causes.length) causes.push({ title: "Ноцтой шалтгаан илрээгүй", detail: "Хариултууд сайн байна. Үзүүлэлтээ сар бүр хянаж, тогтвортой хадгалаарай." });

  const hiddenExpenses: Finding[] = [];
  if (metrics.unclassified > metrics.expenses * 0.01)
    hiddenExpenses.push({ title: "Ангилагдаагүй зарлага", detail: "Нийт зарлагаас задаргаанд ороогүй дүн. Юунд зарцуулсныг шалгана уу.", amount: metrics.unclassified });
  hiddenExpenses.push(...benchmarkGaps(input));
  hiddenExpenses.push(...weak.filter((w) => w.q.hiddenCost && w.points >= 2).slice(0, 6).map(({ q }) => ({
    title: q.hiddenCost!, detail: `Шалгах шаардлагатай: ${categoryName(q.category).toLowerCase()}.`,
  })));

  const improvements: Finding[] = weak.slice(0, 7).map(({ q }) => ({ title: categoryName(q.category), detail: q.advice }));
  if (!improvements.length) improvements.push({ title: "Хяналтаа хадгалах", detail: "Сар бүр орлого, зардал, маржингаа хянаж, улирал бүр оношилгоог давтана уу." });

  const actions = weak.map((w) => w.q.action);
  const plan = [
    { week: 1, theme: "Бүртгэл ба хэмжилт", tasks: ["Сүүлийн 3 сарын бүх зарлагыг ангиллаар нь задал", ...actions.slice(0, 2)] },
    { week: 2, theme: "Хамгийн том алдагдлыг зогсоох", tasks: [`“${categoryName(top[0].id)}” ангиллын хариуцагчийг томил`, ...actions.slice(2, 4)] },
    { week: 3, theme: "Процессыг сайжруулах", tasks: actions.slice(4, 7) },
    { week: 4, theme: "Үр дүнг шалгах", tasks: ["Энэ сарын орлого, зарлагыг өмнөх сартай харьцуул", "Оношилгоог дахин бөглөж оноогоо харьцуул"] },
  ].map((w) => (w.tasks.length ? w : { ...w, tasks: ["Сайн ажиллаж буй дүрмүүдээ бичгээр баримтжуул"] }));

  const level = metrics.healthScore >= 75 ? "бага" : metrics.healthScore >= 50 ? "дунд" : "өндөр";
  const riskAssessment =
    `Санхүүгийн эрсдэл ${level} түвшинд байна. Ашгийн маржин ${pct(metrics.margin)}, асуулгын эрсдэлийн оноо ${metrics.riskScore}/100. ` +
    `Хамгийн сул тал: ${categoryName(top[0].id).toLowerCase()} (${top[0].risk}/100), дараа нь ${categoryName(top[1].id).toLowerCase()} (${top[1].risk}/100).`;

  return { source: "rules", riskAssessment, causes, hiddenExpenses, improvements, plan };
}
