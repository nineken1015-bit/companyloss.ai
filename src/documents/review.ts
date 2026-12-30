/** Хэрэглэгчийн шалгалтын үр дүнг тооцооллын маягт руу хөрвүүлэх цорын ганц зам */
import { fieldName, NUMERIC_FIELDS, NUMERIC_IDS } from "./fields";
import { parseAmount } from "./numbers";
import { summarize } from "./reconcile";
import type { Candidate, Evidence, Extraction, FieldId, Location } from "./types";

export interface Decision {
  status: "pending" | "confirmed" | "rejected";
  /** Засварлаж болох утга */
  text: string;
  /** Баримтын аль утгыг үндэслэсэн */
  source: string;
  edited: boolean;
}
export type Decisions = Record<FieldId, Decision>;

export function sourceText(file: string, l: Location) {
  return [
    file,
    l.sheet && `хуудас “${l.sheet}”`,
    l.page && `${l.page}-р хуудас`,
    l.table && `хүснэгт ${l.table}`,
    l.paragraph && `догол мөр ${l.paragraph}`,
    l.row && `мөр ${l.row}`,
    l.cell && `нүд ${l.cell}`,
  ].filter(Boolean).join(", ");
}

export const candidateSource = (c: Candidate) => sourceText(c.file, c.location);
export const format = (n: number) => n.toLocaleString("en-US");

export function initialDecisions(extraction: Extraction): Decisions {
  const out = {} as Decisions;
  for (const id of NUMERIC_IDS) {
    const s = summarize(extraction.candidates, id);
    out[id] = { status: "pending", text: s.value === null ? "" : format(s.value), source: s.value === null ? "" : candidateSource(s.candidates[0]), edited: false };
  }
  for (const id of ["companyName", "period"] as const) {
    const found = extraction.texts.filter((t) => t.field === id);
    const single = new Set(found.map((t) => t.value)).size === 1;
    out[id] = { status: "pending", text: single ? found[0].value : "", source: single ? sourceText(found[0].file, found[0].location) : "", edited: false };
  }
  return out;
}

export const decisionNumber = (d: Decision) => parseAmount(d.text)?.value ?? null;

/**
 * Зөвхөн "confirmed" төлөвтэй утгыг буцаана.
 * months: flow үзүүлэлтийг сарын дундаж болгох хуваагч. Сонгоогүй бол алдаа.
 */
export function apply(decisions: Decisions, months: number | null) {
  const form: Partial<Record<"name" | "revenue" | "expenses" | "rent" | "salaries" | "inventory" | "marketing" | "other", string>> = {};
  const evidence: Evidence[] = [];
  const errors: string[] = [];
  for (const id of Object.keys(decisions) as FieldId[]) {
    const d = decisions[id];
    if (d.status !== "confirmed") continue;
    const source = d.edited || !d.source ? `${d.source ? `${d.source}; ` : ""}гараар засварласан` : d.source;
    if (id === "companyName" || id === "period") {
      const value = d.text.trim();
      if (!value) { errors.push(`${fieldName(id)}: утга хоосон байна.`); continue; }
      if (id === "companyName") form.name = value;
      evidence.push({ field: id, documentValue: value, value, months: 1, source, edited: d.edited });
      continue;
    }
    const def = NUMERIC_FIELDS[id];
    const number = decisionNumber(d);
    if (number === null) { errors.push(`${def.name}: тоог зөв бичнэ үү.`); continue; }
    if (number < 0 && def.form) { errors.push(`${def.name}: сөрөг дүнг тооцоололд ашиглах боломжгүй.`); continue; }
    if (def.kind === "flow" && !months) { errors.push("Баримтын дүн хэдэн сарынх болохыг сонгоно уу."); break; }
    const divisor = def.kind === "flow" ? months! : 1;
    // Задаргааг доош бүхэлтгэнэ: нийлбэр нь нийт зарлагаас 1–2₮ давахаас сэргийлнэ
    const part = def.form && def.form !== "revenue" && def.form !== "expenses";
    const value = (part ? Math.floor : Math.round)(number / divisor);
    if (def.form) form[def.form] = format(value);
    evidence.push({ field: id, documentValue: number, value, months: divisor, source, edited: d.edited });
  }
  return { form, evidence, errors };
}

/** Маягт дээр дараа нь өөрчилсөн утгын эх сурвалжийг хаяна */
export function stillValid(evidence: Evidence[], input: object) {
  return evidence.filter((e) => {
    const key = e.field === "companyName" ? "name" : e.field === "period" ? undefined : NUMERIC_FIELDS[e.field].form;
    return !key || (input as Record<string, unknown>)[key] === e.value;
  });
}
