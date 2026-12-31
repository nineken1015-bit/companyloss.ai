/** Зөвхөн UI-д юуг харуулахыг шийднэ. Бодит хориг нь supabase/migrations доторх RLS ба функцууд. */
export const ROLES = ["OWNER", "ADMIN", "ANALYST", "VIEWER"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_NAMES: Record<Role, string> = { OWNER: "Эзэмшигч", ADMIN: "Админ", ANALYST: "Шинжээч", VIEWER: "Үзэгч" };

const manages = (r: Role) => r === "OWNER" || r === "ADMIN";

export const can = {
  editOrg: manages,
  manageMembers: manages,
  deleteOrg: (r: Role) => r === "OWNER",
  createReport: (r: Role) => r !== "VIEWER",
  manageReport: (r: Role, own: boolean) => manages(r) || (r === "ANALYST" && own),
  /** target гишүүнийг өөрчлөх, хасах */
  manageMember: (actor: Role, target: Role) => actor === "OWNER" || (actor === "ADMIN" && target !== "OWNER"),
  assignableRoles: (actor: Role): Role[] => (actor === "OWNER" ? [...ROLES] : actor === "ADMIN" ? ["ADMIN", "ANALYST", "VIEWER"] : []),
  invitableRoles: (actor: Role): Role[] => (manages(actor) ? ["ADMIN", "ANALYST", "VIEWER"] : []),
};
