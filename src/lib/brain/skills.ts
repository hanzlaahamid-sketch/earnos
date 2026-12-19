import type { DatabaseSync } from "node:sqlite";
import { saveContact, createMessage, editMessage, listMessages, callList, followUpsDue, type Contact } from "../contacts.ts";
import { addMoney, listMoney, moneyTotals } from "../money.ts";
import { workQueue, todayPKT } from "../today.ts";
import type { Business } from "../sources/osm.ts";

/** Things the brain does to your own records. Pure database work, so it can be tested without a network. */

export function saveLeads(d: DatabaseSync, found: Business[], field: string, city: string, dial: string, max = 10) {
  let added = 0, skipped = 0;
  for (const b of found) {
    if (added >= max) break;
    try {
      saveContact(d, { name: b.name, kind: "client", phone: b.phone, dial, email: b.email ?? "", location: b.address ?? city, source: "OpenStreetMap", source_url: b.url, status: "new", permission: "permitted", permission_note: "Business phone listed publicly on OpenStreetMap", field, notes: b.website ? `Website: ${b.website}` : "No website listed on the map (check before saying so)" });
      added++;
    } catch { skipped++; }
  }
  return { added, skipped };
}

/** Drafts first messages for new contacts that have none. Nothing is sent; unfilled [brackets] still block sending. */
export function draftForNew(d: DatabaseSync, myName: string, offer: string, max = 5, pitch = "") {
  const people = d.prepare("SELECT * FROM contacts WHERE status='new' AND permission<>'do_not_contact' AND id NOT IN (SELECT contact_id FROM messages) ORDER BY id DESC LIMIT ?").all(max) as unknown as Contact[];
  for (const c of people) {
    createMessage(d, c.id, "introduction", c.phone ? "whatsapp" : "email");
    const [m] = listMessages(d, c.id);
    editMessage(d, m.id, "Introduction", `Hello ${c.name},\n\nI'm ${myName || "[your name]"}. ${pitch || `I help businesses like yours with ${offer || "[what you offer]"}.\n\nWould it be useful if I sent you a short example?`}\n\nIf you'd rather not hear from me, just say so and I won't message again.`);
  }
  return people.map((c) => ({ id: c.id, name: c.name }));
}

export function setReminder(d: DatabaseSync, name: string, date: string) {
  const q = name.trim();
  if (q.length < 2) return { ok: false as const, reason: "Who should I remind you about? For example: remind me to call Ali tomorrow." };
  const matches = d.prepare("SELECT id, name FROM contacts WHERE lower(name) LIKE ? ORDER BY id DESC LIMIT 4").all(`%${q.toLowerCase()}%`) as { id: number; name: string }[];
  if (matches.length !== 1) return { ok: false as const, reason: matches.length ? `More than one contact matches “${q}”: ${matches.map((m) => m.name).join(", ")}. Use the full name.` : `No contact called “${q}”. Add them in Contacts first.` };
  d.prepare("UPDATE contacts SET follow_up_on=? WHERE id=?").run(date, matches[0].id);
  return { ok: true as const, ...matches[0], date };
}

export function recordMoney(d: DatabaseSync, kind: string, amount: number, currency: string, note: string, today = todayPKT()) {
  addMoney(d, { opportunityId: null, kind, amount: String(amount), currency, onDate: today, note });
}

