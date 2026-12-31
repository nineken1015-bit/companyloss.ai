import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
  signInWithPassword: vi.fn(async () => ({ error: null as unknown })),
  signOut: vi.fn(async () => ({ error: null })),
  resetPasswordForEmail: vi.fn(async () => ({ error: null })),
  updateUser: vi.fn(async () => ({ error: null })),
}));
const rpc = vi.hoisted(() => vi.fn());
const invoke = vi.hoisted(() => vi.fn());
vi.mock("../src/lib/supabase", () => ({ baseUrl: () => "https://app.test/", db: () => ({ auth, rpc, functions: { invoke } }) }));

import { authApi, pendingInvite } from "../src/auth/api";
import { errorText } from "../src/auth/errors";
import { canUseFeature, FREE_MODE, PLANS } from "../src/config/plans";
import { buildDemo } from "../src/data/demo";
import { orgApi } from "../src/org/api";
import { can, ROLES } from "../src/org/permissions";
import { fromReportData, toReportData } from "../src/org/reportData";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
beforeEach(() => { store.clear(); vi.clearAllMocks(); });

describe("нэвтрэлт", () => {
  it("урилгатай бүртгэл баталгаажуулах холбоосонд урилгаа хадгална", async () => {
    pendingInvite.set("abc");
    expect(await authApi.signUp("a@b.mn", "password1", "Бат")).toEqual({ verified: false });
    expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({ options: { data: { full_name: "Бат" }, emailRedirectTo: "https://app.test/?invite=abc" } }));
  });
  it("сэргээх холбоос recovery тэмдэгтэй", async () => {
    await authApi.requestReset("a@b.mn");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("a@b.mn", { redirectTo: "https://app.test/?flow=recovery" });
  });
  it("гарахад хүлээгдэж буй урилга цэвэрлэгдэнэ", async () => {
    pendingInvite.set("abc");
    await authApi.signOut();
    expect(pendingInvite.get()).toBeNull();
  });
  it("алдааг шиднэ, монголоор харуулна", async () => {
    auth.signInWithPassword.mockResolvedValueOnce({ error: { message: "Invalid login credentials" } });
    await expect(authApi.signIn("a@b.mn", "x")).rejects.toBeTruthy();
    expect(errorText({ message: "Invalid login credentials" })).toContain("буруу");
    expect(errorText({ message: "relation secret_table does not exist" })).not.toContain("secret_table");
  });
});

describe("урилга илгээх", () => {
  beforeEach(() => rpc.mockResolvedValue({ data: [{ invitation_id: "i1", token: "t1" }], error: null }));
  it("имэйл илгээгдээгүй бол илгээсэн гэж хэлэхгүй", async () => {
    invoke.mockResolvedValueOnce({ data: null, error: new Error("not deployed") });
    expect(await orgApi.invite("o", "a@b.mn", "VIEWER")).toEqual({ sent: false, link: "https://app.test/#invite-t1" });
  });
  it("функц баталсан үед л sent", async () => {
    invoke.mockResolvedValueOnce({ data: { sent: true }, error: null });
    expect((await orgApi.invite("o", "a@b.mn", "VIEWER")).sent).toBe(true);
  });
});

describe("үнэгүй горим", () => {
  it("бүх багцад бүх боломж нээлттэй", () => {
    expect(FREE_MODE).toBe(true);
    for (const p of PLANS) for (const f of PLANS[2].features) expect(canUseFeature(f, p.id)).toBe(true);
  });
  it("үнэ", () => expect(PLANS.map((p) => [p.code, p.priceMnt])).toEqual([["STARTER", 0], ["BUSINESS", 49000], ["ENTERPRISE", 149000]]));
  it("унтраавал багцаар шүүнэ", () => expect(canUseFeature("members", "starter", false)).toBe(false));
});

describe("UI эрх", () => {
  it("матриц", () => {
    expect(ROLES.filter(can.editOrg)).toEqual(["OWNER", "ADMIN"]);
    expect(ROLES.filter(can.createReport)).toEqual(["OWNER", "ADMIN", "ANALYST"]);
    expect(ROLES.filter(can.deleteOrg)).toEqual(["OWNER"]);
    expect(can.manageMember("ADMIN", "OWNER")).toBe(false);
    expect(can.assignableRoles("ADMIN")).not.toContain("OWNER");
    expect(can.invitableRoles("VIEWER")).toEqual([]);
  });
});

describe("үүлэн тайлангийн өгөгдөл", () => {
  const a = buildDemo().analyses[0];
  it("хадгалаад буцааж уншина", () => {
    const back = fromReportData("x", JSON.parse(JSON.stringify(toReportData(a))))!;
    expect(back.metrics).toEqual(a.metrics);
    expect(back.narrative).toEqual(a.narrative);
  });
  it("эвдэрсэн өгөгдлийг татгалзана", () => {
    for (const bad of [null, {}, { input: {} }, { ...toReportData(a), narrative: { source: "rules", riskAssessment: "", causes: [null] } }, { ...toReportData(a), input: { ...a.input, revenue: "1" } }])
      expect(fromReportData("x", bad)).toBeNull();
  });
});
