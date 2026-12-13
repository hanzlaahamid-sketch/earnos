/**
 * Messages between signed-in people, notices for everyone, and each person's profile. Nobody's email address
 * is stored or shown: a person is known by a number made from it, and by the name they choose.
 */
import crypto from "node:crypto";
import { put, get, list } from "./box";
import { ownerEmail } from "./google";

export interface Message { at: number; from: string; text: string }
export interface Profile { id: string; name: string; colour: string; about: string; listed: boolean }
export interface Conversation { with: string; name: string; colour: string; at: number; last: string; mine: boolean; blocked: boolean }
export const COLOURS = ["#f4f4f5", "#e8c48a", "#9ab6d8", "#a4c4ac", "#d2a3aa", "#c4b5e0"];
export const PERSON = /^[a-f0-9]{32}$/;

export const personId = (email: string) => crypto.createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 32);
export const ownerId = () => personId(ownerEmail() || "owner@local");
export const cleanText = (v: unknown) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, 1000);
const stamp = (at: number) => `${String(at).padStart(13, "0")}-${crypto.randomBytes(4).toString("hex")}.json`;
const pair = (a: string, b: string) => [a, b].sort().join("-");
const known = (...ids: string[]) => { if (!ids.every((i) => PERSON.test(i))) throw new Error("Unknown person"); };

const unnamed = (id: string): Profile => ({ id, name: `Member ${id.slice(0, 4)}`, colour: COLOURS[0], about: "", listed: false });

export async function profileOf(id: string): Promise<Profile> {
  known(id);
  const p = await get<Profile>(`profile/${id}.json`);
  if (id === ownerId()) return { id, name: "EarnOS", colour: p?.colour ?? COLOURS[0], about: p?.about ?? "The people who run this site", listed: true };
  return p ?? unnamed(id);
}

/** What one person may be told about another. An id can be worked out from an email address, so an unlisted
 * person stays nameless to anyone they are not already talking with. */
export async function visibleTo(me: string, other: string): Promise<Profile> {
  known(me, other);
  const p = await profileOf(other);
  return p.listed || other === me || (await get(`mail/${me}/${other}.json`)) ? p : unnamed(other);
}

export async function saveProfile(id: string, wanted: { name?: unknown; colour?: unknown; about?: unknown; listed?: unknown }) {
  known(id);
  const line = (v: unknown, max: number) => cleanText(v).replace(/\s+/g, " ").slice(0, max);
  // invisible and direction-changing characters are dropped, and odd letter shapes become ordinary ones
  let name = line(String(wanted.name ?? "").normalize("NFKC").replace(/[\u200b\u2060-\u2064\u202a-\u202e\u2066-\u2069\ufeff\u00ad]/g, ""), 40);
  // nobody else may pass for the people who run the site, including with letters borrowed from another alphabet
  const lookalike = /\p{Script=Latin}/u.test(name) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(name);
  if (id !== ownerId() && (lookalike || /earn\s*os|admin|support|official/i.test(name.replace(/\p{Cf}/gu, "")))) throw new Error("Choose another name: that one is reserved.");
  name ||= `Member ${id.slice(0, 4)}`;
  const clean: Profile = { id, name, colour: COLOURS.includes(String(wanted.colour)) ? String(wanted.colour) : COLOURS[0], about: line(wanted.about, 120), listed: wanted.listed === true };
  await put(`profile/${id}.json`, clean);
  return clean;
}

/** People who chose to be found, and the site's owner. */
export async function people(me: string, q = ""): Promise<Profile[]> {
  const names = await list("profile/", 200);
  const found = (await Promise.all(names.map((n) => get<Profile>(`profile/${n}`)))).filter((p): p is Profile => !!p && p.listed && p.id !== ownerId());
  const all = [...(me === ownerId() ? [] : [await profileOf(ownerId())]), ...found.filter((p) => p.id !== me)];
  const want = q.trim().toLowerCase();
  return all.filter((p) => !want || `${p.name} ${p.about}`.toLowerCase().includes(want)).slice(0, 30);
}

