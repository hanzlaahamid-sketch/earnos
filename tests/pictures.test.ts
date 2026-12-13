import { test, expect } from "vitest";
import fs from "node:fs";
import { TRADE_SLIDES, FIELD_SLIDES, ROW_PICTURES, HOME_PICTURE, BACKDROP, TENDERS_PICTURE, TOOLS_PICTURE } from "@/lib/slides";
import { TRADES } from "@/lib/trades";
import { FIELDS } from "@/lib/fields";
import { DOORS } from "@/components/Hub";

const used = [HOME_PICTURE, BACKDROP, TENDERS_PICTURE, TOOLS_PICTURE, ...Object.values(ROW_PICTURES), ...Object.values(TRADE_SLIDES).flat(), ...Object.values(FIELD_SLIDES).flat()].map((s) => s.file).concat(DOORS.map((d) => `cards/${d[2]}.jpg`));

test("no picture is shown in two places, and every one exists", () => {
  expect(new Set(used).size).toBe(used.length);
  for (const file of used) expect(fs.existsSync(`public/images/${file}`), file).toBe(true);
});

test("every trade and field has its own pictures", () => {
  for (const t of TRADES) expect(TRADE_SLIDES[t.slug]?.length, t.slug).toBeGreaterThan(0);
  for (const f of FIELDS) { expect(FIELD_SLIDES[f.slug]?.length, f.slug).toBeGreaterThan(0); expect(ROW_PICTURES[f.slug], f.slug).toBeTruthy(); }
});

test("the entrance picture in the stylesheet is the home picture", () => {
  expect(fs.readFileSync("src/app/site.css", "utf8")).toContain(encodeURIComponent(`/images/${HOME_PICTURE.file}`));
});
