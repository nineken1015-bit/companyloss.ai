import { useState, type FormEvent } from "react";
import { authApi, pendingInvite } from "../../auth/api";
import { useAuth } from "../../auth/AuthProvider";
import { PageTitle } from "../../components/ui";
import { navigate } from "../../lib/router";
import { configError } from "../../lib/supabase";
import { ErrorText, Field, NotConfigured, useAction } from "./shared";

export type AuthMode = "login" | "signup" | "forgot" | "reset";
const TITLES: Record<AuthMode, [string, string]> = {
  login: ["Нэвтрэх", "Нэвтрэх"],
  signup: ["Бүртгүүлэх", "Бүртгэл үүсгэх"],
  forgot: ["Нууц үг сэргээх", "Холбоос илгээх"],
  reset: ["Шинэ нууц үг тохируулах", "Нууц үг хадгалах"],
};

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { user, loading, notice } = useAuth();
  const { busy, error, run } = useAction();
  const [form, setForm] = useState({ name: "", email: "", password: "", repeat: "" });
  const [done, setDone] = useState("");
  const [local, setLocal] = useState("");

  if (configError) return <NotConfigured />;
  const set = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }) });
  const after = () => { const t = pendingInvite.get(); navigate(t ? `invite-${t}` : "account"); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setLocal("");
    if ((mode === "signup" || mode === "reset") && form.password !== form.repeat) return setLocal("Нууц үг таарахгүй байна.");
    void run(async () => {
      if (mode === "login") { await authApi.signIn(form.email.trim(), form.password); after(); }
      if (mode === "signup") {
        const { verified } = await authApi.signUp(form.email.trim(), form.password, form.name.trim());
        if (verified) after();
        else setDone(`${form.email} хаяг руу илгээсэн холбоосоор имэйлээ баталгаажуулаад нэвтэрнэ үү.`);
      }
      if (mode === "forgot") { await authApi.requestReset(form.email.trim()); setDone("Энэ имэйлээр бүртгэл байгаа бол нууц үг сэргээх холбоос очно."); }
      if (mode === "reset") { await authApi.setPassword(form.password); setDone("Нууц үг шинэчлэгдлээ."); }
    });
  };

  const link = (to: string, text: string) => <button type="button" className="font-bold text-violet hover:underline" onClick={() => navigate(to)}>{text}</button>;

  return (
    <div className="mx-auto max-w-md">
      <PageTitle title={TITLES[mode][0]} />
      {notice && mode === "login" && <p className="mb-4 rounded-xl bg-warn-soft p-3 text-sm text-warn">{notice}</p>}
      {mode === "reset" && !loading && !user ? (
        <div className="card"><p className="text-muted">Сэргээх холбоосоор орж ирээгүй байна.</p><p className="mt-3">{link("forgot", "Шинэ холбоос авах")}</p></div>
      ) : done ? (
        <div className="card">
          <p role="status">{done}</p>
          {mode === "signup" && <button type="button" className="btn-secondary mt-4" disabled={busy} onClick={() => run(() => authApi.resend(form.email.trim()))}>Имэйл дахин илгээх</button>}
          <ErrorText>{error}</ErrorText>
          <p className="mt-4">{mode === "reset" ? link("account", "Миний самбар") : link("login", "Нэвтрэх")}</p>
        </div>
      ) : (
        <form className="card space-y-4" onSubmit={submit}>
          {mode === "signup" && <Field label="Нэр" required maxLength={120} autoComplete="name" {...set("name")} />}
          {mode !== "reset" && <Field label="Имэйл" type="email" required autoComplete="email" {...set("email")} />}
          {mode !== "forgot" && <Field label={mode === "reset" ? "Шинэ нууц үг" : "Нууц үг"} type="password" required minLength={mode === "login" ? undefined : 8}
            autoComplete={mode === "login" ? "current-password" : "new-password"} {...set("password")} />}
          {(mode === "signup" || mode === "reset") && <Field label="Нууц үг давтах" type="password" required autoComplete="new-password" {...set("repeat")} />}
          <ErrorText>{local || error}</ErrorText>
          <button type="submit" className="btn-primary w-full" disabled={busy}>{TITLES[mode][1]}</button>
          <p className="flex flex-wrap justify-between gap-2 text-sm">
            {mode === "login" ? <>{link("signup", "Бүртгэл үүсгэх")}{link("forgot", "Нууц үгээ мартсан")}</> : link("login", "Нэвтрэх хуудас")}
          </p>
        </form>
      )}
    </div>
  );
}
