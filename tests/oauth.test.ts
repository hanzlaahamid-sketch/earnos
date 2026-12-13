/** Other providers: the return is checked, and none of them can ever open the owner's workspace. */
import { describe, it, expect, vi, beforeEach } from "vitest";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n)! } : undefined), set: (n: string, v: string) => void jar.set(n, v), delete: (n: string | { name: string }) => void jar.delete(typeof n === "string" ? n : n.name) }), headers: async () => new Headers() }));

process.env.BOX_DIR = path.join(os.tmpdir(), `earnos-oauth-${crypto.randomUUID()}`);
process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-oauth-${crypto.randomUUID()}.db`);
process.env.EARNOS_SESSION_SECRET = "a-test-secret-that-is-long-enough-123456";
process.env.OWNER_EMAIL = "owner@example.test";
process.env.GOOGLE_CLIENT_ID = "test-client";
process.env.GITHUB_CLIENT_ID = "gh-id";
process.env.GITHUB_CLIENT_SECRET = "gh-secret";

const { authorizeUrl, identify, ready } = await import("@/lib/oauth");
const auth = await import("@/lib/auth");
const callback = await import("@/app/api/auth/[provider]/callback/route");
const back = (query: string) => callback.GET(new Request(`https://site.test/api/auth/github/callback?${query}`), { params: Promise.resolve({ provider: "github" }) });
const answers = (me: object) => vi.fn(async (url: string | URL | Request) => new Response(JSON.stringify(String(url).includes("access_token") ? { access_token: "t" } : me)));
beforeEach(() => { jar.clear(); vi.unstubAllGlobals(); });

describe("other sign-ins", () => {
  it("is offered only when its keys are set, and asks with a one-off proof", () => {
    expect(ready("github")).toBe(true);
    expect(ready("facebook")).toBe(false);
    const u = new URL(authorizeUrl("github", "https://site.test/api/auth/github/callback", "s1", "v1"));
    expect(u.searchParams.get("state")).toBe("s1");
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.toString()).not.toContain("gh-secret");
  });
  it("never takes a provider's word for an email address", async () => {
    const who = await identify("github", "c", "r", "v", answers({ id: 42, name: "Someone", email: "owner@example.test" }));
    expect(who.email).toMatch(/^[a-f0-9]{20}@github\.earnos$/);
  });
  it("refuses a return that does not match what was sent", async () => {
    jar.set("earnos_oauth", "github.right.verifier");
    vi.stubGlobal("fetch", answers({ id: 1 }));
    expect(await (await back("code=c&state=wrong")).text()).toContain("failed=1");
    expect(await auth.signedInEmail()).toBeNull();
  });
  it("signs a matching return in as a member, never the owner", async () => {
    jar.set("earnos_oauth", "github.right.verifier");
    vi.stubGlobal("fetch", answers({ id: 7, name: "Ayesha", email: "owner@example.test" }));
    expect(await (await back("code=c&state=right")).text()).toContain('url=/"');
    expect(await auth.signedInEmail()).toMatch(/@github\.earnos$/);
    expect(await auth.isOwner()).toBe(false);
  }, 30_000);
});
