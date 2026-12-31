import { expect, it, vi } from "vitest";
vi.stubGlobal("window", { location: { search: "", hash: "", origin: "", pathname: "/" } });

it("нууц түлхүүрийг таньж татгалзана", async () => {
  const { isSecretKey } = await import("../src/lib/supabase");
  const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;
  expect(isSecretKey(jwt("service_role"))).toBe(true);
  expect(isSecretKey("sb_secret_abc")).toBe(true);
  expect(isSecretKey(jwt("anon"))).toBe(false);
  expect(isSecretKey("sb_publishable_abc")).toBe(false);
});
