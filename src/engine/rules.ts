import { businessType } from "../data/businessTypes";
import { CATEGORIES, categoryName } from "../data/categories";
import { mnt, pct } from "../lib/format";
import type { CompanyInput, Finding, Metrics, Narrative } from "../types";

export function buildNarrative(input: CompanyInput, metrics: Metrics): Narrative {
  const type = businessType(input.businessType);
  const over = metrics.categories.filter((c) => c.loss > input.revenue * 0.01).sort((a, b) => b.loss - a.loss);
  const info = (id: string) => CATEGORIES.find((c) => c.id === id)!;

  const causes: Finding[] = [];
  if (metrics.profit < 0)
    causes.push({ title: "Зарлага орлогоосоо давсан", detail: `Сар бүр ${mnt(-metrics.profit)}-ийн алдагдалтай ажиллаж байна.` });
  else if (metrics.margin < 10)
    causes.push({ title: "Ашгийн маржин нимгэн", detail: `Маржин ${pct(metrics.margin)} тул орлого бага зэрэг буурахад алдагдалд орно.` });
  causes.push(...over.map((c) => c.id === "unclassified"
    ? { title: categoryName(c.id), detail: "Зарлагын нэг хэсэг юунд зарцуулагдсан нь тодорхойгүй байна." }
    : { title: `${categoryName(c.id)} өндөр`, detail: `Орлогод эзлэх хувь жишгээс давсан байна.` }));
  if (!causes.length) causes.push({ title: "Ноцтой шалтгаан илрээгүй", detail: "Үндсэн тоонууд жишгийн хүрээнд байна. Сар бүр хянаж хадгалаарай." });

  const hiddenExpenses: Finding[] = over.map((c) => ({
    title: c.id === "unclassified" ? categoryName(c.id) : `${categoryName(c.id)}: жишгээс илүү гарсан дүн`,
    detail: c.id === "unclassified"
      ? info(c.id).check
      : `Орлогын ${pct(c.share * 100)} байна, “${type.name}” төрлийн таамаг жишиг ${pct(c.bench * 100)}. ${info(c.id).check}`,
    amount: c.loss,
  }));

  const improvements: Finding[] = over.map((c) => ({ title: categoryName(c.id), detail: info(c.id).advice }));
  if (metrics.margin < 10)
    improvements.push({ title: "Үнэ ба ашиг", detail: "Бүтээгдэхүүн тус бүрийн өртөг, ашгийг тооцож үнээ хянан шинэчил." });
  if (!improvements.length) improvements.push({ title: "Хяналтаа хадгалах", detail: "Сар бүр орлого, зардал, маржингаа хянаж, шинжилгээгээ улирал бүр давтана уу." });

  const level = metrics.healthScore >= 75 ? "бага" : metrics.healthScore >= 50 ? "дунд" : "өндөр";
  const riskAssessment =
    `Санхүүгийн эрсдэл ${level} түвшинд байна. Ашгийн маржин ${pct(metrics.margin)}, эрсдэлийн оноо ${metrics.riskScore}/100. ` +
    (over.length ? `Хамгийн их анхаарах зүйл: ${categoryName(over[0].id).toLowerCase()} (${mnt(over[0].loss)}).` : "Зардлын ангиллуудад мэдэгдэхүйц хэтрэлт алга.");

  return { source: "rules", riskAssessment, causes, hiddenExpenses, improvements };
}
