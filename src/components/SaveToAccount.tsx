import { CloudUpload } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { navigate } from "../lib/router";
import { configError } from "../lib/supabase";
import { orgApi } from "../org/api";
import { can } from "../org/permissions";
import { ErrorText, Spinner, useAction, useLoad } from "../pages/account/shared";
import type { Analysis } from "../types";
import { Modal } from "./ui";

export function SaveToAccount({ analysis }: { analysis: Analysis }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (configError) return null;
  return (
    <>
      <button type="button" className="btn-secondary" onClick={() => (user ? setOpen(true) : navigate("login"))}><CloudUpload size={17} />Бүртгэлд хадгалах</button>
      {open && user && <Dialog userId={user.id} analysis={analysis} onClose={() => setOpen(false)} />}
    </>
  );
}

function Dialog({ userId, analysis, onClose }: { userId: string; analysis: Analysis; onClose: () => void }) {
  const orgs = useLoad(() => orgApi.myOrgs(userId), [userId]);
  const [target, setTarget] = useState("");
  const [done, setDone] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <Modal title="Тайлан хадгалах" onClose={onClose}>
      {done ? (
        <>
          <p role="status">Тайлан хадгалагдлаа.</p>
          <button type="button" className="btn-primary mt-4" onClick={() => navigate(target ? `org-${target}` : "account")}>Нээж үзэх</button>
        </>
      ) : !orgs.data && !orgs.error ? <Spinner /> : (
        <>
          <label className="block text-sm font-bold">Хаана
            <select className="input mt-1.5 font-normal" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Хувийн тайлан (зөвхөн би)</option>
              {orgs.data?.filter((m) => can.createReport(m.role)).map((m) => <option key={m.organization.id} value={m.organization.id}>{m.organization.name}</option>)}
            </select>
          </label>
          <p className="mt-3 text-sm text-muted">Оруулсан тоо, тайлангийн текст, баримтаас баталгаажуулсан утга ба файлын нэр серверт хадгалагдана. Файл өөрөө илгээгдэхгүй.{target && " Байгууллагын бүх гишүүн харна."}</p>
          <ErrorText>{error || orgs.error}</ErrorText>
          <button type="button" className="btn-primary mt-4" disabled={busy} onClick={() => run(async () => { await orgApi.saveReport(target || null, analysis); setDone(true); })}>Хадгалах</button>
        </>
      )}
    </Modal>
  );
}
