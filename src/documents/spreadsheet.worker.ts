import { readSpreadsheet } from "./readers/spreadsheet";
import { DocumentError } from "./types";

self.onmessage = (event: MessageEvent<{ bytes: Uint8Array; kind: "xlsx" | "xls" | "csv" }>) => {
  try {
    self.postMessage({ ok: true, result: readSpreadsheet(event.data.bytes, event.data.kind) });
  } catch (error) {
    const known = error instanceof DocumentError ? error : new DocumentError("corrupt", "Файлыг уншиж чадсангүй.");
    self.postMessage({ ok: false, code: known.code, message: known.message });
  }
};
