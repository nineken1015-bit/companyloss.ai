import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge, Confirm } from "../../components/ui";
import { date, healthLabel } from "../../lib/format";
import { navigate } from "../../lib/router";
import { orgApi, type ReportRow } from "../../org/api";
import { ErrorText, useAction } from "./shared";

export function ReportList({ rows, canDelete, onChange }: { rows: ReportRow[]; canDelete: (r: ReportRow) => boolean; onChange: () => void }) {
  const [removing, setRemoving] = useState<string | null>(null);
  const { error, run } = useAction();
  if (!rows.length) return <p className="text-muted">Хадгалсан тайлан алга. Шинжилгээний тайлангаас “Бүртгэлд хадгалах” товчийг дарна.</p>;
  return (
    <>
      <ErrorText>{error}</ErrorText>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-bold">{r.title} <Badge tone={healthLabel(r.health_score).tone}>{r.health_score}/100</Badge></p>
              <p className="text-sm text-muted">{date(r.created_at)}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary" onClick={() => navigate(`cloud-${r.id}`)}>Нээх</button>
              {canDelete(r) && <button type="button" className="btn-danger !px-3" aria-label={`${r.title} устгах`} onClick={() => setRemoving(r.id)}><Trash2 size={17} /></button>}
            </div>
          </li>
        ))}
      </ul>
      {removing && <Confirm title="Тайлан устгах" message="Устгасан тайланг сэргээхгүй." confirmLabel="Устгах" onClose={() => setRemoving(null)}
        onConfirm={() => void run(async () => { await orgApi.deleteReport(removing); onChange(); })} />}
    </>
  );
}
