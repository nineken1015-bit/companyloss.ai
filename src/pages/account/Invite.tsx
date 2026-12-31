import { pendingInvite } from "../../auth/api";
import { useAuth } from "../../auth/AuthProvider";
import { authApi } from "../../auth/api";
import { Empty } from "../../components/ui";
import { navigate } from "../../lib/router";
import { configError } from "../../lib/supabase";
import { orgApi } from "../../org/api";
import { ROLE_NAMES } from "../../org/permissions";
import { ErrorText, NotConfigured, Spinner, useAction, useLoad } from "./shared";

export function Invite({ token }: { token: string }) {
  const { user, loading } = useAuth();
  const preview = useLoad(async () => (user ? { row: await orgApi.previewInvitation(token) } : null), [token, user?.id]);
  const { busy, error, run } = useAction();

  if (configError) return <NotConfigured />;
  if (loading) return <Spinner />;
  if (!user) {
    pendingInvite.set(token);
    return <Empty title="Танд урилга ирсэн" text="Уригдсан имэйл хаягаараа нэвтрэх эсвэл бүртгүүлнэ үү."
      action={<>
        <button type="button" className="btn-primary" onClick={() => navigate("signup")}>Бүртгүүлэх</button>
        <button type="button" className="btn-secondary" onClick={() => navigate("login")}>Нэвтрэх</button>
      </>} />;
  }
  if (preview.error) return <ErrorText>{preview.error}</ErrorText>;
  if (!preview.data) return <Spinner />;
  const row = preview.data.row;
  const leave = () => { pendingInvite.clear(); navigate("account"); };
  if (!row) return <Empty title="Урилга ашиглах боломжгүй" text={`Урилга хүчингүй, хугацаа дууссан эсвэл ${user.email} хаягт зориулагдаагүй байна.`}
    action={<>
      <button type="button" className="btn-primary" onClick={leave}>Миний самбар</button>
      <button type="button" className="btn-secondary" onClick={() => run(async () => { await authApi.signOut(); pendingInvite.set(token); navigate("login"); })}>Өөр хаягаар нэвтрэх</button>
    </>} />;

  return (
    <div className="card mx-auto max-w-lg text-center">
      <h1 className="text-xl font-extrabold">{row.organization_name}</h1>
      <p className="mt-2 text-muted">Таныг <b>{ROLE_NAMES[row.role]}</b> эрхээр урьсан байна.</p>
      <ErrorText>{error}</ErrorText>
      <div className="mt-5 flex justify-center gap-2">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => run(async () => { const org = await orgApi.acceptInvitation(token); pendingInvite.clear(); navigate(`org-${org}`); })}>Урилга хүлээн авах</button>
        <button type="button" className="btn-secondary" onClick={leave}>Дараа</button>
      </div>
    </div>
  );
}
