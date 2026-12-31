/**
 * Migration-уудыг жинхэнэ Postgres (PGlite, WASM) дээр ажиллуулж RLS болон эрхийг шалгана.
 * Supabase-ийн auth/storage схемийг доор хялбарчилж дуурайсан: бодит Supabase төслийн туршилт биш.
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const STUB = `
create role anon; create role authenticated;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
create schema auth;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id serial primary key, bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to authenticated;
grant all on storage.objects to authenticated;
grant usage on sequence storage.objects_id_seq to authenticated;
`;

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const [owner, admin, analyst, viewer, outsider, unverified, invitee] = [1, 2, 3, 4, 5, 6, 7].map(id);
let db: PGlite;
let orgA = "";
let orgB = "";

async function as<T = Record<string, any>>(user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user ?? ""]);
  await db.exec(`set role ${user ? "authenticated" : "anon"}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}
const createOrg = async (user: string, name: string) =>
  (await as<{ v: string }>(user, "select create_organization($1,'','Монгол','Худалдаа','a@b.mn','1-10') v", [name]))[0].v;
const invite = async (user: string, org: string, email: string, role: string) =>
  (await as<{ invitation_id: string; token: string }>(user, "select * from create_invitation($1,$2,$3)", [org, email, role]))[0];
const memberId = async (user: string, org = orgA) =>
  (await db.query<{ id: string }>("select id from organization_members where user_id=$1 and organization_id=$2", [user, org])).rows[0]?.id;
const addReport = (user: string, org: string | null, title: string) =>
  as<{ id: string }>(user, "insert into organization_reports (organization_id,title,health_score,data) values ($1,$2,50,'{}') returning id", [org, title]);
const titles = async (user: string) => (await as<{ title: string }>(user, "select title from organization_reports order by title")).map((r) => r.title);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(STUB);
  const dir = new URL("../supabase/migrations/", import.meta.url);
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));
  const users: [string, string][] = [[owner, "owner"], [admin, "admin"], [analyst, "analyst"], [viewer, "viewer"], [outsider, "outsider"], [unverified, "unverified"], [invitee, "Invitee"]];
  for (const [uid, name] of users)
    await db.query("insert into auth.users values ($1,$2,$3,$4)", [uid, `${name}@test.mn`, uid === unverified ? null : new Date(), { full_name: name }]);
  orgA = await createOrg(owner, "Компани А");
  orgB = await createOrg(outsider, "Компани Б");
  for (const [uid, name, role] of [[admin, "admin", "ADMIN"], [analyst, "analyst", "ANALYST"], [viewer, "viewer", "VIEWER"]]) {
    const { token } = await invite(owner, orgA, `${name}@test.mn`, role);
    await as(uid, "select accept_invitation($1)", [token]);
  }
}, 60_000);

describe("бүртгэл ба байгууллага", () => {
  it("auth хэрэглэгч бүрт profile үүснэ", async () => {
    expect((await db.query("select * from profiles")).rows).toHaveLength(7);
  });
  it("үүсгэгч OWNER болно, олон байгууллагатай байж болно", async () => {
    const second = await createOrg(owner, "Хоёр дахь");
    const rows = await as(owner, "select role from organization_members where user_id=$1", [owner]);
    expect(rows.map((r) => r.role)).toEqual(["OWNER", "OWNER"]);
    await as(owner, "delete from organizations where id=$1", [second]);
  });
  it("имэйл баталгаажаагүй болон нэвтрээгүй хүн үүсгэж чадахгүй", async () => {
    await expect(createOrg(unverified, "X компани")).rejects.toThrow(/email_not_verified/);
    await expect(as(null, "select create_organization('a','','b','c','d@e.mn','1-10')")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from organizations")).rejects.toThrow(/permission denied/);
  });
  it("шууд insert хийх боломжгүй", async () => {
    await expect(as(outsider, "insert into organization_members (organization_id,user_id,role) values ($1,$2,'OWNER')", [orgA, outsider])).rejects.toThrow(/permission denied/);
    await expect(as(viewer, "update organization_members set role='OWNER' where user_id=$1", [viewer])).rejects.toThrow(/permission denied/);
    await expect(as(owner, "insert into organizations (name,country,industry,company_email,company_size) values ('zz','mn','aa','a@b.mn','1-10')")).rejects.toThrow(/permission denied/);
  });
});

describe("эрхийн түвшин", () => {
  it("байгууллагын мэдээллийг зөвхөн OWNER/ADMIN засна", async () => {
    const edit = (u: string) => as(u, "update organizations set industry='Үйлдвэр' where id=$1 returning id", [orgA]);
    expect(await edit(admin)).toHaveLength(1);
    expect(await edit(analyst)).toHaveLength(0);
    expect(await edit(viewer)).toHaveLength(0);
    expect(await edit(outsider)).toHaveLength(0);
  });
  it("лого зөвхөн өөрийн хавтас руу заана", async () => {
    await expect(as(owner, "update organizations set logo_path=$1 where id=$2", [`${orgB}/x.png`, orgA])).rejects.toThrow(/logo_in_own_folder/);
  });
  it("зөвхөн OWNER байгууллага устгана", async () => {
    expect(await as(admin, "delete from organizations where id=$1 returning id", [orgA])).toHaveLength(0);
  });
  it("эрх өөрөө өсгөх боломжгүй", async () => {
    await expect(as(viewer, "select set_member_role($1,'ADMIN')", [await memberId(viewer)])).rejects.toThrow(/not_allowed/);
    await expect(as(admin, "select set_member_role($1,'OWNER')", [await memberId(admin)])).rejects.toThrow(/not_allowed/);
    await expect(as(outsider, "select set_member_role($1,'OWNER')", [await memberId(viewer)])).rejects.toThrow(/not_allowed/);
  });
  it("ADMIN эзнийг өөрчлөх, хасах боломжгүй", async () => {
    await expect(as(admin, "select set_member_role($1,'VIEWER')", [await memberId(owner)])).rejects.toThrow(/not_allowed/);
    await expect(as(admin, "select remove_member($1)", [await memberId(owner)])).rejects.toThrow(/not_allowed/);
  });
  it("сүүлчийн эзэн гарах, эрхээ бууруулах боломжгүй", async () => {
    await expect(as(owner, "select remove_member($1)", [await memberId(owner)])).rejects.toThrow(/last_owner/);
    await expect(as(owner, "select set_member_role($1,'ADMIN')", [await memberId(owner)])).rejects.toThrow(/last_owner/);
  });
  it("ADMIN бусад гишүүний эрхийг өөрчилнө", async () => {
    const m = await memberId(viewer);
    await as(admin, "select set_member_role($1,'ANALYST')", [m]);
    await as(admin, "select set_member_role($1,'VIEWER')", [m]);
  });
});

describe("тайлан", () => {
  it("VIEWER уншина, бичихгүй; ANALYST өөрийнхөө, ADMIN бүгдийг удирдана", async () => {
    const [byOwner] = await addReport(owner, orgA, "A-owner");
    const [byAnalyst] = await addReport(analyst, orgA, "A-analyst");
    await expect(addReport(viewer, orgA, "x")).rejects.toThrow(/row-level security/);
    expect(await titles(viewer)).toEqual(["A-analyst", "A-owner"]);
    expect(await as(viewer, "delete from organization_reports where id=$1 returning id", [byAnalyst.id])).toHaveLength(0);
    expect(await as(analyst, "delete from organization_reports where id=$1 returning id", [byOwner.id])).toHaveLength(0);
    expect(await as(analyst, "update organization_reports set title='A-analyst' where id=$1 returning id", [byAnalyst.id])).toHaveLength(1);
    expect(await as(admin, "update organization_reports set title='A-owner' where id=$1 returning id", [byOwner.id])).toHaveLength(1);
  });
  it("created_by хуурамчаар өгөх, тайланг зөөх боломжгүй", async () => {
    await expect(as(analyst, "insert into organization_reports (organization_id,created_by,title,health_score,data) values ($1,$2,'x',1,'{}')", [orgA, owner])).rejects.toThrow(/permission denied/);
    await expect(as(analyst, "update organization_reports set organization_id=$1", [orgB])).rejects.toThrow(/permission denied/);
  });
});

describe("өгөгдлийн тусгаарлалт", () => {
  it("өөр байгууллагын юу ч харагдахгүй", async () => {
    await addReport(outsider, orgB, "B-secret");
    expect(await titles(outsider)).toEqual(["B-secret"]);
    expect(await titles(owner)).not.toContain("B-secret");
    expect(await as(owner, "select * from organizations where id=$1", [orgB])).toHaveLength(0);
    expect(await as(owner, "select * from organization_members where organization_id=$1", [orgB])).toHaveLength(0);
    expect(await as(owner, "select id from organization_invitations where organization_id=$1", [orgB])).toHaveLength(0);
    expect(await as(owner, "select * from profiles where id=$1", [outsider])).toHaveLength(0);
    await expect(addReport(owner, orgB, "intrude")).rejects.toThrow(/row-level security/);
    await expect(invite(owner, orgB, "me@test.mn", "ADMIN")).rejects.toThrow(/not_allowed/);
  });
  it("хувийн тайланг зөвхөн эзэн нь харна", async () => {
    await addReport(analyst, null, "personal");
    expect(await titles(analyst)).toContain("personal");
    expect(await titles(owner)).not.toContain("personal");
  });
  it("лого: гишүүн харна, OWNER/ADMIN бичнэ, гадны хүн харахгүй", async () => {
    const put = (u: string) => as(u, "insert into storage.objects (bucket_id,name) values ('org-logos',$1)", [`${orgA}/logo.png`]);
    await expect(put(analyst)).rejects.toThrow(/row-level security/);
    await expect(put(outsider)).rejects.toThrow(/row-level security/);
    await put(admin);
    expect(await as(viewer, "select * from storage.objects")).toHaveLength(1);
    expect(await as(outsider, "select * from storage.objects")).toHaveLength(0);
  });
});

describe("урилга", () => {
  it("token_hash уншигдахгүй, VIEWER урих боломжгүй, OWNER эрхээр урихгүй", async () => {
    await expect(as(owner, "select token_hash from organization_invitations")).rejects.toThrow(/permission denied/);
    await expect(invite(viewer, orgA, "x@test.mn", "VIEWER")).rejects.toThrow(/not_allowed/);
    await expect(invite(owner, orgA, "x@test.mn", "OWNER")).rejects.toThrow();
  });
  it("давхардал ба гишүүнийг дахин урихгүй", async () => {
    await invite(admin, orgA, "dup@test.mn", "VIEWER");
    await expect(invite(owner, orgA, "DUP@test.mn ", "VIEWER")).rejects.toThrow(/already_invited/);
    await expect(invite(owner, orgA, "viewer@test.mn", "VIEWER")).rejects.toThrow(/already_member/);
  });
  it("зөвхөн урьсан имэйлтэй, баталгаажсан хүн нэг удаа хүлээн авна", async () => {
    const { token } = await invite(owner, orgA, "invitee@test.mn", "ANALYST");
    await expect(as(outsider, "select accept_invitation($1)", [token])).rejects.toThrow(/invalid_invitation/);
    expect(await as(outsider, "select * from invitation_preview($1)", [token])).toHaveLength(0);
    expect(await as(invitee, "select * from invitation_preview($1)", [token])).toHaveLength(1);
    await as(invitee, "select accept_invitation($1)", [token]);
    await expect(as(invitee, "select accept_invitation($1)", [token])).rejects.toThrow(/invalid_invitation/);
    await as(invitee, "select remove_member($1)", [await memberId(invitee)]); // өөрөө гарах
  });
  it("хугацаа дууссан ба цуцалсан урилга хүчингүй", async () => {
    const a = await invite(owner, orgA, "invitee@test.mn", "VIEWER");
    await db.query("update organization_invitations set expires_at=now()-interval '1 minute' where id=$1", [a.invitation_id]);
    await expect(as(invitee, "select accept_invitation($1)", [a.token])).rejects.toThrow(/invalid_invitation/);
    const b = await invite(owner, orgA, "invitee@test.mn", "VIEWER"); // хугацаа дууссаныг орлоно
    await as(owner, "select cancel_invitation($1)", [b.invitation_id]);
    await expect(as(invitee, "select accept_invitation($1)", [b.token])).rejects.toThrow(/invalid_invitation/);
  });
  it("хасагдсан админы илгээсэн урилга цуцлагдана", async () => {
    const { token } = await invite(admin, orgA, "invitee@test.mn", "ADMIN");
    await as(owner, "select set_member_role($1,'VIEWER')", [await memberId(admin)]);
    await expect(as(invitee, "select accept_invitation($1)", [token])).rejects.toThrow(/invalid_invitation/);
    await as(owner, "select set_member_role($1,'ADMIN')", [await memberId(admin)]);
  });
  it("имэйл илгээх эрх: зөв token, админ, 60 секундэд нэг", async () => {
    const i = await invite(owner, orgA, "mail@test.mn", "VIEWER");
    const claim = (u: string, t: string) => as(u, "select * from claim_invitation_email($1,$2)", [i.invitation_id, t]);
    await expect(claim(outsider, i.token)).rejects.toThrow(/not_allowed/);
    await expect(claim(owner, "wrong")).rejects.toThrow(/not_allowed/);
    expect((await claim(owner, i.token))[0].email).toBe("mail@test.mn");
    await expect(claim(owner, i.token)).rejects.toThrow(/rate_limited/);
  });
});
