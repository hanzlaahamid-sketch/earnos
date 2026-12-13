/** People who ask about investing. Their details are kept privately and only the owner reads them. */
import crypto from "node:crypto";
import { get, put, list } from "./box";
import { allow } from "./accounts";

export interface Enquiry { at: number; name: string; contact: string; message: string }
const line = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, max);

export async function enquire(wanted: { name?: unknown; contact?: unknown; message?: unknown }, ip: string, now = Date.now()) {
  const name = line(wanted.name, 80), contact = line(wanted.contact, 120), message = line(wanted.message, 1000);
  if (name.length < 2) throw new Error("Tell us your name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^\+?[\d ()-]{7,20}$/.test(contact)) throw new Error("Give an email address or a phone number we can reach you on");
  if (!(await allow("invest", ip, 3, 1440)) || !(await allow("invest", "everyone", 100, 1440))) throw new Error("Too many messages just now. Try again tomorrow.");
  await put(`invest/${String(now).padStart(13, "0")}-${crypto.randomBytes(4).toString("hex")}.json`, { at: now, name, contact, message } satisfies Enquiry);
}

export async function enquiries(): Promise<Enquiry[]> {
  const names = await list("invest/", 50);
  return (await Promise.all(names.map((n) => get<Enquiry>(`invest/${n}`)))).filter((x): x is Enquiry => !!x);
}