/** The morning briefing: only real counts from your records. */
export function briefing(d: DatabaseSync, now = new Date()) {
  const today = todayPKT(now), q = workQueue(d, now), people = followUpsDue(d, today), calls = callList(d, today);
  const lines: { text: string; href: string }[] = [];
  if (people.length) lines.push({ text: `Follow up with ${people.slice(0, 3).map((p) => p.name).join(", ")}${people.length > 3 ? ` and ${people.length - 3} more` : ""}.`, href: "/earnos/contacts" });
  for (const x of q.followUps.slice(0, 3)) lines.push({ text: `Follow up on “${x.title}”.`, href: `/earnos/opportunities/${x.id}` });
  for (const x of q.deadlines.slice(0, 3)) lines.push({ text: `“${x.title}” closes within 7 days.`, href: `/earnos/opportunities/${x.id}` });
  if (q.drafts.length) lines.push({ text: `${q.drafts.length} ${q.drafts.length === 1 ? "draft is" : "drafts are"} waiting for your review.`, href: "/earnos" });
  const unsent = (d.prepare("SELECT COUNT(*) c FROM messages WHERE status='draft'").get() as { c: number }).c;
  if (unsent) lines.push({ text: `${unsent} ${unsent === 1 ? "message is" : "messages are"} written but not sent.`, href: "/earnos/contacts" });
  if (calls.length) lines.push({ text: `${calls.length} ${calls.length === 1 ? "person" : "people"} on your call list.`, href: "/earnos/calls" });
  for (const m of moneyTotals(listMoney(d))) lines.push({ text: `Money so far: ${m.currency} ${m.net.toLocaleString("en")} net received${m.expected ? `, ${m.expected.toLocaleString("en")} only expected` : ""}.`, href: "/earnos/money" });
  return lines;
}

/** Routines: commands you asked to have repeated each day. Only searching and reporting can repeat. */
export const REPEATABLE = new Set(["find_jobs", "find_leads", "tenders", "today"]);
export const addRoutine = (d: DatabaseSync, command: string) => Number(d.prepare("INSERT INTO brain_routines(command,last_run) VALUES(?,'')").run(command).lastInsertRowid);
export const listRoutines = (d: DatabaseSync) => d.prepare("SELECT * FROM brain_routines ORDER BY id").all() as unknown as { id: number; command: string; last_run: string }[];
export const stopRoutine = (d: DatabaseSync, id: number) => Number(d.prepare("DELETE FROM brain_routines WHERE id=?").run(id).changes) > 0;
export const dueRoutines = (d: DatabaseSync, today: string) => listRoutines(d).filter((r) => r.last_run < today);
export const markRoutine = (d: DatabaseSync, id: number, today: string) => { d.prepare("UPDATE brain_routines SET last_run=? WHERE id=?").run(today, id); };

/** Things the owner asked the brain to remember. Shown to the owner, and given to the AI as background. */
export const remember = (d: DatabaseSync, fact: string) => Number(d.prepare("INSERT INTO brain_memory(fact,created_at) VALUES(?,?)").run(fact.trim().slice(0, 200), new Date().toISOString()).lastInsertRowid);
export const memories = (d: DatabaseSync) => d.prepare("SELECT id, fact FROM brain_memory ORDER BY id DESC LIMIT 20").all() as unknown as { id: number; fact: string }[];
export const forget = (d: DatabaseSync, id: number) => Number(d.prepare("DELETE FROM brain_memory WHERE id=?").run(id).changes) > 0;
/** The owner's own recent requests, so "more of those" has a meaning. Money and people stay out. */
export const recentRequests = (d: DatabaseSync, n = 4) => (d.prepare("SELECT command FROM brain_log WHERE tool IN ('find_jobs','find_leads','find_content','tenders','traffic','write_post','chat') ORDER BY id DESC LIMIT ?").all(n) as { command: string }[]).map((r) => r.command).reverse();

