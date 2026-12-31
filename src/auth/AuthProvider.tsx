import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { navigate } from "../lib/router";
import { landing, supabase } from "../lib/supabase";
import { pendingInvite } from "./api";

interface Auth { user: User | null; loading: boolean; notice: string | null; }
const Context = createContext<Auth>({ user: null, loading: false, notice: null });
export const useAuth = () => useContext(Context);

let handled = false;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Auth>({ user: null, loading: !!supabase, notice: null });

  useEffect(() => {
    if (!supabase) return;
    // callback дотор supabase дуудахгүй (auth түгжээ)
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setState((s) => ({ ...s, user: session?.user ?? null }));
      if (event === "PASSWORD_RECOVERY") navigate("reset");
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      let notice: string | null = null;
      if (!handled) {
        handled = true;
        if (landing.invite) pendingInvite.set(landing.invite);
        if (landing.error) notice = "Имэйлийн холбоос хүчингүй эсвэл хугацаа нь дууссан байна.";
        else if (landing.code && !session) notice = "Энэ хөтөч дээр нэвтрүүлж чадсангүй. Имэйлээ баталгаажуулсан бол нэвтэрнэ үү. Нууц үг сэргээх холбоосыг хүсэлт гаргасан хөтөч дээрээ нээнэ.";
        if (window.location.search) history.replaceState(null, "", window.location.pathname + window.location.hash);
        const token = pendingInvite.get();
        if (notice) navigate("login");
        else if (landing.recovery && session) navigate("reset");
        else if (token && session) navigate(`invite-${token}`);
        else if (landing.invite) navigate(`invite-${landing.invite}`);
        else if (landing.code && session) navigate("account");
      }
      setState((s) => ({ user: session?.user ?? null, loading: false, notice: notice ?? s.notice }));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <Context.Provider value={state}>{children}</Context.Provider>;
}
