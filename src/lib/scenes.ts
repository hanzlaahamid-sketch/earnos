/** What stands behind each part of the site: things that belong to its subject, and a softened photograph. */
import { fieldOf } from "./fields";

export interface Scene { icons: string; picture?: string }

const FIELD_SCENES: Record<string, Scene> = {
  "shops-and-trade": { icons: "shops", picture: "warehouse" }, "construction-and-property": { icons: "build", picture: "transport" },
  "freelancing-and-entrepreneurship": { icons: "freelance" }, "clinics-and-education": { icons: "care", picture: "clinic" }, "food-and-farming": { icons: "food", picture: "kitchen" },
};
const PAGES: [RegExp, Scene][] = [
  [/^\/(opportunities|saved|alerts|digest|market|compare)\b/, { icons: "tenders", picture: "towers" }],
  [/^\/construction\b/, { icons: "build" }],
  [/^\/daybook\b/, { icons: "money", picture: "shop" }],
  [/^\/tools\b/, { icons: "tools", picture: "workshop" }],
  [/^\/(feed|library)\b/, { icons: "media" }],
  [/^\/(messages|profile|my)\b/, { icons: "talk", picture: "room" }],
  [/^\/(pricing|invest)\b/, { icons: "invest", picture: "house" }],
  [/^\/resources\b/, { icons: "free" }],
  [/^\/(guides|blog|about|privacy|terms|your-data)\b/, { icons: "learn" }],
  [/^\/business$/, { icons: "shops", picture: "fields" }],
];
/** These have a world of their own already, or need a clean desk. */
const BARE = /^\/$|^\/(news|real-estate|earnos\/login|earnos\/brain|brain)\b/;

export function sceneFor(path: string): Scene | null {
  if (BARE.test(path)) return null;
  const field = /^\/business\/field\/([a-z-]+)/.exec(path)?.[1];
  if (field) return FIELD_SCENES[field] ?? { icons: "shops" };
  const trade = /^\/business\/([a-z-]+)/.exec(path)?.[1];
  if (trade) return FIELD_SCENES[fieldOf(trade)?.slug ?? ""] ?? { icons: "shops" };
  return PAGES.find(([p]) => p.test(path))?.[1] ?? { icons: "work" };
}
