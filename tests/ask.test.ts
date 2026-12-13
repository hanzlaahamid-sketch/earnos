/** Questions from members: their own allowance, their own details, nothing of the owner's. */
import { describe, it, expect, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n)! } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string) => void jar.delete(n) }), headers: async () => new Headers() }));

process.env.BOX_DIR = path.join(os.tmpdir(), `earnos-ask-${crypto.randomUUID()}`);
process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-ask-${crypto.randomUUID()}.db`);
process.env.EARNOS_SESSION_SECRET = "a-test-secret-that-is-long-enough-123456";

const { answer, prompt, PER_PERSON } = await import("@/lib/ask");
const route = await import("@/app/api/ask/route");
const req = (origin: string) => new Request("https://site.test/api/ask", { method: "POST", headers: { host: "site.test", origin }, body: JSON.stringify({ question: "hi" }) });
const person = () => crypto.randomBytes(16).toString("hex");

describe("member questions", () => {
  it("refuses other websites and people who are not signed in", async () => {
    expect((await route.POST(req("https://evil.test"))).status).toBe(403);
    expect((await route.POST(req("https://site.test"))).status).toBe(401);
  }, 30_000);
  it("carries the person's own work and place, and nothing else about anyone", () => {
    const p = prompt("How do I price this?", { trade: "Small shopkeeper", city: "Leeds", country: "United Kingdom" });
    expect(p).toContain("Small shopkeeper");
    expect(p).toContain("Leeds");
    expect(p).not.toMatch(/owner|contact|lead/i);
  });
  it("gives each person a daily allowance that a burst cannot slip past", async () => {
    const id = person(), ask = vi.fn(async () => "Do this.");
    const results = await Promise.allSettled(Array.from({ length: PER_PERSON + 5 }, () => answer(id, "q", {}, ask, true)));
    expect(results.filter((r) => r.status === "fulfilled").length).toBe(PER_PERSON);
    expect(ask).toHaveBeenCalledTimes(PER_PERSON);
    await expect(answer(person(), "q", {}, ask, true)).resolves.toMatchObject({ text: "Do this." });
  }, 30_000);
  it("says plainly when the AI is off or fails", async () => {
    await expect(answer(person(), "q", {}, async () => "x", false)).rejects.toThrow("not switched on");
    await expect(answer(person(), "q", {}, async () => { throw new Error("secret detail"); }, true)).rejects.toThrow("did not answer");
  });
});
