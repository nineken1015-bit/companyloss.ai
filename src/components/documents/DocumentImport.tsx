import { useMemo, useState } from "react";
import { merge } from "../../documents/reconcile";
import type { apply } from "../../documents/review";
import { Review } from "./Review";
import { UploadArea, type UploadedFile } from "./UploadArea";

export function DocumentImport({ onApply }: { onApply: (result: ReturnType<typeof apply>) => void }) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const done = files.filter((f) => f.status === "done");
  const key = done.map((f) => f.id).join("|");
  // Файл нэмэх, хасахад шалгалтыг шинээр эхлүүлнэ
  const extraction = useMemo(() => merge(done.map((f) => f.extraction!)), [key]);

  return (
    <section className="card">
      <h2 className="text-lg font-extrabold">Баримтаас унших (заавал биш)</h2>
      <p className="mb-4 mt-1 text-sm text-muted">Уншсан утгыг та баталсны дараа л тооцоололд ашиглана.</p>
      <UploadArea files={files} onChange={setFiles} />
      {done.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-3 font-extrabold">Уншсан мэдээллийг шалгах</h3>
          <Review key={key} extraction={extraction} onApply={onApply} />
        </div>
      )}
    </section>
  );
}
