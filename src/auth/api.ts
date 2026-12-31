import { baseUrl, db } from "../lib/supabase";

const check = ({ error }: { error: unknown }) => { if (error) throw error; };
const invite = "companyloss-ai:invite";

/** Бүртгэл, нэвтрэлтийн дундуур урилга алдагдахгүй байхаар түр хадгална */
export const pendingInvite = {
  get: () => { try { return localStorage.getItem(invite); } catch { return null; } },
  set: (t: string) => { try { localStorage.setItem(invite, t); } catch { /* хадгалалт хаалттай */ } },
  clear: () => { try { localStorage.removeItem(invite); } catch { /* хадгалалт хаалттай */ } },
};

export const authApi = {
  async signUp(email: string, password: string, fullName: string) {
    const token = pendingInvite.get();
    const res = await db().auth.signUp({
      email, password,
      options: { data: { full_name: fullName }, emailRedirectTo: token ? `${baseUrl()}?invite=${token}` : baseUrl() },
    });
    check(res);
    return { verified: !!res.data.session };
  },
  async resend(email: string) { check(await db().auth.resend({ type: "signup", email, options: { emailRedirectTo: baseUrl() } })); },
  async signIn(email: string, password: string) { check(await db().auth.signInWithPassword({ email, password })); },
  async signOut() { pendingInvite.clear(); check(await db().auth.signOut()); },
  async requestReset(email: string) { check(await db().auth.resetPasswordForEmail(email, { redirectTo: `${baseUrl()}?flow=recovery` })); },
  async setPassword(password: string) { check(await db().auth.updateUser({ password })); },
};
