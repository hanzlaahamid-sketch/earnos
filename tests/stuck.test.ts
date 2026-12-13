import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scrub } from "@/lib/scrub";
import { report, reports } from "@/lib/stuck";
import { summary } from "@/lib/summary";
import { one } from "@/lib/agent";

beforeAll(() => { process.env.BOX_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "stuck-")); });

describe("that didn't work", () => {
  it("takes numbers and emails out", () => {
    expect(scrub("call 0300 123-4567 or mail a@b.com about 5000")).toBe("call [number] or mail [email] about [number]");
  });
  it("keeps the same sentence once, and stops at the day's limit", async () => {
    const now = new Date("2026-12-14T10:00:00Z");
    expect(await report("print my invoice", "Tenders", now)).toBe(true);
    await report("Print my invoice", "Tenders", now);
    expect(await reports()).toHaveLength(1);
    for (let i = 0; i < 99; i++) await report("thing " + "x".repeat(i + 1), "no", now);
    expect(await report("one too many", "no", now)).toBe(false);
    await expect(report(" ", "no", now)).rejects.toThrow();
  }, 30_000);
});

describe("the day's summary", () => {
  const entries = [{ id: 1, on: "2026-12-14", kind: "sale" as const, amount: 500, note: "" }];
  it("closes today in the evening and yesterday in the morning", () => {
    expect(summary(entries, [], [], new Date(2026, 11, 14, 19))?.title).toBe("Your day so far");
    expect(summary(entries, [], [], new Date(2026, 11, 15, 9))?.lines[0]).toContain("500");
  });
  it("says nothing when there is nothing", () => expect(summary([], [], [])).toBeNull());
  it("is asked for in plain words", () => expect(one("end of day summary")).toEqual({ kind: "summary" }));
});
