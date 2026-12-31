import { readFileSync } from "node:fs";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { calculate } from "../src/engine/calculations";
import { extract } from "../src/documents/extract";
import { checkContent, checkNameAndSize, MAX_BYTES } from "../src/documents/files";
import { matchField } from "../src/documents/fields";
import { parseAmount } from "../src/documents/numbers";
import { checkTotals, merge, summarize } from "../src/documents/reconcile";
import { apply, initialDecisions, stillValid, type Decisions } from "../src/documents/review";
import { readDocx } from "../src/documents/readers/docx";
import { readPdf } from "../src/documents/readers/pdf";
import { readSpreadsheet } from "../src/documents/readers/spreadsheet";
import type { Extraction, FieldId } from "../src/documents/types";
import { validateCompany } from "../src/lib/validation";

const load = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const value = (e: Extraction, field: Parameters<typeof summarize>[1]) => summarize(e.candidates, field).value;
const csv = (text: string) => extract(readSpreadsheet(new TextEncoder().encode(text), "csv"), "t.csv");
const confirm = (d: Decisions, ...ids: FieldId[]) => { for (const id of ids) d[id].status = "confirmed"; return d; };

function expectReport(e: Extraction) {
  expect(value(e, "revenue")).toBe(48_000_000);
  expect(value(e, "expenses")).toBe(41_000_000);
  expect(value(e, "salaries")).toBe(12_000_000);
  expect(value(e, "rent")).toBe(6_000_000);
  expect(value(e, "inventory")).toBe(15_000_000);
  expect(value(e, "marketing")).toBe(2_000_000);
  expect(value(e, "other")).toBe(3_000_000);
  expect(value(e, "assets")).toBe(250_000_000);
  expect(value(e, "liabilities")).toBe(90_000_000);
  expect(value(e, "profit")).toBe(7_000_000);
}

describe("Excel", () => {
  it(".xlsx: утга, хуудас, мөр, нүд, нэр, хугацааг уншина", () => {
    const e = extract(readSpreadsheet(load("report.xlsx"), "xlsx"), "report.xlsx");
    expectReport(e);
    expect(summarize(e.candidates, "revenue").candidates[0]).toMatchObject({ file: "report.xlsx", location: { sheet: "Орлого", row: 4, cell: "B4" }, confidence: "high" });
    expect(e.texts.find((t) => t.field === "companyName")?.value).toBe("Жишээ Тест ХХК");
    expect(e.texts.find((t) => t.field === "period")?.months).toBe(3);
  });
  it(".xls (хуучин формат)", () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Орлого", "Цалин"], [5_000_000, 1_000_000]]), "S");
    const bytes = new Uint8Array(XLSX.write(book, { type: "array", bookType: "xls" }));
    checkContent("xls", bytes);
    const e = extract(readSpreadsheet(bytes, "xls"), "old.xls");
    expect([value(e, "revenue"), value(e, "salaries")]).toEqual([5_000_000, 1_000_000]);
  });
});

describe("CSV", () => {
  it("BOM, таслалтай тоо", () => expectReport(extract(readSpreadsheet(load("report.csv"), "csv"), "report.csv")));
  it("давхардсан мөр, зөрүүтэй утгыг илрүүлж, өөрөө сонгохгүй", () => {
    const e = extract(readSpreadsheet(load("duplicates.csv"), "csv"), "duplicates.csv");
    const rent = summarize(e.candidates, "rent");
    expect([rent.status, rent.value, rent.candidates.length]).toEqual(["conflict", null, 3]);
    expect(e.warnings.join()).toContain("давхардсан");
    expect(initialDecisions(e).rent.text).toBe("");
  });
  it("ижил утга хоёр файлд байвал давхардал", () => {
    const one = csv("Орлого,100000\n");
    expect(summarize(merge([one, one]).candidates, "revenue").status).toBe("duplicate");
  });
  it("буруу утгыг таахгүй", () => {
    const e = extract(readSpreadsheet(load("bad-values.csv"), "csv"), "bad.csv");
    expect(summarize(e.candidates, "revenue").status).toBe("missing");
    expect(e.emptyLabels.map((l) => l.field)).toContain("revenue");
    expect(summarize(e.candidates, "salaries").status).toBe("unreadable");
    expect(value(e, "rent")).toBe(-500_000);
    expect(value(e, "marketing")).toBeNull();
    expect(e.unrecognized).toBe(1); // "Утас" орлого, зардалд орохгүй
    expect(checkTotals({ expenses: 1000, other: 9000 })).toHaveLength(1);
    expect(checkTotals({ rent: -500_000 })).toHaveLength(1);
  });
  it("толгой мөртэй хүснэгт", () => {
    const e = csv("Сар,Орлого,Зардал\n1-р сар,500000,400000\n2-р сар,600000,450000\n");
    expect(summarize(e.candidates, "revenue")).toMatchObject({ status: "conflict", value: null });
    expect(e.candidates.every((c) => c.confidence === "review")).toBe(true);
  });
  it("хоосон файл", () => expect(() => readSpreadsheet(new TextEncoder().encode("  \n"), "csv")).toThrow("мэдээлэл алга"));
});

