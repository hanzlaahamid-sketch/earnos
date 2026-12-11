import type { DatabaseSync } from "node:sqlite";
import { DEFAULT_PROFILE, type OwnerProfile } from "./pipeline/scoring.ts";

export interface Settings {
  autoRefresh: boolean; intervalHours: number; ppraPages: number;
  remotive: boolean; jobicy: boolean; keywords: string;
  country: string; detected: string; myName: string; offer: string;
  profile: OwnerProfile;
}
export const DEFAULT_SETTINGS: Settings = { autoRefresh: true, intervalHours: 6, ppraPages: 3, remotive: true, jobicy: true, keywords: "", country: "", detected: "", myName: "", offer: "", profile: DEFAULT_PROFILE };

export function getSettings(d: DatabaseSync): Settings {
  const row = d.prepare("SELECT value FROM app_settings WHERE key='settings'").get() as { value: string } | undefined;
  const s = row ? (JSON.parse(row.value) as Partial<Settings>) : {};
  return { ...DEFAULT_SETTINGS, ...s, profile: { ...DEFAULT_PROFILE, ...s.profile } };
}

const clamp = (v: unknown, lo: number, hi: number, fallback: number) => (Number.isFinite(Number(v)) && v !== "" ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : fallback);

/** Values are clamped, so no setting can make the app hit a source more often than its terms allow (6 h = 4 times a day). */
export function saveSettings(d: DatabaseSync, f: Record<string, string>) {
  const s: Settings = {
    autoRefresh: f.autoRefresh === "on", remotive: f.remotive === "on", jobicy: f.jobicy === "on",
    intervalHours: clamp(f.intervalHours, 6, 168, 6), ppraPages: clamp(f.ppraPages, 1, 10, 3),
    keywords: (f.keywords ?? "").slice(0, 500),
    country: /^[A-Za-z]{2}$/.test((f.country ?? "").trim()) ? f.country.trim().toUpperCase() : "",
    detected: getSettings(d).detected,
    myName: (f.myName ?? "").trim().slice(0, 80), offer: (f.offer ?? "").trim().slice(0, 200),
    profile: {
      preferredCategories: (f.categories ?? "").split(",").map((c) => c.trim()).filter(Boolean),
      minValuePkr: clamp(f.minValue, 0, 1e12, DEFAULT_PROFILE.minValuePkr),
      goodValuePkr: clamp(f.goodValue, 1, 1e12, DEFAULT_PROFILE.goodValuePkr),
      registeredWithPEC: f.pec === "yes" ? true : f.pec === "no" ? false : null,
    },
  };
  if (s.profile.goodValuePkr <= s.profile.minValuePkr) throw new Error("The target value must be larger than the minimum value");
  d.prepare("INSERT INTO app_settings(key,value) VALUES('settings',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify(s));
}

/** Remembers the owner's detected country so scheduled checks know which tenders to read. */
export function rememberCountry(d: DatabaseSync, cc: string) {
  const s = getSettings(d);
  if (!/^[A-Z]{2}$/.test(cc) || s.detected === cc) return;
  d.prepare("INSERT INTO app_settings(key,value) VALUES('settings',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify({ ...s, detected: cc }));
}

/** Words on the public website that the owner (or the brain, on their order) can change. */
export interface Site { title: string; subtitle: string; announcement: string; hidden: string; accent: string }
export const SECTIONS = ["ticker", "closing soon", "cities", "how it works", "photo", "doodle"] as const;
export const ACCENTS: Record<string, string> = { purple: "#5b2a86", green: "#1f7a4d", red: "#b3263e", blue: "#2447b3", orange: "#b4520a", pink: "#b0246b", teal: "#0b7285", default: "" };
export function getSite(d: DatabaseSync): Site {
  const row = d.prepare("SELECT value FROM app_settings WHERE key='site'").get() as { value: string } | undefined;
  return { title: "", subtitle: "", announcement: "", hidden: "", accent: "", ...(row ? (JSON.parse(row.value) as Partial<Site>) : {}) };
}
const put = (d: DatabaseSync, key: string, value: unknown) => d.prepare("INSERT INTO app_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(key, JSON.stringify(value));
const history = (d: DatabaseSync): Site[] => { const row = d.prepare("SELECT value FROM app_settings WHERE key='site_history'").get() as { value: string } | undefined; return row ? (JSON.parse(row.value) as Site[]) : []; };
export function setSite(d: DatabaseSync, key: keyof Site, value: string) {
  const now = getSite(d);
  put(d, "site_history", [now, ...history(d)].slice(0, 20));
  put(d, "site", { ...now, [key]: value.trim().slice(0, 200) });
}
export function showSection(d: DatabaseSync, section: string, show: boolean) {
  const rest = getSite(d).hidden.split(",").filter((x) => x && x !== section);
  setSite(d, "hidden", (show ? rest : [...rest, section]).join(","));
}
export function undoSite(d: DatabaseSync): boolean {
  const [last, ...older] = history(d);
  if (!last) return false;
  put(d, "site", last); put(d, "site_history", older);
  return true;
}
