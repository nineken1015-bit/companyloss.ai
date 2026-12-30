import mammoth from "mammoth";
import { DocumentError, type ReadResult, type Row } from "../types";

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");

/** mammoth-ийн HTML-ээс догол мөр болон хүснэгтийн мөрүүдийг гаргана. HTML-ийг DOM-д оруулахгүй. */
export function htmlToRows(html: string): Row[] {
  const rows: Row[] = [];
  let table = 0, depth = 0, tableRow = 0, paragraph = 0, text = "";
  let cells: string[] | null = null;
  const flush = () => {
    const value = decode(text).replace(/\s+/g, " ").trim();
    text = "";
    return value;
  };
  for (const token of html.split(/(<[^>]*>)/)) {
    const tag = /^<(\/?)([a-z0-9]+)/i.exec(token);
    if (!tag) { text += token; continue; }
    const [, closing, name] = tag;
    if (name === "table") {
      depth += closing ? -1 : 1;
      if (!closing && depth === 1) { table++; tableRow = 0; }
    } else if (name === "tr") {
      if (!closing) { cells = []; text = ""; }
      else if (cells) {
        tableRow++;
        rows.push({ location: { table, row: tableRow }, cells: cells.map((t) => ({ text: t })) });
        cells = null;
      }
    } else if ((name === "td" || name === "th") && closing) cells?.push(flush());
    else if (/^(p|h[1-6]|li)$/.test(name)) {
      if (depth) text += " ";
      else if (closing) {
        const value = flush();
        if (value) rows.push({ location: { paragraph: ++paragraph }, cells: [{ text: value }] });
      }
    } else if (name === "br") text += " ";
  }
  return rows;
}

export async function readDocx(bytes: Uint8Array): Promise<ReadResult> {
  const data = bytes.slice();
  // Node (тест) Buffer хүлээнэ, хөтөч ArrayBuffer хүлээнэ
  const input = typeof Buffer !== "undefined" ? { buffer: Buffer.from(data) } : { arrayBuffer: data.buffer };
  let html: string;
  try {
    html = (await mammoth.convertToHtml(input, { convertImage: mammoth.images.imgElement(async () => ({ src: "" })) })).value;
  } catch {
    throw new DocumentError("corrupt", "Word файлыг уншиж чадсангүй. Эвдэрсэн байж болзошгүй.");
  }
  const rows = htmlToRows(html);
  if (!rows.some((r) => r.cells.some((c) => c.text))) {
    if (/<img/.test(html)) throw new DocumentError("ocr", "Баримт зөвхөн зурагтай байна. OCR шаардлагатай бөгөөд энэ хувилбар дэмжихгүй.");
    throw new DocumentError("empty", "Баримтад уншигдах текст алга.");
  }
  return { rows, warnings: /<img/.test(html) ? ["Баримт доторх зурган дээрх текстийг уншаагүй (OCR шаардлагатай)."] : [] };
}
