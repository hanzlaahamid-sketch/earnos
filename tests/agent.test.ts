import { describe, it, expect } from "vitest";
import { parseAgent, one } from "@/lib/agent";

const now = new Date(2026, 11, 13, 14, 0, 0);

describe("Brain for everyone", () => {
  it.each([
    ["how much did i sell today?", "today"], ["who owes me", "owes"], ["what is running low", "low"], ["what can you do", "help"],
    ["remind Sana to pay", "nudge"], ["add 20 sugar at 100 sell 150", "stock"], ["call 0300 1234567", "call"], ["whatsapp +44 7700 900123 saying see you", "whatsapp"],
    ["email a@b.com hello", "email"], ["directions to the main market", "maps"], ["take a photo", "device"], ["where am i", "device"], ["keep the screen on", "device"], ["install the app", "device"],
    ["allow notifications", "allow"], ["turn off location", "allow"], ["make the text bigger", "textsize"], ["stop motion", "motion"], ["set my city to Leeds", "city"], ["i am a shopkeeper", "trade"],
    ["sold 500 to Ali", "sale"], ["road tenders", "search"], ["how do i price this?", "ask"],
  ])("%j is a %s", (text, kind) => { expect(one(text, now)?.kind).toBe(kind); });

  it("understands when a reminder is wanted", () => {
    expect(one("remind me to call the supplier in 10 minutes", now)).toEqual({ kind: "reminder", what: "call the supplier", at: now.getTime() + 600_000 });
    expect(one("remind me to open early tomorrow at 7am", now)).toEqual({ kind: "reminder", what: "open early", at: new Date(2026, 11, 14, 7, 0).getTime() });
    expect(one("remind me to lock up at 1pm", now)).toMatchObject({ at: new Date(2026, 11, 14, 13, 0).getTime() });
  });

  it("does several things from one sentence, but does not cut names in half", () => {
    expect(parseAgent("sold 500 to Ali, then spent 100 on tea and remind me to bank it in 1 hour", now).map((a) => a.kind)).toEqual(["sale", "expense", "reminder"]);
    expect(parseAgent("road and bridge tenders", now)).toEqual([{ kind: "search", q: "road and bridge" }]);
    expect(parseAgent("", now)).toEqual([]);
  });
});
