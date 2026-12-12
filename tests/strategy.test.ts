import { describe, it, expect } from "vitest";
import { planGoal, readWhatIf, whatIf, priceJob } from "@/lib/strategy";
import { understand } from "@/lib/brain/understand";

describe("planning sums", () => {
  it("spreads what is left over the days left in the month", () => {
    expect(planGoal(50000, 14000, new Date("2026-12-13T00:00:00Z"), 2)).toMatchObject({ gap: 36000, daysLeft: 19, perDay: 1895, perHour: 948, done: 28 });
    expect(planGoal(1000, 5000, new Date("2026-12-31T00:00:00Z"))).toMatchObject({ gap: 0, daysLeft: 1, done: 100, perHour: null });
  });
  it("compares a price change", () => {
    const w = readWhatIf("what if i raise the price from 100 to 120, cost 80, sales 200, drop 10%")!;
    expect(w).toEqual({ price: 100, newPrice: 120, cost: 80, units: 200, change: -10 });
    expect(whatIf(w)).toMatchObject({ before: 4000, after: 7200, newUnits: 180, keepUnits: 100 });
    expect(readWhatIf("what if it rains")).toBeNull();
  });
  it("prices a job from its costs", () => {
    expect(priceJob("price a job: materials 5,000, labour 3000, transport 500, margin 20%")).toMatchObject({ cost: 8500, price: 10625 });
    expect(priceJob("price a job")).toBeNull();
  });
  it("reads the new orders without an AI", () => {
    expect(understand("my goal is 50,000 this month")).toMatchObject({ tool: "goal", amount: 50000 });
    expect(understand("i have 3 hours a day")).toMatchObject({ tool: "goal", query: "hours", amount: 3 });
    expect(understand("make me a plan").tool).toBe("plan");
    expect(understand("practise negotiation about website price")).toMatchObject({ tool: "coach", query: "website price" });
    expect(understand("stop practice").tool).toBe("coach_stop");
    expect(understand("good morning").tool).toBe("today");
    expect(understand("change memory 2 to I charge 8000")).toMatchObject({ tool: "fix_memory", id: 2, query: "I charge 8000" });
  });
});
