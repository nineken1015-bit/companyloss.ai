import { LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "../../auth/AuthProvider";
import { errorText } from "../../auth/errors";
import { Empty } from "../../components/ui";
import { navigate } from "../../lib/router";
import { configError } from "../../lib/supabase";

export const Spinner = () => <p className="flex justify-center py-12 text-muted" role="status"><LoaderCircle className="animate-spin" /><span className="sr-only">Ачаалж байна</span></p>;

/** Нэвтэрсэн хэрэглэгчид л харуулна. Өгөгдлийг RLS хамгаална, энэ нь зөвхөн чиглүүлэлт. */
export function Protected({ children }: { children: (userId: string) => ReactNode }) {
  const { user, loading } = useAuth();
  if (configError) return <NotConfigured />;
  if (loading) return <Spinner />;
  if (!user) return <Empty title="Нэвтрэх шаардлагатай" text="Энэ хэсгийг үзэхийн тулд бүртгэлээрээ нэвтэрнэ үү."
    action={<button type="button" className="btn-primary" onClick={() => navigate("login")}>Нэвтрэх</button>} />;
  return <>{children(user.id)}</>;
}

export const NotConfigured = () => (
  <Empty title="Бүртгэлийн систем холбогдоогүй" text={configError ?? ""}
    action={<button type="button" className="btn-primary" onClick={() => navigate("register")}>Бүртгэлгүйгээр шинжилгээ хийх</button>} />
);

export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    load().then((d) => live && setData(d), (e) => live && setError(errorText(e)));
    return () => { live = false; };
  }, [...deps, version]);
  return { data, error, reload: useCallback(() => setVersion((v) => v + 1), []) };
}

/** Үйлдэл гүйцэтгэх: давхар дарахаас сэргийлж, алдааг харуулна */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? <p role="alert" className="my-3 text-sm font-semibold text-loss">{children}</p> : null;

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block text-sm font-bold">{label}<input className="input mt-1.5 font-normal" {...props} /></label>;
}
