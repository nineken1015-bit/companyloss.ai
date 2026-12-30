/**
 * Хөтөч дээр файлыг уншина. Файл, түүний агуулга сүлжээгээр хаашаа ч илгээгдэхгүй, хадгалагдахгүй, лог бичихгүй.
 */
import { extract } from "./extract";
import { checkContent, type Kind } from "./files";
import SpreadsheetWorker from "./spreadsheet.worker?worker&inline";
import { DocumentError, type Extraction, type ReadResult } from "./types";

const TIMEOUT = 30_000;

/** SheetJS-ийг тусдаа worker-т ажиллуулна: гацвал зогсоож, гол хуудсыг prototype pollution-оос тусгаарлана */
function inWorker(bytes: Uint8Array, kind: "xlsx" | "xls" | "csv") {
  return new Promise<ReadResult>((resolve, reject) => {
    const worker = new SpreadsheetWorker();
    const done = (action: () => void) => { clearTimeout(timer); worker.terminate(); action(); };
    const timer = setTimeout(() => done(() => reject(new DocumentError("timeout", "Файл уншихад хэт удаан байна. Жижиг файл болгон хуваана уу."))), TIMEOUT);
    worker.onmessage = (e) => done(() => (e.data.ok ? resolve(e.data.result) : reject(new DocumentError(e.data.code, e.data.message))));
    worker.onerror = () => done(() => reject(new DocumentError("corrupt", "Файлыг уншиж чадсангүй.")));
    worker.postMessage({ bytes, kind });
  });
}

export async function readDocument(name: string, kind: Kind, bytes: Uint8Array, onProgress: (percent: number) => void): Promise<Extraction> {
  checkContent(kind, bytes);
  onProgress(30);
  let result: ReadResult;
  if (kind === "pdf") {
    const [pdfjs, worker, { readPdf }] = await Promise.all([
      import("pdfjs-dist/legacy/build/pdf.mjs"),
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
      import("./readers/pdf"),
    ]);
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    result = await readPdf(pdfjs, bytes, (f) => onProgress(30 + Math.round(f * 55)));
  } else if (kind === "docx") {
    result = await (await import("./readers/docx")).readDocx(bytes);
  } else {
    result = await inWorker(bytes, kind);
  }
  onProgress(90);
  const extraction = extract(result, name);
  onProgress(100);
  return extraction;
}
