import { describe, it, expect } from "vitest";
import { parseCommand } from "@/lib/command";

describe("the homepage bar", () => {
  it.each([
    ["sold 500", { kind: "sale", amount: 500, note: "" }],
    ["sold 1,500 to Ali", { kind: "sale", amount: 1500, note: "Ali" }],
    ["sold sugar for 200", { kind: "sale", amount: 200, note: "sugar" }],
    ["spent 300 on tea", { kind: "expense", amount: 300, note: "tea" }],
    ["paid 40 for delivery", { kind: "expense", amount: 40, note: "delivery" }],
    ["Sana owes 900", { kind: "gave", amount: 900, name: "Sana" }],
    ["gave Bilal 250 credit", { kind: "gave", amount: 250, name: "Bilal" }],
    ["sold 700 to Bilal on credit", { kind: "gave", amount: 700, name: "Bilal" }],
    ["received 200 from Sana", { kind: "got", amount: 200, name: "Sana" }],
    ["Sana paid 200", { kind: "got", amount: 200, name: "Sana" }],
    ["quotation for 20 chairs at 1500", { kind: "quote", qty: 20, item: "chairs", price: 1500 }],
    ["make a quote for 5 tables", { kind: "quote", qty: 5, item: "tables", price: 0 }],
    ["margin if i buy at 80 and sell at 100", { kind: "margin", cost: 80, price: 100 }],
    ["alert me about school tenders", { kind: "alert", q: "school" }],
    ["day book", { kind: "go", href: "/daybook", label: "Open the day book" }],
    ["find road tenders", { kind: "search", q: "road" }],
    ["tenders in Lahore", { kind: "search", q: "Lahore" }],
  ])("understands %j", (text, plan) => { expect(parseCommand(text)).toEqual(plan); });

  it("answers questions for signed-in people instead of searching them", () => {
    expect(parseCommand("how do I get more customers?", true)).toMatchObject({ kind: "ask" });
    expect(parseCommand("how do I get more customers?")).toMatchObject({ kind: "search" });
  });

  it("does nothing with nothing, and keeps Brain for the owner", () => {
    expect(parseCommand("   ")).toBeNull();
    expect(parseCommand("remind me to call Sana tomorrow")).toMatchObject({ kind: "search" });
    expect(parseCommand("remind me to call Sana tomorrow", true)).toEqual({ kind: "ask", q: "remind me to call Sana tomorrow" });
  });
});
