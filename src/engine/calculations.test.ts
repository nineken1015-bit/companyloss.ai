import { describe, expect, it } from "vitest";
import { DEFAULT_QUESTIONS } from "../data/questions";
import { validateCompany, type FormValues } from "../lib/validation";
import { calculate, financialRisk } from "./calculations";
import { buildNarrative } from "./rules";

const input = { name: "Тест", businessType: "food", revenue: 40e6, expenses: 36e6, employees: 8, rent: 6e6, salaries: 12e6, inventory: 13e6, marketing: 2e6, other: 1e6 };
const all = (i: number) => Object.fromEntries(DEFAULT_QUESTIONS.map((q) => [q.id, i]));

describe("тооцоолол", () => {
  it("асуулт 25-аас дээш, бүр 4 хариулттай", () => {
    expect(DEFAULT_QUESTIONS.length).toBeGreaterThanOrEqual(25);
    expect(DEFAULT_QUESTIONS.every((q) => q.options.length === 4)).toBe(true);
  });
  it("хамгийн сайн хариулт: эрсдэл, алдагдал 0", () => {
    const m = calculate(input, DEFAULT_QUESTIONS, all(0));
    expect([m.riskScore, m.totalLoss]).toEqual([0, 0]);
    expect(m.profit).toBe(4e6);
    expect(m.margin).toBeCloseTo(10);
  });
  it("хамгийн муу хариулт: эрсдэл 100, алдагдал эерэг", () => {
    const m = calculate(input, DEFAULT_QUESTIONS, all(3));
    expect(m.riskScore).toBe(100);
    expect(m.savingsHigh).toBeLessThan(m.totalLoss);
    expect(m.unclassified).toBe(2e6);
    expect(buildNarrative(input, m, DEFAULT_QUESTIONS, all(3)).plan).toHaveLength(4);
  });
  it("бараагүй бизнест бараа материалын алдагдал тооцохгүй", () => {
    const m = calculate({ ...input, inventory: 0 }, DEFAULT_QUESTIONS, all(3));
    expect(m.categories.find((c) => c.id === "inventory")).toMatchObject({ loss: 0, applicable: false });
  });
  it("маржингийн эрсдэл тасралтгүй", () => {
    expect([financialRisk(25), financialRisk(20), financialRisk(0), financialRisk(-50)]).toEqual([10, 10, 70, 100]);
  });
});

describe("шалгалт", () => {
  const ok: FormValues = { name: "Тест ХХК", businessType: "retail", revenue: "10,000,000", expenses: "8,000,000", employees: "2", rent: "1,000,000", salaries: "2,000,000", inventory: "4,000,000", marketing: "0", other: "0" };
  it("зөв утгыг хүлээн авна", () => expect(validateCompany(ok).data?.revenue).toBe(1e7));
  it("алдааг барина", () => {
    expect(validateCompany({ ...ok, revenue: "0" }).errors.revenue).toBeTruthy();
    expect(validateCompany({ ...ok, rent: "-5" }).errors.rent).toBeTruthy();
    expect(validateCompany({ ...ok, expenses: "1,000" }).errors.expenses).toBeTruthy();
    expect(validateCompany({ ...ok, salaries: "0" }).errors.salaries).toBeTruthy();
    expect(validateCompany({ ...ok, name: " " }).errors.name).toBeTruthy();
  });
});
