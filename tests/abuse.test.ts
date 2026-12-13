/** Ways a signed-in stranger might misuse messaging, and the size of what the server keeps fetching. */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";

const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n)! } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string) => void jar.delete(n) }), headers: async () => new Headers() }));

process.env.BOX_DIR = path.join(os.tmpdir(), `earnos-abuse-${crypto.randomUUID()}`);
process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-abuse-${crypto.randomUUID()}.db`);
process.env.EARNOS_SESSION_SECRET = "a-test-secret-that-is-long-enough-123456";
process.env.OWNER_EMAIL = "owner@example.test";
process.env.GOOGLE_CLIENT_ID = "test-client";

const auth = await import("@/lib/auth");
const inbox = await import("../src/lib/inbox");
const route = await import("@/app/api/inbox/route");
const lookup = async (id: string) => (await (await route.GET(new Request(`https://site.test/api/inbox?with=${id}`))).json()) as { person?: { name: string; about: string } };
beforeEach(() => jar.clear());

describe("misuse of messaging", () => {
  it("does not tell a stranger whether an email address belongs to a member", async () => {
    const hidden = inbox.personId("quiet@example.test");
    await inbox.saveProfile(hidden, { name: "Quiet Person", about: "private words", listed: false });
    await auth.createSession("nosy@example.test");
    const seen = await lookup(hidden), never = await lookup(inbox.personId("nobody@example.test"));
    expect(seen.person?.name).not.toBe("Quiet Person");
    expect(seen.person?.about).toBe(never.person?.about);
  }, 30_000);

  it("still shows the name of someone you are already talking with", async () => {
    const hidden = inbox.personId("writer@example.test");
    await inbox.saveProfile(hidden, { name: "Writer", listed: false });
    await inbox.send(hidden, inbox.ownerId(), "hello");
    await auth.createSession("owner@example.test");
    expect((await lookup(hidden)).person?.name).toBe("Writer");
  }, 30_000);

  it.each(["Earn​OS", "Earn⁠ OS", "ＥａｒｎＯＳ", "EarnОS", "Admіn"])("refuses the look-alike name %j", async (name) => {
    await expect(inbox.saveProfile(inbox.personId("fake@example.test"), { name })).rejects.toThrow();
  });

  it("keeps ordinary names in any language", async () => {
    for (const name of ["Ayesha Khan", "عائشہ", "Алексей"]) expect((await inbox.saveProfile(inbox.personId(`${name}@x.test`), { name })).name).toBe(name);
  });

  it("holds the per-minute limit even when many messages arrive at once", async () => {
    const me = inbox.personId("flood@example.test");
    const results = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => inbox.send(me, inbox.ownerId(), `m${i}`)));
    expect(results.filter((r) => r.status === "fulfilled").length).toBeLessThanOrEqual(8);
  }, 30_000);
});

describe("the stored database", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  const online = () => { vi.stubEnv("VERCEL", "1"); vi.stubEnv("SUPABASE_URL", "https://x.test"); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test"); vi.resetModules(); return import("@/lib/cloud"); };
  const data = Buffer.from("SQLite format 3\0" + "row ".repeat(5000));

  it("is sent compressed, so each fetch costs far less of the monthly allowance", async () => {
    const cloud = await online();
    let sent: Buffer | null = null;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "POST") { if (url.endsWith("/hub.db")) sent = Buffer.from(init.body as Uint8Array); return new Response("{}"); }
      return new Response('{"error":"not_found"}', { status: 400 });
    }));
    await cloud.pull(() => {}, 0);
    await cloud.push((to) => fs.writeFileSync(to, data), path.join(os.tmpdir(), "earnos-no-uploads"));
    expect(sent!.length).toBeLessThan(data.length / 4);
    expect(zlib.gunzipSync(sent!)).toEqual(data);
  });

  it.each([["compressed", zlib.gzipSync(data)], ["saved before compression", data]])("reads a copy that is %s", async (_, stored) => {
    const cloud = await online();
    vi.stubGlobal("fetch", vi.fn(async (url: string) => url.includes("/object/info/") ? new Response('{"version":"v1"}') : new Response(new Uint8Array(stored))));
    fs.rmSync(cloud.onlineFile(), { force: true });
    await cloud.pull(() => {}, 0);
    expect(fs.readFileSync(cloud.onlineFile())).toEqual(data);
    fs.rmSync(cloud.onlineFile(), { force: true });
  });
});
