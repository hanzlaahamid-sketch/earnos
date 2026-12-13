/** Hostile input against the doors that matter: the sign-in cookie, the private routes and outside addresses. */
import { describe, it, expect, vi, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n)! } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string) => void jar.delete(n) }), headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));

process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-security-${crypto.randomUUID()}.db`);
process.env.EARNOS_SESSION_SECRET = "a-test-secret-that-is-long-enough-123456";
process.env.OWNER_EMAIL = "owner@example.test";
process.env.GOOGLE_CLIENT_ID = "test-client";

const auth = await import("@/lib/auth");
const b64 = (s: string) => Buffer.from(s).toString("base64url");
beforeEach(() => jar.clear());

describe("sign-in cookie", () => {
  it("makes the owner's address the owner and anyone else only a visitor", async () => {
    await auth.createSession("owner@example.test");
    expect(await auth.isOwner()).toBe(true);
    await auth.createSession("friend@example.test");
    expect(await auth.isOwner()).toBe(false);
    expect(await auth.signedInEmail()).toBe("friend@example.test");
  });
  it("refuses a forged, edited or expired cookie", async () => {
    await auth.createSession("friend@example.test");
    const [, mail, exp, sig] = jar.get("earnos_session")!.split(".");
    for (const forged of [
      `owner.${mail}.${exp}.${sig}`,
      `owner.${b64("owner@example.test")}.${exp}.${sig}`,
      `owner.${b64("owner@example.test")}.${Date.now() + 1e7}.AAAA`,
      `owner..${Date.now() + 1e7}.`,
      "garbage", "a.b.c.d.e",
    ]) { jar.set("earnos_session", forged); expect(await auth.isOwner(), forged).toBe(false); }
    const past = `owner.${b64("owner@example.test")}.${Date.now() - 1000}`;
    jar.set("earnos_session", `${past}.${crypto.createHmac("sha256", process.env.EARNOS_SESSION_SECRET!).update(past).digest("base64url")}`);
    expect(await auth.isOwner()).toBe(false);
  });
  it("is nobody when no cookie is there", async () => {
    expect(await auth.isOwner()).toBe(false);
    await expect(auth.requireOwner()).rejects.toThrow("redirect /earnos/login");
  });
});

describe("private routes", () => {
  const post = (url: string, headers: Record<string, string>) => new Request(url, { method: "POST", headers, body: new FormData() });
  it("refuse other websites and strangers", async () => {
    for (const route of ["@/app/api/brain/route", "@/app/api/post/route"]) {
      const { POST } = (await import(route)) as { POST: (r: Request) => Promise<Response> };
      expect((await POST(post("https://site.test/api", { host: "site.test" }))).status).toBe(403);
      expect((await POST(post("https://site.test/api", { host: "site.test", origin: "https://evil.test" }))).status).toBe(403);
      expect((await POST(post("https://site.test/api", { host: "site.test", origin: "https://site.test" }))).status).toBe(401);
    }
    const backup = await import("@/app/earnos/backup/route");
    expect((await backup.GET()).status).toBe(401);
  }, 30_000); // loads the largest routes, which is slow while every other test file runs beside it
  it("give the owner a backup that opens and holds the tables", async () => {
    await auth.createSession("owner@example.test");
    const res = await (await import("@/app/earnos/backup/route")).GET();
    expect(res.status).toBe(200);
    const fs = await import("node:fs"), { DatabaseSync } = await import("node:sqlite");
    const file = path.join(os.tmpdir(), `earnos-restore-${crypto.randomUUID()}.db`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    const restored = new DatabaseSync(file);
    const tables = (restored.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((t) => t.name);
    expect(tables).toEqual(expect.arrayContaining(["opportunities", "contacts", "money_entries", "brain_log", "app_settings"]));
    restored.close(); fs.rmSync(file);
  });
});

describe("hostile text", () => {
  it("stays data in searches", async () => {
    const { recentTenders, listOpportunities } = await import("@/lib/queries");
    for (const q of ["'; DROP TABLE opportunities;--", "%' OR '1'='1", "\\", "_".repeat(500)]) {
      expect(() => recentTenders({ q, category: q, since: q })).not.toThrow();
      expect(() => listOpportunities({ q, category: q })).not.toThrow();
    }
    const { getDb } = await import("@/lib/db");
    expect(getDb().prepare("SELECT COUNT(*) c FROM opportunities").get()).toBeTruthy();
  });
});

describe("overdue round", () => {
  it("is started at most once in ten minutes, and only when the last one is old", async () => {
    const { overdue, wake } = await import("@/lib/wake");
    const { DatabaseSync } = await import("node:sqlite"), { migrate } = await import("@/lib/schema");
    const d = new DatabaseSync(":memory:"); migrate(d);
    const now = Date.parse("2026-12-13T10:00:00Z");
    expect(overdue(d, now)).toBe(true);
    const called: string[] = [];
    await wake("https://site.test", now, (async (u: string) => { called.push(u); return new Response("{}"); }) as unknown as typeof fetch);
    expect(called).toEqual(["https://site.test/api/cron"]);
    expect(overdue(d, now + 60_000)).toBe(false);
    d.prepare("INSERT INTO app_settings(key,value) VALUES('cron',?)").run(String(now + 3600_000));
    expect(overdue(d, now + 3700_000)).toBe(false);
  });
});
