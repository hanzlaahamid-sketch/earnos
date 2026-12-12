import type { DatabaseSync } from "node:sqlite";
import { dialable } from "./phone.ts";

/** Contacts and a message log. This app never sends: it opens the owner's email or WhatsApp, and the owner records what they sent. */
export const CONTACT_KINDS = { contractor: "Contractor", client: "Client", employer: "Employer", recruiter: "Recruiter", supplier: "Supplier", partner: "Partner" } as const;
export const CONTACT_STATUS = { new: "New", researched: "Researched", contacted: "Contacted", replied: "Replied", interested: "Interested", not_interested: "Not interested", won: "Won", lost: "Lost" } as const;
export const PERMISSION = { unknown: "Unknown", permitted: "Permitted (public business contact)", opted_in: "Opted in", do_not_contact: "Do not contact" } as const;
export const CHANNELS = { whatsapp: "WhatsApp", email: "Email", sms: "SMS", call: "Phone call", other: "Other" } as const;
export const PURPOSES = { introduction: "Introduction", research: "Research invitation", offer: "Service offer", follow_up: "Follow-up" } as const;
export type Channel = keyof typeof CHANNELS;
export type Purpose = keyof typeof PURPOSES;

export interface Contact { id: number; name: string; kind: keyof typeof CONTACT_KINDS; role: string | null; email: string | null; phone: string | null; location: string | null; source: string | null; source_url: string | null; status: keyof typeof CONTACT_STATUS; permission: keyof typeof PERMISSION; permission_note: string | null; follow_up_on: string | null; last_contact_at: string | null; notes: string | null; opportunity_id: number | null; field: string | null }
export interface Message { id: number; contact_id: number; direction: "out" | "in"; channel: Channel; subject: string; body: string; status: "draft" | "sent" | "received"; at: string }

const now = () => new Date().toISOString();
const clean = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);
const pick = <T extends object>(table: T, v: string, label: string) => { if (!Object.hasOwn(table, v)) throw new Error(`Choose a ${label}`); return v as keyof T; };

/** Digits with country code. A local number gets the dialling code of the owner's country. */
export function normalPhone(raw: string, dial = ""): string {
  const s = raw.replace(/[\s\-().]/g, "");
  if (!s) return "";
  if (!/^\+?\d{7,15}$/.test(s)) throw new Error("Phone should be digits, for example 0300 1234567 or +92 300 1234567");
  if (s.startsWith("+")) return s.slice(1);
  if (s.startsWith("00")) return s.slice(2);
  if (s.startsWith("0")) {
    if (!dial) throw new Error("Add the country code, for example +44 or +92");
    return `${dial}${s.slice(1)}`;
  }
  return dial && s.length <= 10 && !s.startsWith(dial) ? `${dial}${s}` : s;
}

