import { DocumentError } from "./types";

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 10;
const MAX_UNZIPPED = 100 * 1024 * 1024;
export const ACCEPT = ".xlsx,.xls,.pdf,.csv,.docx";
export type Kind = "xlsx" | "xls" | "pdf" | "csv" | "docx";

/** ZIP төвийн жагсаалтаас задарсан хэмжээг нийлбэрлэнэ (zip bomb-оос сэргийлнэ) */
function unzippedSize(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let total = 0;
  for (let i = 0; i + 46 <= bytes.length; i++) {
    if (view.getUint32(i, true) === 0x02014b50) {
      total += view.getUint32(i + 24, true);
      i += 45;
    }
  }
  return total;
}

const starts = (bytes: Uint8Array, magic: number[]) => magic.every((b, i) => bytes[i] === b);

export function checkNameAndSize(name: string, size: number): Kind {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (!["xlsx", "xls", "pdf", "csv", "docx"].includes(ext))
    throw new DocumentError("type", "Дэмжигдэхгүй файл. .xlsx, .xls, .pdf, .csv, .docx файл оруулна уу.");
  if (size === 0) throw new DocumentError("empty", "Файл хоосон байна.");
  if (size > MAX_BYTES) throw new DocumentError("size", "Файл 10MB-аас том байна.");
  return ext as Kind;
}

export function checkContent(kind: Kind, bytes: Uint8Array) {
  const zip = starts(bytes, [0x50, 0x4b]);
  const ole = starts(bytes, [0xd0, 0xcf, 0x11, 0xe0]);
  if ((kind === "xlsx" || kind === "docx") && ole)
    throw new DocumentError("password", "Файл нууц үгтэй эсвэл хуучин форматтай байна. Нууц үгийг арилгаж, дахин хадгална уу.");
  const ok =
    kind === "pdf" ? new TextDecoder("latin1").decode(bytes.subarray(0, 1024)).includes("%PDF-")
    : kind === "xlsx" || kind === "docx" ? zip
    : kind === "xls" ? ole
    : !zip && !ole && !starts(bytes, [0x25, 0x50, 0x44, 0x46]);
  if (!ok) throw new DocumentError("corrupt", "Файлын агуулга өргөтгөлтэйгөө тохирохгүй эсвэл файл эвдэрсэн байна.");
  if (zip && unzippedSize(bytes) > MAX_UNZIPPED) throw new DocumentError("limit", "Файлын задарсан хэмжээ хэт том байна.");
}
