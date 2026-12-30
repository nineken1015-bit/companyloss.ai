import { matchField, normalizeLabel, NUMERIC_FIELDS } from "./fields";
import { declaredUnit, parseAmount } from "./numbers";
import type { Cell, Extraction, Location, NumericFieldId, ReadResult, Row, TextFinding } from "./types";

/** Дүн биш багана: дугаар, код, огноо, хувь, тоо ширхэг */
const SKIP_COLUMN = /^(№|#|д\/д|код|мөрийн (код|дугаар)|дугаар|огноо|он|сар|хувь|%|тоо|тоо ширхэг|ширхэг|нэгж үнэ|code|no\.?|date|year|qty|quantity|unit price)$/i;

const HEADER_WORD = /(дүн|үзүүлэлт|тайлант|өмнөх|amount|item|total|period)/i;

const where = (l: Location) => `${l.sheet ?? l.page ?? l.table ?? ""}`;

function amountOf(cell: Cell) {
  if (cell.number !== undefined) return { value: cell.number, multiplier: 1, foreign: undefined as string | undefined, typed: true };
  const parsed = parseAmount(cell.text);
  return parsed && { ...parsed, typed: false };
}

/** "Орлого: 12,000,000 ₮" гэсэн нэг мөр текстийг нэр, утга болгож салгана */
export function splitInline(cell: Cell): Cell[] {
  if (cell.number !== undefined) return [cell];
  const m = /^(.*?[^\d\s.,(−-])\s*(?:[:=]|\s[-–—]|\s)\s*(\(?[-−]?\d[\d\s.,]*\)?\s*(?:сая|тэрбум|мянган|мянга|мян\.?|million|billion|thousand)?\s*(?:₮|төгрөг|төг\.?|mnt|usd|\$)?\.?)$/i.exec(cell.text.trim());
  if (!m || !matchField(m[1])) return [cell];
  return [{ ...cell, text: m[1] }, { ...cell, text: m[2].replace(/\.$/, "") }];
}

function companyName(cells: Cell[]): { value: string; confidence: "high" | "review" } | null {
  const line = cells.map((c) => c.text).join(" ").trim();
  const labelled = /^(?:компанийн нэр|байгууллагын нэр|аж ахуйн нэгжийн нэр|company name|company|entity name)\s*[:\-–]?\s+(.{2,80})$/i.exec(line);
  if (labelled) return { value: labelled[1].trim(), confidence: "high" };
  const legal = /^[«"“]?([\p{L}\d][\p{L}\d .&'-]{1,60}?)[»"”]?\s+(ХХК|ХК|LLC|JSC)\.?$/u.exec(line);
  return legal ? { value: `${legal[1].trim()} ${legal[2]}`, confidence: "review" } : null;
}

export function periodMonths(text: string): number | undefined {
  const range = /(20\d\d)[./-](\d{1,2})[./-]\d{1,2}\s*(?:-|–|—|to|хүртэл|аас)\s*(20\d\d)[./-](\d{1,2})[./-]\d{1,2}/.exec(text);
  if (range) {
    const months = (Number(range[3]) - Number(range[1])) * 12 + Number(range[4]) - Number(range[2]) + 1;
    return months >= 1 && months <= 36 ? months : undefined;
  }
  if (/улирал|quarter|\bq[1-4]\b/i.test(text)) return 3;
  if (/хагас жил|half.?year/i.test(text)) return 6;
  if (/жилийн|annual|fiscal year|year ended/i.test(text)) return 12;
  if (/\d{1,2}\s*(?:-р|дугаар|дүгээр)?\s*сар(?:ын)?(?!\p{L})|monthly/iu.test(text)) return 1;
  return undefined;
}

function periodOf(cells: Cell[]): Omit<TextFinding, "file" | "location"> | null {
  const line = cells.map((c) => c.text).join(" ").trim();
  const labelled = /^(?:тайлант (?:үе|хугацаа)|хамрах хугацаа|reporting period|period)\s*[:\-–]?\s+(.{2,60})$/i.exec(line);
  if (labelled) return { field: "period", value: labelled[1].trim(), confidence: "high", months: periodMonths(labelled[1]) };
  if (line.length <= 90 && /20\d\d/.test(line) && periodMonths(line) && !cells.some((c) => matchField(c.text)))
    return { field: "period", value: line, confidence: "review", months: periodMonths(line) };
  return null;
}

export function extract(result: ReadResult, file: string): Extraction {
  const out: Extraction = { candidates: [], texts: [], emptyLabels: [], unrecognized: 0, warnings: [...result.warnings] };
  let group = "";
  let docUnit: number | null = null;
  let headers: string[] = [];
  let columnFields = new Map<number, { field: NumericFieldId; label: string; strong: boolean }>();
  const seenRows = new Map<string, Location>();
  let duplicates = 0;
  let n = 0;

  const push = (field: NumericFieldId, cell: Cell, row: Row, label: string, strong: boolean, column: string | undefined) => {
    const amount = amountOf(cell)!;
    const notes: string[] = [];
    const rowUnit = declaredUnit(label) ?? (column ? declaredUnit(column) : null);
    const unit = amount.multiplier !== 1 ? 1 : (rowUnit ?? docUnit ?? 1);
    if (unit !== 1) notes.push(`Баримтад заасан нэгжээр ×${unit.toLocaleString("en-US")} үржүүлсэн`);
    if (amount.multiplier !== 1) notes.push(`“${cell.text}” гэснийг ${amount.multiplier.toLocaleString("en-US")}-аар үржүүлж уншсан`);
    if (amount.foreign) notes.push(`Гадаад валют (${amount.foreign}). Төгрөг рүү хөрвүүлээгүй`);
    if (amount.value === null) notes.push("Тооны бичиглэл хоёрдмол утгатай (мянгатын эсвэл бутархайн цэг)");
    if (NUMERIC_FIELDS[field].weak?.includes(normalizeLabel(label))) notes.push("Ойролцоо нэршил. Утга нь тохирох эсэхийг шалгана уу");
    let value = amount.value === null || amount.foreign ? null : Math.round(amount.value * unit);
    // "Цэвэр алдагдал 500" → −500
    if (field === "profit" && value !== null && value > 0 && /алдагдал|loss/i.test(label) && !/ашиг|profit/i.test(label)) value = -value;
    out.candidates.push({
      id: `${file}#${n++}`, field, value, raw: cell.text, label, column, file,
      location: { ...row.location, cell: cell.ref },
      confidence: strong && !notes.length ? "high" : "review",
      notes,
    });
  };

  for (const source of result.rows) {
    const row: Row = { ...source, cells: source.cells.flatMap(splitInline) };
    if (where(row.location) !== group) {
      group = where(row.location);
      headers = [];
      columnFields = new Map();
    }
    const line = row.cells.map((c) => c.text).join(" ");
    const unit = declaredUnit(line);
    if (unit && row.cells.every((c) => c.number === undefined && !matchField(c.text))) docUnit = unit;

    if (!out.texts.some((t) => t.field === "companyName")) {
      const name = companyName(row.cells);
      if (name) out.texts.push({ field: "companyName", ...name, file, location: row.location });
    }
    const period = periodOf(row.cells);
    if (period) out.texts.push({ ...period, file, location: row.location });

    const matches = row.cells.map((c) => (c.number === undefined ? matchField(c.text) : null));
    const amounts = row.cells.map(amountOf);
    const isYear = (i: number) => { const v = amounts[i]?.value; return !!v && Number.isInteger(v) && v >= 1990 && v <= 2100; };
    const numeric = row.cells.map((_, i) => i).filter((i) => amounts[i]);

    // Толгой мөр: дүнгүй, хоёроос дээш бичвэртэй. "Орлого | -" бол толгой биш, дутуу утга.
    const matched = matches.flatMap((m, i) => (m ? [[i, { field: m.field, label: row.cells[i].text, strong: m.strong }] as const] : []));
    const looksLikeHeader = matched.length !== 1 || matched[0][0] > 0 || row.cells.some((c) => SKIP_COLUMN.test(c.text) || HEADER_WORD.test(c.text) && !matchField(c.text));
    if (numeric.every(isYear) && row.cells.filter((c) => c.text.trim()).length >= 2 && looksLikeHeader) {
      headers = row.cells.map((c) => c.text.trim());
      columnFields = new Map(matched);
      continue;
    }
    // PDF-д хоосон нүд алга болдог тул нүдний тоо таарахгүй бол баганаар таахгүй
    const aligned = row.location.page === undefined || row.cells.length === headers.length;

    const labelIndex = matches.findIndex(Boolean);
    const usable = numeric.filter((i) => i !== labelIndex && !(aligned && SKIP_COLUMN.test(headers[i] ?? "")) && !(i === 0 && labelIndex > 0));

    if (labelIndex >= 0) {
      const match = matches[labelIndex]!;
      const label = row.cells[labelIndex].text.trim();
      if (!usable.length) {
        out.emptyLabels.push({ field: match.field, label, file, location: row.location });
        continue;
      }
      const key = `${normalizeLabel(label)}|${usable.map((i) => amounts[i]!.value).join("|")}|${row.cells.map((c) => c.text).join("|")}`;
      if (seenRows.has(key)) duplicates++;
      seenRows.set(key, row.location);
      for (const i of usable)
        push(match.field, row.cells[i], row, label, match.strong && usable.length === 1, (aligned && headers[i]) || undefined);
    } else if (aligned && columnFields.size && usable.some((i) => columnFields.has(i))) {
      for (const i of usable) {
        const column = columnFields.get(i);
        if (column) push(column.field, row.cells[i], row, column.label, false, column.label);
      }
    } else if (usable.some((i) => Math.abs(amounts[i]!.value ?? 0) >= 1000 && !isYear(i))) {
      out.unrecognized++;
    }
  }

  if (duplicates) out.warnings.push(`${file}: ${duplicates} мөр бүрэн давхардсан байна.`);
  return out;
}
