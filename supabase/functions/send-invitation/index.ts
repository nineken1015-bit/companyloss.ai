// Supabase Edge Function (Deno). Урилгын имэйлийг Resend-ээр илгээнэ.
// Нууц утгууд: RESEND_API_KEY, INVITE_FROM, APP_URL  (supabase secrets set ...)
// Дуудагчийн JWT-ээр ажиллана: service_role түлхүүр хэрэглэхгүй, эрхийг өгөгдлийн сан шалгана.
import { createClient } from "npm:@supabase/supabase-js@2";

const appUrl = Deno.env.get("APP_URL") ?? "";
const cors = {
  "Access-Control-Allow-Origin": appUrl ? new URL(appUrl).origin : "null",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ sent: false }, 405);
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("INVITE_FROM");
  if (!resendKey || !from || !appUrl) return json({ sent: false, reason: "not_configured" }, 503);

  const { invitationId, token } = await req.json().catch(() => ({}));
  if (typeof invitationId !== "string" || typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return json({ sent: false }, 400);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.rpc("claim_invitation_email", { p_id: invitationId, p_token: token });
  if (error || !data?.[0]) return json({ sent: false }, 403);

  // холбоосыг зөвхөн APP_URL-аас бүтээнэ (хүсэлтээс ирсэн хаягийг хэрэглэхгүй)
  const link = `${appUrl.replace(/#.*$/, "")}#invite-${token}`;
  const org = data[0].organization_name.replace(/[\r\n]+/g, " ");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [data[0].email],
      subject: `${org}: CompanyLoss AI-д урьж байна`,
      html: `<p>Та <b>${escape(org)}</b> байгууллагад ${escape(data[0].role)} эрхээр уригдлаа.</p>
<p><a href="${escape(link)}">Урилгыг хүлээн авах</a></p>
<p>Холбоос 7 хоног хүчинтэй. Энэ имэйл хаягаараа бүртгүүлж нэвтэрнэ үү.</p>`,
    }),
  });
  return res.ok ? json({ sent: true }) : json({ sent: false, reason: "provider_error" }, 502);
});