export const hasBlocked = async (me: string, other: string) => !!(await get<{ on: boolean }>(`block/${me}/${other}.json`))?.on;
export async function setBlocked(me: string, other: string, on: boolean) {
  known(me, other);
  await put(`block/${me}/${other}.json`, { on });
}

// One sender's messages are taken one at a time, so the limits cannot be slipped past by sending them all at once.
// This holds within one server, which is where a burst lands.
const turns = new Map<string, Promise<unknown>>();
export function send(me: string, to: string, text: string, now = Date.now()) {
  const next = (turns.get(me) ?? Promise.resolve()).then(() => deliver(me, to, text, now));
  const settled = next.catch(() => {});
  turns.set(me, settled);
  void settled.then(() => { if (turns.get(me) === settled) turns.delete(me); });
  return next;
}

async function deliver(me: string, to: string, text: string, now: number) {
  known(me, to);
  if (me === to) throw new Error("That is you");
  if (!text) throw new Error("Type a message first");
  if (await hasBlocked(to, me)) throw new Error("This person is not receiving your messages.");
  const talking = !!(await get(`mail/${me}/${to}.json`));
  // a first message only reaches the owner or someone who chose to be found
  if (!talking && to !== ownerId() && !(await profileOf(to)).listed) throw new Error("This person cannot be messaged.");
  if (!talking) {
    const mine = await Promise.all((await list(`mail/${me}/`, 100)).map((n) => get<{ started: number }>(`mail/${me}/${n}`)));
    if (me !== ownerId() && mine.filter((m) => m && now - m.started < 3_600_000).length >= 10) throw new Error("You have started many conversations. Try again later.");
  }
  const folder = `dm/${pair(me, to)}/`;
  const recent = await Promise.all((await list(folder, 20)).filter((n) => now - Number(n.slice(0, 13)) < 60_000).map((n) => get<Message>(`${folder}${n}`)));
  if (recent.filter((m) => m?.from === me).length >= 8 && me !== ownerId()) throw new Error("Too many messages at once. Wait a minute.");
  await put(`${folder}${stamp(now)}`, { at: now, from: me, text });
  const note = async (who: string, other: string) => {
    const had = await get<{ started: number }>(`mail/${who}/${other}.json`);
    await put(`mail/${who}/${other}.json`, { with: other, at: now, last: text.slice(0, 120), mine: who === me, started: had?.started ?? now });
  };
  await note(me, to); await note(to, me);
}

export async function messages(me: string, other: string): Promise<Message[]> {
  known(me, other);
  const folder = `dm/${pair(me, other)}/`;
  const all = await Promise.all((await list(folder, 60)).map((n) => get<Message>(`${folder}${n}`)));
  return all.filter((m): m is Message => !!m).sort((a, b) => a.at - b.at);
}

export async function conversations(me: string): Promise<Conversation[]> {
  known(me);
  const rows = await Promise.all((await list(`mail/${me}/`, 100)).map((n) => get<{ with: string; at: number; last: string; mine: boolean }>(`mail/${me}/${n}`)));
  const full = await Promise.all(rows.filter((r) => !!r).map(async (r) => {
    const p = await profileOf(r!.with);
    return { with: r!.with, name: p.name, colour: p.colour, at: r!.at, last: r!.last, mine: r!.mine, blocked: await hasBlocked(me, r!.with) };
  }));
  return full.sort((a, b) => b.at - a.at);
}

export async function postNotice(text: string, now = Date.now()) {
  if (!text) throw new Error("Type the notice first");
  await put(`notice/${stamp(now)}`, { at: now, from: "owner", text });
}
export async function latestNotice(): Promise<Message | null> {
  const [name] = await list("notice/", 1);
  // a notice is news for a week, then it stops popping up
  const m = name ? await get<Message>(`notice/${name}`) : null;
  return m && Date.now() - m.at < 7 * 86_400_000 ? m : null;
}
