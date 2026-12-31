import { baseUrl, db } from "../lib/supabase";
import type { Analysis } from "../types";
import type { Role } from "./permissions";
import { toReportData } from "./reportData";

export interface OrgForm {
  name: string; registration_number: string; country: string; industry: string; company_email: string; company_size: string;
}
export interface Org extends Omit<OrgForm, "registration_number"> { id: string; registration_number: string | null; logo_path: string | null; }
export interface Member { id: string; user_id: string; role: Role; profile: { email: string; full_name: string } | null; }
export interface Invitation { id: string; email: string; role: Role; expires_at: string; }
export interface ReportRow { id: string; organization_id: string | null; created_by: string | null; title: string; health_score: number; created_at: string; }

export const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];
export const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

function unwrap<T>({ data, error }: { data: unknown; error: unknown }): T {
  if (error) throw error;
  return data as T;
}
/** RLS хориглосон update/delete алдаа өгөхгүй, 0 мөр буцаадаг */
function affected(rows: unknown[]) {
  if (!rows.length) throw new Error("not_allowed");
}

const REPORT_COLS = "id, organization_id, created_by, title, health_score, created_at";

export const orgApi = {
  async myOrgs(userId: string) {
    return unwrap<{ role: Role; organization: Org }[]>(
      await db().from("organization_members").select("role, organization:organizations(*)").eq("user_id", userId).order("created_at"));
  },
  async create(f: OrgForm) {
    return unwrap<string>(await db().rpc("create_organization", {
      p_name: f.name, p_registration_number: f.registration_number, p_country: f.country,
      p_industry: f.industry, p_company_email: f.company_email, p_company_size: f.company_size,
    }));
  },
  async update(id: string, patch: Partial<Org>) {
    affected(unwrap<unknown[]>(await db().from("organizations").update(patch).eq("id", id).select("id")));
  },
  async remove(org: Org) {
    if (org.logo_path) await db().storage.from("org-logos").remove([org.logo_path]);
    affected(unwrap<unknown[]>(await db().from("organizations").delete().eq("id", org.id).select("id")));
  },

  async uploadLogo(org: Org, file: File) {
    const ext = LOGO_TYPES[file.type];
    if (!ext || file.size > 1024 * 1024) throw new Error("bad_logo");
    const path = `${org.id}/${crypto.randomUUID()}.${ext}`;
    unwrap(await db().storage.from("org-logos").upload(path, file, { contentType: file.type }));
    await orgApi.update(org.id, { logo_path: path });
    if (org.logo_path) await db().storage.from("org-logos").remove([org.logo_path]);
  },
  async logoUrl(path: string) {
    return unwrap<{ signedUrl: string }>(await db().storage.from("org-logos").createSignedUrl(path, 3600)).signedUrl;
  },

  async members(orgId: string) {
    return unwrap<Member[]>(await db().from("organization_members")
      .select("id, user_id, role, profile:profiles(email, full_name)").eq("organization_id", orgId).order("created_at"));
  },
  async setRole(memberId: string, role: Role) { unwrap(await db().rpc("set_member_role", { p_member: memberId, p_role: role })); },
  async removeMember(memberId: string) { unwrap(await db().rpc("remove_member", { p_member: memberId })); },

  async invitations(orgId: string) {
    return unwrap<Invitation[]>(await db().from("organization_invitations").select("id, email, role, expires_at")
      .eq("organization_id", orgId).is("accepted_at", null).is("cancelled_at", null).order("created_at", { ascending: false }));
  },
  /** Урилгыг үүсгэж, имэйл илгээхийг оролдоно. Илгээгдээгүй бол sent=false ба холбоосыг гараар дамжуулна. */
  async invite(orgId: string, email: string, role: Role) {
    const [row] = unwrap<{ invitation_id: string; token: string }[]>(
      await db().rpc("create_invitation", { p_org: orgId, p_email: email, p_role: role }));
    const link = `${baseUrl()}#invite-${row.token}`;
    let sent = false;
    try {
      const res = await db().functions.invoke("send-invitation", { body: { invitationId: row.invitation_id, token: row.token } });
      sent = !res.error && res.data?.sent === true;
    } catch {
      sent = false;
    }
    return { sent, link };
  },
  async cancelInvitation(id: string) { unwrap(await db().rpc("cancel_invitation", { p_id: id })); },
  async previewInvitation(token: string) {
    return unwrap<{ organization_name: string; role: Role; expires_at: string }[]>(await db().rpc("invitation_preview", { p_token: token }))[0] ?? null;
  },
  async acceptInvitation(token: string) { return unwrap<string>(await db().rpc("accept_invitation", { p_token: token })); },

  /** orgId = null бол хувийн тайлан */
  async reports(orgId: string | null, limit = 50) {
    const q = db().from("organization_reports").select(REPORT_COLS, { count: "exact" }).order("created_at", { ascending: false }).limit(limit);
    const res = await (orgId ? q.eq("organization_id", orgId) : q.is("organization_id", null));
    return { rows: unwrap<ReportRow[]>(res), total: res.count ?? 0 };
  },
  async saveReport(orgId: string | null, a: Analysis) {
    unwrap(await db().from("organization_reports").insert({
      organization_id: orgId, title: a.input.name.slice(0, 200), health_score: a.metrics.healthScore, data: toReportData(a),
    }));
  },
  async report(id: string) {
    return unwrap<{ data: unknown } | null>(await db().from("organization_reports").select("data").eq("id", id).maybeSingle());
  },
  async deleteReport(id: string) {
    affected(unwrap<unknown[]>(await db().from("organization_reports").delete().eq("id", id).select("id")));
  },
};