export function saveContact(d: DatabaseSync, f: Record<string, string>, id?: number): number {
  const name = clean(f.name);
  if (name.length < 2) throw new Error("Name is required");
  const email = clean(f.email).toLowerCase();
  if (email && !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) throw new Error("Email does not look valid");
  const phone = normalPhone(clean(f.phone, 30), f.dial);
  const url = clean(f.source_url, 1000);
  if (url && !/^https?:\/\//i.test(url)) throw new Error("Source link must start with http:// or https://");
  const followUp = clean(f.follow_up_on, 10);
  if (followUp && !/^\d{4}-\d{2}-\d{2}$/.test(followUp)) throw new Error("Follow-up must be a date");
  const oppId = Number(clean(f.opportunity_id)) || null;
  if (oppId && !d.prepare("SELECT 1 FROM opportunities WHERE id=?").get(oppId)) throw new Error("Linked record not found");
  const dup = d.prepare("SELECT id FROM contacts WHERE id<>? AND ((?<>'' AND email=?) OR (?<>'' AND phone=?))").get(id ?? 0, email, email, phone, phone) as { id: number } | undefined;
  if (dup) throw new Error(`That email or phone is already on contact #${dup.id}`);
  const values = [name, pick(CONTACT_KINDS, f.kind || "client", "type"), clean(f.role) || null, email || null, phone || null, clean(f.location) || null, clean(f.source) || null, url || null,
    pick(CONTACT_STATUS, f.status || "new", "status"), pick(PERMISSION, f.permission || "unknown", "permission"), clean(f.permission_note) || null, followUp || null, clean(f.notes, 2000) || null, oppId, clean(f.field, 40) || null] as const;
  if (id) {
    d.prepare("UPDATE contacts SET name=?,kind=?,role=?,email=?,phone=?,location=?,source=?,source_url=?,status=?,permission=?,permission_note=?,follow_up_on=?,notes=?,opportunity_id=?,field=? WHERE id=?").run(...values, id);
    return id;
  }
  return Number(d.prepare("INSERT INTO contacts(name,kind,role,email,phone,location,source,source_url,status,permission,permission_note,follow_up_on,notes,opportunity_id,field,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(...values, now()).lastInsertRowid);
}

export const getContact = (d: DatabaseSync, id: number) => d.prepare("SELECT * FROM contacts WHERE id=?").get(id) as unknown as Contact | undefined;
export const listContacts = (d: DatabaseSync, q = "", opportunityId?: number) => {
  const like = `%${q.slice(0, 80)}%`;
  return d.prepare(`SELECT * FROM contacts WHERE (name LIKE ? OR IFNULL(role,'') LIKE ? OR IFNULL(location,'') LIKE ?) ${opportunityId ? "AND opportunity_id=?" : ""} ORDER BY follow_up_on IS NULL, follow_up_on, name`)
    .all(...[like, like, like, ...(opportunityId ? [opportunityId] : [])]) as unknown as Contact[];
};
export const listMessages = (d: DatabaseSync, contactId: number) => d.prepare("SELECT * FROM messages WHERE contact_id=? ORDER BY id DESC").all(contactId) as unknown as Message[];

const allowed = (d: DatabaseSync, contactId: number) => {
  const c = getContact(d, contactId);
  if (!c) throw new Error("Contact not found");
  if (c.permission === "do_not_contact") throw new Error("This contact is marked Do not contact");
  return c;
};

/** Plain templates; [brackets] must be filled in before the message can be opened or recorded as sent. */
export function template(purpose: Purpose, name: string): { subject: string; body: string } {
  const hi = `Assalam-o-Alaikum ${name},`;
  const end = "\n\n[your name]\nIf you would rather not hear from me, just say so and I will not message again.";
  const body = {
    introduction: "I am [who you are]. I came across your work on [where you found them] and wanted to introduce myself.\n\n[one genuine, specific point]",
    research: "I am researching how people in your line of work find projects. Would you answer a 2-minute survey? It is voluntary.\n\n[survey link]",
    offer: "I prepare short, source-checked shortlists of opportunities matched to your work. Would a sample for [your field] be useful?",
    follow_up: "I am following up on my message about [subject]. No problem if this is not useful.",
  }[purpose];
  return { subject: { introduction: "Introduction", research: "Short research question", offer: "A sample shortlist for you", follow_up: "Following up" }[purpose], body: `${hi}\n\n${body}${end}` };
}

export function createMessage(d: DatabaseSync, contactId: number, purpose: string, channel: string) {
  const c = allowed(d, contactId);
  const t = template(pick(PURPOSES, purpose, "purpose") as Purpose, c.name);
  d.prepare("INSERT INTO messages(contact_id,direction,channel,subject,body,status,at) VALUES(?,'out',?,?,?,'draft',?)").run(contactId, pick(CHANNELS, channel, "channel"), t.subject, t.body, now());
}
const draft = (d: DatabaseSync, messageId: number) => {
  const m = d.prepare("SELECT * FROM messages WHERE id=?").get(messageId) as unknown as Message | undefined;
  if (!m || m.status !== "draft") throw new Error("This message is already recorded and cannot be changed");
  allowed(d, m.contact_id);
  return m;
};
export function editMessage(d: DatabaseSync, messageId: number, subject: string, body: string) {
  draft(d, messageId);
  d.prepare("UPDATE messages SET subject=?, body=? WHERE id=?").run(clean(subject), body.replace(/\r\n/g, "\n").trim().slice(0, 5000), messageId);
}
export const unfilled = (m: Pick<Message, "subject" | "body">) => /\[[^\]\n]+\]/.exec(`${m.subject}\n${m.body}`)?.[0] ?? null;

/** A link that opens the owner's own app with the text filled in. Null when blocked or not possible. */
export function openLink(c: Pick<Contact, "email" | "phone" | "permission">, m: Pick<Message, "channel" | "subject" | "body">): string | null {
  if (c.permission === "do_not_contact" || unfilled(m)) return null;
  if (m.channel === "email" && c.email) return `mailto:${encodeURIComponent(c.email).replace("%40", "@")}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
  if (m.channel === "whatsapp" && c.phone) return `https://wa.me/${c.phone}?text=${encodeURIComponent(m.body)}`;
  if (m.channel === "sms" && c.phone) return `sms:${dialable(c.phone)}?body=${encodeURIComponent(m.body)}`;
  return null;
}

export function markMessageSent(d: DatabaseSync, messageId: number, at = new Date()) {
  const m = draft(d, messageId);
  const gap = unfilled(m);
  if (gap) throw new Error(`Fill in ${gap} first`);
  d.prepare("UPDATE messages SET status='sent', at=? WHERE id=?").run(at.toISOString(), messageId);
  d.prepare("UPDATE contacts SET last_contact_at=?, follow_up_on=NULL, status=CASE WHEN status IN ('new','researched') THEN 'contacted' ELSE status END WHERE id=?").run(at.toISOString(), m.contact_id);
}
/** Replies are typed in by hand. "Stop" requests can be recorded in the same step. */
export function logReply(d: DatabaseSync, contactId: number, channel: string, body: string, optOut: boolean) {
  if (!getContact(d, contactId)) throw new Error("Contact not found");
  const text = body.trim().slice(0, 5000);
  if (!text) throw new Error("Write what they said");
  d.prepare("INSERT INTO messages(contact_id,direction,channel,subject,body,status,at) VALUES(?,'in',?,'',?,'received',?)").run(contactId, pick(CHANNELS, channel, "channel"), text, now());
  d.prepare("UPDATE contacts SET status='replied', last_contact_at=? WHERE id=?").run(now(), contactId);
  if (optOut) d.prepare("UPDATE contacts SET permission='do_not_contact', permission_note=?, follow_up_on=NULL WHERE id=?").run(`Asked to stop on ${now().slice(0, 10)}`, contactId);
}
export const followUpsDue = (d: DatabaseSync, today: string) => d.prepare("SELECT * FROM contacts WHERE follow_up_on IS NOT NULL AND follow_up_on<=? AND permission<>'do_not_contact' ORDER BY follow_up_on").all(today) as unknown as Contact[];

/** One tap after a call. "Don't call again" blocks further drafts and calls for that contact. */
export const CALL_OUTCOMES = { no_answer: "No answer", interested: "Interested", call_back: "Call back", not_interested: "Not interested", do_not_call: "Don't call again" } as const;
export function logCall(d: DatabaseSync, contactId: number, outcome: string, at = new Date()) {
  allowed(d, contactId);
  const o = pick(CALL_OUTCOMES, outcome, "result") as keyof typeof CALL_OUTCOMES;
  d.prepare("INSERT INTO messages(contact_id,direction,channel,subject,body,status,at) VALUES(?,'out','call','',?,'sent',?)").run(contactId, CALL_OUTCOMES[o], at.toISOString());
  const status = { no_answer: "contacted", interested: "interested", call_back: "replied", not_interested: "not_interested", do_not_call: "not_interested" }[o];
  const next = o === "no_answer" || o === "call_back" ? new Date(at.getTime() + 86_400_000).toISOString().slice(0, 10) : null;
  d.prepare("UPDATE contacts SET status=?, last_contact_at=?, follow_up_on=? WHERE id=?").run(status, at.toISOString(), next, contactId);
  if (o === "do_not_call") d.prepare("UPDATE contacts SET permission='do_not_contact', permission_note=? WHERE id=?").run(`Asked not to be called on ${at.toISOString().slice(0, 10)}`, contactId);
}

/** Who to call now: never anyone blocked or closed, and not before their follow-up date. */
export const callList = (d: DatabaseSync, today: string, field = "") => d.prepare(`SELECT * FROM contacts WHERE phone IS NOT NULL AND permission<>'do_not_contact' AND status NOT IN ('not_interested','won','lost') AND (follow_up_on IS NULL OR follow_up_on<=?) ${field ? "AND field=?" : ""} ORDER BY last_contact_at IS NOT NULL, last_contact_at, id LIMIT 50`).all(...[today, ...(field ? [field] : [])]) as unknown as Contact[];

export function callScript(business: string, myName: string, offer: string) {
  return [`Hello, is this ${business}?`, `My name is ${myName || "[your name — set it in Settings]"}. Do you have half a minute?`, `I help businesses like yours with ${offer || "[what you offer — set it in Settings]"}.`, "Would it be useful if I sent you a short example?", "If they say no or ask you to stop, thank them and press “Don't call again”."];
}
