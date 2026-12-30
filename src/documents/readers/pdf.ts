import type * as PdfJs from "pdfjs-dist";
import { DocumentError, type ReadResult, type Row } from "../types";

const MAX_PAGES = 100;
/** Хуудсанд үүнээс цөөн тэмдэгт байвал текст уншигдаагүй гэж үзнэ */
const MIN_CHARS = 20;
const OCR_MESSAGE = "Энэ PDF-ээс текст уншигдсангүй. Скан хийсэн (зурган) баримт байна. OCR (зургаас текст таних) шаардлагатай бөгөөд энэ хувилбар дэмжихгүй. Excel, Word эсвэл текст сонгогддог PDF оруулна уу.";

interface Item { str: string; x: number; y: number; width: number; height: number }

/** Нэг мөрөнд байгаа текстүүдийг зайгаар нь нүд болгоно */
function toRows(items: Item[], page: number): Row[] {
  const lines: Item[][] = [];
  for (const item of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line[0].y - item.y) <= Math.max(2, item.height * 0.4)) line.push(item);
    else lines.push([item]);
  }
  return lines.map((line, index) => {
    line.sort((a, b) => a.x - b.x);
    const cells: string[] = [];
    let end = -Infinity;
    for (const item of line) {
      const gap = item.x - end;
      if (gap > item.height * 0.9) cells.push(item.str);
      else cells[cells.length - 1] += (gap > item.height * 0.15 ? " " : "") + item.str;
      end = item.x + item.width;
    }
    return { location: { page, row: index + 1 }, cells: cells.map((text) => ({ text: text.replace(/\s+/g, " ").trim() })).filter((c) => c.text) };
  });
}

export async function readPdf(pdfjs: typeof PdfJs, bytes: Uint8Array, onProgress?: (fraction: number) => void): Promise<ReadResult> {
  const task = pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 });
  try {
    const doc = await task.promise;
    const rows: Row[] = [];
    const warnings: string[] = [];
    const blank: number[] = [];
    const pages = Math.min(doc.numPages, MAX_PAGES);
    if (doc.numPages > MAX_PAGES) warnings.push(`Зөвхөн эхний ${MAX_PAGES} хуудсыг уншсан.`);
    let broken = 0, total = 0;
    for (let number = 1; number <= pages; number++) {
      const content = await (await doc.getPage(number)).getTextContent();
      const items: Item[] = content.items.flatMap((i) =>
        "str" in i && i.str.trim() ? [{ str: i.str, x: i.transform[4], y: i.transform[5], width: i.width, height: i.height || 10 }] : [],
      );
      const text = items.map((i) => i.str).join("").replace(/\s/g, "");
      total += text.length;
      broken += (text.match(/[\ufffd\u0000-\u001f\ue000-\uf8ff]/g) ?? []).length;
      if (text.length < MIN_CHARS) blank.push(number);
      rows.push(...toRows(items, number));
      onProgress?.(number / pages);
    }
    if (blank.length === pages) throw new DocumentError("ocr", OCR_MESSAGE);
    if (total && broken / total > 0.2) throw new DocumentError("ocr", "PDF-ийн фонт текстийг зөв дамжуулахгүй байна. OCR шаардлагатай эсвэл эх Excel/Word файлыг оруулна уу.");
    if (blank.length) warnings.push(`OCR шаардлагатай: ${blank.join(", ")}-р хуудаснаас текст уншигдаагүй. Тэдгээр хуудасны мэдээлэл ороогүй.`);
    return { rows, warnings };
  } catch (error) {
    if (error instanceof DocumentError) throw error;
    if ((error as Error).name === "PasswordException") throw new DocumentError("password", "PDF нууц үгтэй байна. Нууц үгийг арилгаад дахин оруулна уу.");
    throw new DocumentError("corrupt", "PDF файлыг уншиж чадсангүй. Эвдэрсэн байж болзошгүй.");
  } finally {
    await task.destroy();
  }
}
