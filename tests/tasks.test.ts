import { describe, it, expect } from "vitest";
import { TASKS, tidy } from "@/components/BrainActions";
import { one, parseAgent } from "@/lib/agent";

const values = { amount: "500", name: "Ali Khan", on: "tea and sugar", item: "chairs", qty: "20", buy: "100", sell: "150", to: "0300 1234567", what: "call the supplier", mins: "10", price: "1500", q: "road", app: "excel" };
const expected: Record<string, string> = { sold: "sale", spent: "expense", credit: "gave", paid: "got", owes: "owes", nudge: "nudge", stock: "stock", call: "call", remind: "reminder", day: "summary", quote: "quote", work: "search" };

describe("the picture buttons", () => {
  it.each(TASKS.filter((t) => !t.computer))("$name writes a sentence Brain does correctly", (t) => {
    const sentence = t.say(values);
    expect(one(sentence)?.kind).toBe(expected[t.id]);
    expect(parseAgent(sentence)).toHaveLength(1);
  });
  it("keeps a comma from starting a second order", () => expect(tidy("tea, sugar; milk")).toBe("tea sugar milk"));
});
