import * as XLSX from "xlsx";
import { DocumentError, type Cell, type ReadResult, type Row } from "../types";

const MAX_ROWS = 20_000;

function decodeCsv(bytes: Uint8Array): { text: string; warning?: string } {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: new TextDecoder("utf-16le").decode(bytes) };
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return {
      text: new TextDecoder("windows-1251").decode(bytes),
      warning: "CSV файл UTF-8 биш тул Windows-1251 гэж уншлаа. Ө, Ү үсэг буруу гарсан байж болзошгүй. “CSV UTF-8” хэлбэрээр дахин хадгалахыг зөвлөж байна.",
    };
  }
}

export function readSpreadsheet(bytes: Uint8Array, kind: "xlsx" | "xls" | "csv"): ReadResult {
  const warnings: string[] = [];
  let book: XLSX.WorkBook;
  try {
    if (kind === "csv") {
      const { text, warning } = decodeCsv(bytes);
      if (warning) warnings.push(warning);
      if (!text.trim()) throw new DocumentError("empty", "Файлд уншигдах мэдээлэл алга.");
      // raw: тоог текстээр нь үлдээж өөрсдөө задална
      book = XLSX.read(text.replace(/^\uFEFF/, ""), { type: "string", raw: true });
    } else {
      book = XLSX.read(bytes, { type: "array", cellNF: true, cellDates: true });
    }
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    if (/password|encrypt/i.test(String(error))) throw new DocumentError("password", "Файл нууц үгтэй байна. Нууц үгийг арилгаад дахин оруулна уу.");
    throw new DocumentError("corrupt", "Файлыг уншиж чадсангүй. Эвдэрсэн байж болзошгүй.");
  }

  const rows: Row[] = [];
  let formulasWithoutValue = 0;
  book.SheetNames.forEach((name, index) => {
    const sheet = book.Sheets[name];
    if (!sheet?.["!ref"]) return;
    if (book.Workbook?.Sheets?.[index]?.Hidden) warnings.push(`“${name}” нуугдсан хуудсыг мөн уншсан.`);
    const range = XLSX.utils.decode_range(sheet["!ref"]);
    const lastRow = Math.min(range.e.r, range.s.r + MAX_ROWS - 1);
    const lastCol = Math.min(range.e.c, range.s.c + 49);
    if (range.e.r > lastRow || range.e.c > lastCol) warnings.push(`“${name}” хуудас хэт том тул зөвхөн эхний ${MAX_ROWS} мөр, 50 баганыг уншсан.`);
    for (let r = range.s.r; r <= lastRow; r++) {
      const cells: Cell[] = [];
      for (let c = range.s.c; c <= lastCol; c++) {
        const ref = XLSX.utils.encode_cell({ r, c });
        const cell = sheet[ref] as XLSX.CellObject | undefined;
        if (cell?.f && cell.v === undefined) formulasWithoutValue++;
        if (!cell || cell.v === undefined || cell.t === "e") cells.push({ text: "", ref });
        else if (cell.t === "n" && !String(cell.z ?? "").includes("%")) cells.push({ text: String(cell.v), number: cell.v as number, ref });
        else if (cell.t === "n") cells.push({ text: `${(cell.v as number) * 100}%`, ref });
        else if (cell.v instanceof Date) cells.push({ text: cell.v.toISOString().slice(0, 10), ref });
        else cells.push({ text: String(cell.v).trim(), ref });
      }
      // Баганын байрлалыг хадгалахын тулд зөвхөн сүүлийн хоосон нүдийг хасна
      while (cells.length && !cells[cells.length - 1].text) cells.pop();
      if (cells.length) rows.push({ location: { sheet: kind === "csv" ? undefined : name, row: r + 1 }, cells });
    }
  });
  if (formulasWithoutValue) warnings.push(`${formulasWithoutValue} томьёотой нүдний үр дүн файлд хадгалагдаагүй байна. Excel-д нээж дахин хадгална уу.`);
  if (!rows.length) throw new DocumentError("empty", "Файлд уншигдах мэдээлэл алга.");
  return { rows, warnings };
}