describe("PDF", () => {
  const read = async (name: string) => extract(await readPdf(pdfjs, load(name)), name);
  it("текст, хуудас, мөр", async () => {
    const e = await read("report.pdf");
    expectReport(e);
    expect(value(e, "loans")).toBe(35_000_000);
    expect(summarize(e.candidates, "revenue").candidates[0].location).toMatchObject({ page: 1 });
    expect(e.texts.find((t) => t.field === "period")?.months).toBe(3);
  });
  it("скан PDF-ийг уншсан мэт харагдуулахгүй", async () => {
    await expect(read("scanned.pdf")).rejects.toMatchObject({ code: "ocr" });
  });
  it("хэсэгчлэн скан бол анхааруулна", async () => expect((await read("mixed.pdf")).warnings.join()).toContain("OCR"));
  it("нууц үгтэй", async () => { await expect(read("protected.pdf")).rejects.toMatchObject({ code: "password" }); });
});

describe("DOCX", () => {
  it("хүснэгт ба мянган төгрөгийн нэгж", async () => {
    const e = extract(await readDocx(load("report.docx")), "report.docx");
    expectReport(e);
    expect(e.candidates[0].confidence).toBe("review");
    expect(e.candidates[0].notes.join()).toContain("×1,000");
    expect(e.texts[0].value).toBe("Жишээ Тест ХХК");
  });
  it("хоосон баримт", async () => { await expect(readDocx(load("empty.docx"))).rejects.toMatchObject({ code: "empty" }); });
});

describe("буруу файл", () => {
  it("төрөл, хэмжээ", () => {
    expect(() => checkNameAndSize("a.exe", 10)).toThrow("Дэмжигдэхгүй");
    expect(() => checkNameAndSize("a.pdf", 0)).toThrow("хоосон");
    expect(() => checkNameAndSize("a.pdf", MAX_BYTES + 1)).toThrow("10MB");
    expect(checkNameAndSize("A.XLSX", MAX_BYTES)).toBe("xlsx");
  });
  it("агуулга нь өргөтгөлтэй таарахгүй", () => {
    const text = new TextEncoder().encode("hello");
    for (const kind of ["pdf", "xlsx", "xls", "docx"] as const) expect(() => checkContent(kind, text)).toThrow();
    expect(() => checkContent("csv", load("report.xlsx"))).toThrow();
  });
  it("эвдэрсэн файл", async () => {
    const broken = new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3]);
    await expect(readDocx(broken)).rejects.toMatchObject({ code: "corrupt" });
    expect(() => readSpreadsheet(broken, "xlsx")).toThrow();
    await expect(readPdf(pdfjs, new TextEncoder().encode("%PDF-1.4 junk"))).rejects.toMatchObject({ code: "corrupt" });
  });
});

describe("таних ба тоо задлах", () => {
  it("тоо", () => {
    const v = (s: string) => parseAmount(s)?.value;
    expect([v("1 250 000₮"), v("1.250.000"), v("12,5 сая"), v("(1,000)"), v("2 тэрбум төгрөг")]).toEqual([1_250_000, 1_250_000, 12_500_000, -1000, 2e9]);
    expect([v("15%"), v("2026.03.31"), v("12abc"), v("0012")]).toEqual([undefined, undefined, undefined, undefined]);
    expect(v("1.250")).toBeNull();
  });
  it("төстэй нэрийг андуурахгүй", () => {
    expect(matchField("Түрээсийн орлого")?.field).not.toBe("rent"); // орлого, зардал биш
    for (const label of ["Орлогын албан татвар", "Цалингийн өглөг", "Бусад орлого", "Deferred revenue"])
      expect(matchField(label)?.field ?? "", label).not.toMatch(/^(revenue|salaries|rent)$/);
    expect(matchField("1.1 Борлуулалтын орлого")).toMatchObject({ field: "revenue", strong: true });
    expect(matchField("Total expenses")?.field).toBe("expenses");
  });
});

describe("баталгаажуулалт ба тооцоолол", () => {
  const extraction = extract(readSpreadsheet(load("report.xlsx"), "xlsx"), "report.xlsx");
  it("батлаагүй утга дамжихгүй", () => expect(apply(initialDecisions(extraction), 3)).toMatchObject({ form: {}, evidence: [] }));
  it("хугацаа сонгоогүй бол дамжуулахгүй", () => {
    const r = apply(confirm(initialDecisions(extraction), "revenue"), null);
    expect([r.errors.length, r.form.revenue]).toEqual([1, undefined]);
  });
  it("бүхэлтгэлээс болж задаргаа нийт дүнгээс давахгүй", () => {
    const e = csv("Нийт зардал,200\nЦалин,100\nТүрээс,100\n");
    const { form } = apply(confirm(initialDecisions(e), "expenses", "salaries", "rent"), 3);
    expect(Number(form.salaries) + Number(form.rent)).toBeLessThanOrEqual(Number(form.expenses));
  });
  it("баталсан утгыг сард шилжүүлж хөдөлгүүрт өгнө", () => {
    const d = confirm(initialDecisions(extraction), "companyName", "revenue", "expenses", "salaries", "rent", "inventory", "marketing", "other", "assets");
    d.marketing.status = "rejected";
    const { form, evidence, errors } = apply(d, 3);
    expect(errors).toEqual([]);
    expect(form.marketing).toBeUndefined();
    expect(evidence.find((e) => e.field === "assets")?.value).toBe(250_000_000);
    const result = validateCompany({ name: "", businessType: "retail", employees: "4", marketing: "0", revenue: "", expenses: "", rent: "", salaries: "", inventory: "", other: "", ...form });
    expect(result.errors).toEqual({});
    expect(calculate(result.data!).revenue).toBe(16_000_000);
    expect(stillValid(evidence, { ...result.data!, rent: 1 }).some((e) => e.field === "rent")).toBe(false);
  });
});
