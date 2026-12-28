import { calculate } from "../engine/calculations";
import { buildNarrative } from "../engine/rules";
import type { Analysis, Company, CompanyInput, Question } from "../types";

/** Бүх компани зохиомол, зөвхөн үзүүлэх зориулалттай. */
const SAMPLES: { id: string; input: CompanyInput; level: number; history: number }[] = [
  { id: "demo-cafe", level: 1.5, history: 3, input: { name: "Хөх Дэнлүү кафе", businessType: "food", revenue: 48_500_000, expenses: 44_900_000, employees: 11, rent: 7_500_000, salaries: 14_200_000, inventory: 17_300_000, marketing: 2_600_000, other: 1_900_000 } },
  { id: "demo-shop", level: 0.8, history: 1, input: { name: "Таван Эрдэнэс маркет", businessType: "retail", revenue: 126_000_000, expenses: 112_400_000, employees: 14, rent: 9_800_000, salaries: 18_500_000, inventory: 77_000_000, marketing: 1_800_000, other: 3_100_000 } },
  { id: "demo-salon", level: 2.1, history: 1, input: { name: "Саран Туяа салон", businessType: "beauty", revenue: 18_200_000, expenses: 19_100_000, employees: 6, rent: 3_800_000, salaries: 8_400_000, inventory: 2_900_000, marketing: 2_100_000, other: 900_000 } },
  { id: "demo-logistics", level: 1.1, history: 1, input: { name: "Алсын Зам тээвэр", businessType: "transport", revenue: 215_000_000, expenses: 189_000_000, employees: 32, rent: 8_000_000, salaries: 61_000_000, inventory: 48_000_000, marketing: 1_500_000, other: 52_000_000 } },
  { id: "demo-it", level: 0.5, history: 1, input: { name: "Нарлаг Код студи", businessType: "it", revenue: 72_000_000, expenses: 55_300_000, employees: 9, rent: 4_500_000, salaries: 39_000_000, inventory: 0, marketing: 6_200_000, other: 3_800_000 } },
];

/** Тогтмол (санамсаргүй биш) демо хариулт үүсгэнэ */
function demoAnswers(questions: Question[], level: number, seed: number) {
  return Object.fromEntries(
    questions.map((q, i) => {
      const wobble = ((i * 7 + seed * 3) % 5) / 2 - 1;
      return [q.id, Math.max(0, Math.min(3, Math.round(level + wobble)))];
    }),
  );
}

export function buildDemo(questions: Question[]) {
  const companies: Company[] = [];
  const analyses: Analysis[] = [];
  SAMPLES.forEach((s, index) => {
    const day = (month: number) => new Date(2026, month, 4 + index * 3, 11, 20).toISOString();
    companies.push({ ...s.input, id: s.id, createdAt: day(12 - s.history - 1), demo: true });
    for (let h = 0; h < s.history; h++) {
      const age = s.history - 1 - h; // 0 = хамгийн сүүлийнх
      const input = { ...s.input, revenue: Math.round(s.input.revenue * (1 - age * 0.05)) };
      const answers = demoAnswers(questions, s.level + age * 0.4, index);
      const metrics = calculate(input, questions, answers);
      analyses.push({
        id: `${s.id}-${h}`, companyId: s.id, createdAt: day(11 - age), input, answers,
        answeredCount: questions.length, metrics,
        narrative: buildNarrative(input, metrics, questions, answers), donePlan: [], demo: true,
      });
    }
  });
  return { companies, analyses };
}
