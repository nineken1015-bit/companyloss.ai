import { AlertCircle, CheckCircle2, FileText, LoaderCircle, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { ACCEPT, checkNameAndSize, MAX_FILES } from "../../documents/files";
import { DocumentError, type Extraction } from "../../documents/types";

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  hash: string;
  progress: number;
  status: "reading" | "done" | "error";
  error?: string;
  extraction?: Extraction;
}

const STAGE = (p: number) => (p < 30 ? "Файлыг ачаалж байна" : p < 90 ? "Агуулгыг уншиж байна" : "Утгуудыг таньж байна");

async function fingerprint(bytes: Uint8Array) {
  if (!crypto.subtle) return "";
  const hash = await crypto.subtle.digest("SHA-256", bytes.slice().buffer);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function UploadArea({ files, onChange }: { files: UploadedFile[]; onChange: (update: (files: UploadedFile[]) => UploadedFile[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const hashes = useRef(new Map<string, string>());
  const count = useRef(files.length);
  count.current = files.length;
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");

  const update = (id: string, patch: Partial<UploadedFile>) => onChange((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  const process = async (id: string, file: File) => {
    try {
      const kind = checkNameAndSize(file.name, file.size);
      const bytes = new Uint8Array(await file.arrayBuffer());
      update(id, { progress: 20 });
      const hash = await fingerprint(bytes);
      if (hash && [...hashes.current].some(([other, h]) => other !== id && h === hash))
        throw new DocumentError("type", "Ижил агуулгатай файл аль хэдийн нэмэгдсэн байна.");
      if (hash) hashes.current.set(id, hash);
      const { readDocument } = await import("../../documents/read");
      const extraction = await readDocument(file.name, kind, bytes, (progress) => update(id, { progress }));
      update(id, { status: "done", progress: 100, extraction, hash });
    } catch (error) {
      // Агуулгыг лог руу бичихгүй
      update(id, { status: "error", error: error instanceof DocumentError ? error.message : "Файлыг уншихад алдаа гарлаа. Дахин оролдоно уу." });
    }
  };

  const add = (list: FileList | null) => {
    if (!list?.length) return;
    const room = MAX_FILES - count.current;
    const chosen = Array.from(list).slice(0, room);
    setNotice(list.length > room ? `Нэг удаад дээд тал нь ${MAX_FILES} файл нэмнэ.` : "");
    const entries = chosen.map((file) => ({ file, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` }));
    count.current += entries.length;
    onChange((old) => [...old, ...entries.map(({ file, id }) => ({ id, name: file.name, size: file.size, hash: "", progress: 5, status: "reading" as const }))]);
    void (async () => { for (const e of entries) await process(e.id, e.file); })();
  };

  const drop = (e: DragEvent) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); };

  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}
        className={`rounded-xl border-2 border-dashed p-6 text-center transition ${dragging ? "border-violet bg-violet-soft" : "border-line bg-mist"}`}>
        <UploadCloud className="mx-auto text-violet" size={32} aria-hidden />
        <p className="mt-2 font-bold">Санхүүгийн баримтаа энд чирж оруулна уу</p>
        <p className="mt-1 text-sm text-muted">Excel, PDF, CSV, Word (.docx). Файл бүр 10MB хүртэл. Файл таны төхөөрөмжөөс гарахгүй.</p>
        <button type="button" className="btn-secondary mt-3" onClick={() => input.current?.click()}>Файл сонгох</button>
        <input ref={input} type="file" multiple accept={ACCEPT} className="sr-only" tabIndex={-1} aria-label="Санхүүгийн баримт сонгох"
          onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </div>
      {notice && <p role="alert" className="mt-2 text-sm font-semibold text-loss">{notice}</p>}
      <ul className="mt-3 space-y-2" aria-live="polite">
        {files.map((f) => (
          <li key={f.id} className={`rounded-xl border p-3 ${f.status === "error" ? "border-loss/40 bg-loss-soft" : "border-line"}`}>
            <div className="flex items-center gap-3">
              {f.status === "reading" ? <LoaderCircle size={18} className="shrink-0 animate-spin text-violet" aria-hidden />
                : f.status === "done" ? <CheckCircle2 size={18} className="shrink-0 text-gain" aria-hidden />
                : <AlertCircle size={18} className="shrink-0 text-loss" aria-hidden />}
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-bold"><FileText size={14} className="shrink-0 text-muted" aria-hidden /><span className="truncate">{f.name}</span></p>
                <p className={`text-xs ${f.status === "error" ? "font-semibold text-loss" : "text-muted"}`}>
                  {f.status === "reading" ? STAGE(f.progress)
                    : f.status === "error" ? f.error
                    : `${(f.size / 1024).toFixed(0)} KB. Уншсан: ${f.extraction!.candidates.length} утга`}
                </p>
              </div>
              <button type="button" className="btn-secondary !px-2.5" aria-label={`${f.name} хасах`}
                onClick={() => { hashes.current.delete(f.id); onChange((list) => list.filter((x) => x.id !== f.id)); }}><Trash2 size={16} /></button>
            </div>
            {f.status === "reading" && (
              <div className="mt-2 h-1.5 rounded-full bg-line" role="progressbar" aria-valuenow={f.progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${f.progress}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