/** A count of everything, from your own records. */
export function statusReport(d: DatabaseSync) {
  const n = (sql: string) => (d.prepare(sql).get() as { c: number }).c;
  const lines = [
    `Open tenders: ${n("SELECT COUNT(*) c FROM opportunities WHERE type='government_tender' AND status='active'")}`,
    `Open jobs: ${n("SELECT COUNT(*) c FROM opportunities WHERE type='freelance' AND status='active'")}`,
    `Contacts: ${n("SELECT COUNT(*) c FROM contacts")} (${n("SELECT COUNT(*) c FROM contacts WHERE status='contacted'")} contacted, ${n("SELECT COUNT(*) c FROM contacts WHERE permission='do_not_contact'")} do not contact)`,
    `Pipeline: ${n("SELECT COUNT(*) c FROM pipeline WHERE stage NOT IN ('won','lost')")} open, ${n("SELECT COUNT(*) c FROM pipeline WHERE stage='won'")} won`,
    `Drafts not sent: ${n("SELECT COUNT(*) c FROM drafts WHERE status IN ('draft','approved')") + n("SELECT COUNT(*) c FROM messages WHERE status='draft'")}`,
    `Posts: ${n("SELECT COUNT(*) c FROM posts WHERE draft=0")} public, ${n("SELECT COUNT(*) c FROM posts WHERE draft=1")} waiting for you`,
  ];
  for (const m of moneyTotals(listMoney(d))) lines.push(`Money (${m.currency}): ${m.net.toLocaleString("en")} net received, ${m.expected.toLocaleString("en")} expected`);
  const bad = d.prepare("SELECT source_id, error FROM source_runs WHERE id IN (SELECT MAX(id) FROM source_runs GROUP BY source_id) AND status='error'").all() as { source_id: string; error: string }[];
  for (const b of bad) lines.push(`Problem: the last check of ${b.source_id} failed (${b.error}).`);
  return lines;
}

/** Which jobs to bid on: ones matching the words, else the ones the brain just showed. Only open ones without a draft. */
export function jobsToBid(d: DatabaseSync, words: string, recent: number[], max = 3) {
  const open = "o.type IN ('freelance','government_tender') AND o.status='active' AND NOT EXISTS(SELECT 1 FROM drafts x WHERE x.opportunity_id=o.id)";
  if (words) return d.prepare(`SELECT o.id, o.title FROM opportunities o WHERE ${open} AND o.title LIKE ? ORDER BY o.id DESC LIMIT ?`).all(`%${words}%`, max) as { id: number; title: string }[];
  return recent.map((id) => d.prepare(`SELECT o.id, o.title FROM opportunities o WHERE ${open} AND o.id=?`).get(id) as { id: number; title: string } | undefined).filter((x): x is { id: number; title: string } => !!x).slice(0, max);
}

const STOP = new Set("the and for with that this from have what how can you your about into will would could should does are was were been being just like make need want help tell give find show some more very also here there they them their our one two get got".split(" "));
const redactPhones = (s: string) => s.replace(/\+?\d[\d\s().-]{6,}\d/g, "[number]");

/** Pulls relevant snippets from earlier non-private chats and matching active public listings (no extra schema needed). */
export function relevantPastContext(d: DatabaseSync, query: string, currentChat: number, maxPast = 3, maxOpps = 4) {
  const terms = [...new Set(
    query.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w)),
  )].slice(0, 6);
  if (!terms.length) return { past: [] as string[], opps: [] as { id: number; title: string; type: string; closes_at: string | null }[] };

  const pastRows = d.prepare(
    "SELECT command, reply FROM brain_log WHERE chat_id != ? AND tool IN ('chat','find_jobs','tenders','write_post','write_blog','traffic') ORDER BY id DESC LIMIT 80",
  ).all(currentChat) as { command: string; reply: string }[];

  const scoredPast = pastRows
    .map((r) => {
      let text = "";
      try { text = String((JSON.parse(r.reply) as { text?: string }).text ?? ""); } catch { /* ignore */ }
      const hay = `${r.command} ${text}`.toLowerCase();
      const score = terms.reduce((s, t) => s + (hay.includes(t) ? 1 : 0), 0);
      return { score, snippet: `Q: ${redactPhones(r.command).slice(0, 100)} → A: ${redactPhones(text).slice(0, 180)}` };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxPast)
    .map((x) => x.snippet);

  const oppRows = d.prepare(
    "SELECT id, title, type, closes_at FROM opportunities WHERE status='active' ORDER BY id DESC LIMIT 120",
  ).all() as { id: number; title: string; type: string; closes_at: string | null }[];

  const scoredOpps = oppRows
    .map((o) => {
      const hay = String(o.title ?? "").toLowerCase();
      const score = terms.reduce((s, t) => s + (hay.includes(t) ? 1 : 0), 0);
      return { score, o };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxOpps)
    .map((x) => x.o);

  return { past: scoredPast, opps: scoredOpps };
}
