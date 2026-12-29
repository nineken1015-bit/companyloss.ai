import { describe, expect, it } from "vitest";
import { validateCompany, type FormValues } from "../lib/validation";
import { calculate, financialRisk } from "./calculations";
import { buildNarrative } from "./rules";

const input = { name: "Тест", businessType: "food", revenue: 40e6, expenses: 36e6, employees: 8, rent: 6e6, salaries: 12e6, inventory: 13e6, marketing: 2e6, other: 1e6 };

describe("тооцоолол", () => {
  it("жишгээс давсан дүн ба ангилагдаагүй зардлыг алдагдалд тооцно", () => {
    const m = calculate(input);
    expect([m.profit, m.unclassified]).toEqual([4e6, 2e6]);
    // түрээс 6 − 4.8, цалин 12 − 10, бараа 13 < 14, маркетинг 2 = 2, ангилагдаагүй 2
    expect(m.totalLoss).toBe(5.2e6);
    expect(m.healthScore + m.riskScore).toBe(100);
    expect(buildNarrative(input, m).hiddenExpenses).toHaveLength(3);
  });
  it("хэтрэлтгүй бол алдагдал 0", () => {
    const lean = { ...input, expenses: 20e6, rent: 3e6, salaries: 8e6, inventory: 8e6, marketing: 1e6, other: 0 };
    const m = calculate(lean);
    expect(m.totalLoss).toBe(0);
    expect(buildNarrative(lean, m).causes).toHaveLength(1);
  });
  it("бараагүй бизнест бараа материалын ангилал хамаарахгүй", () => {
    const m = calculate({ ...input, inventory: 0 });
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
