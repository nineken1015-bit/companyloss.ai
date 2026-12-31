import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL;
const key: string | undefined = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Нууц түлхүүр browser-т орохоос хамгаална: service_role / sb_secret_ түлхүүрээр client үүсгэхгүй. */
export function isSecretKey(k: string): boolean {
  if (k.startsWith("sb_secret_")) return true;
  try {
    return JSON.parse(atob(k.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role";
  } catch {
    return false;
  }
}

export const configError =
  !url || !key ? "Supabase тохируулаагүй байна. VITE_SUPABASE_URL ба VITE_SUPABASE_ANON_KEY утгыг оруулна уу."
  : isSecretKey(key) ? "VITE_SUPABASE_ANON_KEY-д нууц (service_role) түлхүүр оруулсан байна. Нэн даруй anon түлхүүрээр сольж, нууц түлхүүрээ шинэчилнэ үү."
  : null;

// Supabase холбогдох хаягийг уншихаас өмнө барьж авна (client үүсмэгц URL-ыг цэвэрлэдэг)
const query = new URLSearchParams(window.location.search);
const hashParams = new URLSearchParams(window.location.hash.slice(1));
export const landing = {
  code: query.has("code"),
  recovery: query.get("flow") === "recovery",
  invite: query.get("invite"),
  error: query.get("error_description") ?? hashParams.get("error_description"),
};

export const baseUrl = () => window.location.origin + window.location.pathname;

export const supabase: SupabaseClient | null = configError
  ? null
  : createClient(url!, key!, { auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

export function db(): SupabaseClient {
  if (!supabase) throw new Error("supabase_not_configured");
  return supabase;
}
