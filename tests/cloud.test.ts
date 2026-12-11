import { describe, it, expect, vi, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const online = () => { vi.stubEnv("VERCEL", "1"); vi.stubEnv("SUPABASE_URL", "https://x.test"); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test"); vi.resetModules(); return import("@/lib/cloud"); };
const answer = (status: number, body: string) => vi.fn(async () => new Response(body, { status }));
const uploads = path.join(os.tmpdir(), "earnos-no-uploads");
const snapshot = (to: string) => fs.writeFileSync(to, "db");
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("online storage", () => {
  it("never overwrites stored data it could not read", async () => {
    const cloud = await online();
    const fetch = answer(500, "down"); vi.stubGlobal("fetch", fetch);
    await cloud.pull(() => {}, 0);
    await expect(cloud.push(snapshot, uploads)).rejects.toThrow("Not saved online");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("saves the first copy when nothing is stored yet", async () => {
    const cloud = await online();
    const fetch = vi.fn(async (url: string, init?: RequestInit) => init?.method === "POST" ? new Response("{}") : new Response('{"error":"not_found"}', { status: 400 }));
    vi.stubGlobal("fetch", fetch);
    await cloud.pull(() => {}, 0);
    await cloud.push(snapshot, uploads);
    expect(fetch.mock.calls.some(([url, init]) => url.endsWith("/object/earnos/hub.db") && init?.method === "POST")).toBe(true);
  });
});
