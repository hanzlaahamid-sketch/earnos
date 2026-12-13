/** Who may read and send messages. */
import { describe, it, expect, vi, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n)! } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string) => void jar.delete(n) }), headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));

process.env.BOX_DIR = path.join(os.tmpdir(), `earnos-box-${crypto.randomUUID()}`);
process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-inbox-${crypto.randomUUID()}.db`);
process.env.EARNOS_SESSION_SECRET = "a-test-secret-that-is-long-enough-123456";
process.env.OWNER_EMAIL = "owner@example.test";
process.env.GOOGLE_CLIENT_ID = "test-client";

const auth = await import("@/lib/auth");
const inbox = await import("../src/lib/inbox");
const route = await import("@/app/api/inbox/route");
const notice = await import("@/app/api/notice/route");
const post = (body: unknown, origin = "https://site.test") => new Request("https://site.test/api/inbox", { method: "POST", headers: { host: "site.test", origin, "content-type": "application/json" }, body: JSON.stringify(body) });
type Got = { messages?: { text: string; from: string }[]; conversations?: { with: string; name: string }[]; people?: { id: string; name: string }[]; notice?: { text: string } | null };
const get = async (q = "") => (await (await route.GET(new Request(`https://site.test/api/inbox${q}`))).json()) as Got;
const as = (email: string) => auth.createSession(email);
const id = (email: string) => inbox.personId(email);
const owner = () => inbox.personId("owner@example.test");
beforeEach(() => jar.clear());

describe("messages between people", () => {
  it("refuses strangers, other websites, and notices from anyone but the owner", async () => {
    expect((await route.POST(post({ to: owner(), text: "hi" }))).status).toBe(401);
    await as("a@example.test");
    expect((await route.POST(post({ to: owner(), text: "hi" }, "https://evil.test"))).status).toBe(403);
    expect((await notice.POST(post({ text: "hello all" }))).status).toBe(401);
  }, 30_000);
  it("reaches the owner and listed people only, and each sees only their own", async () => {
    await as("a@example.test");
    expect((await route.POST(post({ to: owner(), text: "A to owner" }))).status).toBe(200);
    expect((await route.POST(post({ to: id("b@example.test"), text: "uninvited" }))).status).toBe(400);
    await inbox.saveProfile(id("b@example.test"), { name: "Bilal Store", listed: true });
    expect((await get("?people=bilal")).people!.map((p) => p.name)).toEqual(["Bilal Store"]);
    expect((await route.POST(post({ to: id("b@example.test"), text: "A to B" }))).status).toBe(200);
    await as("c@example.test");
    expect((await get(`?with=${id("a@example.test")}`)).messages).toEqual([]);
    expect((await get()).conversations).toEqual([]);
    await as("b@example.test");
    // B was written to, so B can reply even though A is not listed
    expect((await route.POST(post({ to: id("a@example.test"), text: "B to A" }))).status).toBe(200);
    expect((await get(`?with=${id("a@example.test")}`)).messages!.map((m) => m.text)).toEqual(["A to B", "B to A"]);
    await as("owner@example.test");
    expect((await get()).conversations!.map((x) => x.with)).toEqual([id("a@example.test")]);
    expect((await get(`?with=${id("b@example.test")}`)).messages).toEqual([]);
  }, 30_000);
  it("lets someone block, stops floods, and keeps the site's name to the owner", async () => {
    await inbox.saveProfile(id("d@example.test"), { name: "Dawood", listed: true });
    await as("d@example.test");
    await route.POST(post({ to: id("e@example.test"), block: true }));
    await as("e@example.test");
    expect((await route.POST(post({ to: id("d@example.test"), text: "hello" }))).status).toBe(400);
    for (let i = 0; i < 8; i++) await inbox.send(id("f@example.test"), owner(), "x");
    await expect(inbox.send(id("f@example.test"), owner(), "x")).rejects.toThrow("Too many");
    await expect(inbox.saveProfile(id("g@example.test"), { name: "EarnOS Support" })).rejects.toThrow("reserved");
    await expect(inbox.send("../../hub", owner(), "x")).rejects.toThrow("Unknown");
  }, 30_000);
});
