/** Username accounts and investor messages: who gets in, and how often anyone may try. */
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

vi.mock("server-only", () => ({}));
const box = path.join(os.tmpdir(), `earnos-accounts-${crypto.randomUUID()}`);
process.env.BOX_DIR = box;
process.env.HUB_DB_PATH = path.join(os.tmpdir(), `earnos-accounts-${crypto.randomUUID()}.db`);

const { signUp, signIn, userAddress } = await import("@/lib/accounts");
const { enquire, enquiries } = await import("@/lib/invest");
const ip = () => crypto.randomUUID();

describe("username accounts", () => {
  it("signs in only with the right password, and never stores it", async () => {
    expect(await signUp("Sana_Shop", "a good long one", ip())).toBe(userAddress("sana_shop"));
    expect(await signIn("sana_shop", "a good long one", ip())).toBe(userAddress("sana_shop"));
    await expect(signIn("sana_shop", "wrong one here", ip())).rejects.toThrow("do not match");
    await expect(signIn("nobody_here", "a good long one", ip())).rejects.toThrow("do not match");
    expect(fs.readFileSync(path.join(box, "user", "sana_shop.json"), "utf8")).not.toContain("a good long one");
  }, 30_000);
  it("refuses taken, reserved and weak choices, and anything that could be a path", async () => {
    await signUp("bilal", "password-123", ip());
    await expect(signUp("BILAL", "password-456", ip())).rejects.toThrow("taken");
    for (const name of ["earnos", "the_admin", "a", "../owner", "x@y.com"]) await expect(signUp(name, "password-123", ip()), name).rejects.toThrow();
    await expect(signUp("shorty", "1234567", ip())).rejects.toThrow("8 characters");
  }, 30_000);
  it("stops repeated guessing, even all at once", async () => {
    await signUp("target", "password-123", ip());
    const tries = await Promise.allSettled(Array.from({ length: 30 }, () => signIn("target", "guess-guess", ip())));
    expect(tries.filter((r) => r.status === "rejected" && /do not match/.test(r.reason.message)).length).toBeLessThanOrEqual(10);
    await expect(signIn("target", "password-123", ip())).rejects.toThrow("Too many");
  }, 60_000);
});

describe("investor messages", () => {
  it("keeps a real enquiry and refuses empty or repeated ones", async () => {
    const who = ip();
    await expect(enquire({ name: "A Person", contact: "not-a-contact" }, who)).rejects.toThrow("email address or a phone");
    for (let i = 0; i < 3; i++) await enquire({ name: "A Person", contact: "a@example.com", message: `note ${i}` }, who);
    await expect(enquire({ name: "A Person", contact: "a@example.com" }, who)).rejects.toThrow("Too many");
    expect((await enquiries()).length).toBe(3);
  }, 30_000);
});

describe("a record that must not be replaced", () => {
  it("is refused by the storage itself when it already exists", async () => {
    const { create } = await import("@/lib/box");
    expect(await create("user/only-once.json", { n: 1 })).toBe(true);
    expect(await create("user/only-once.json", { n: 2 })).toBe(false);
    expect(fs.readFileSync(path.join(box, "user", "only-once.json"), "utf8")).toContain('"n":1');
  });
});
