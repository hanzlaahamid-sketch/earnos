"use server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth";
import { save } from "@/lib/sync";
import { getDb, audit } from "@/lib/db";
import { addLead, importLeads, LEAD_FIELDS, type LeadInput } from "@/lib/leads";
import { saveTracking, markVerified, createDraft, updateDraft, decideDraft, markSent } from "@/lib/workflow";
import { addMoney, voidMoney } from "@/lib/money";
import { saveSettings, getSettings, rememberCountry } from "@/lib/settings";
import { getPlace } from "@/lib/place";
import { dialCode } from "@/lib/geo/place";
import { findBusinesses, geocode } from "@/lib/find";
import { FIELDS, type FieldId, type Business } from "@/lib/sources/osm";
import { saveSearch, markSeen, deleteSearch } from "@/lib/saved";
import { setPublished, deletePost, approvePost } from "@/lib/library";
import { removeUpload } from "@/lib/uploads";
import { saveConnector, removeConnector, send, isConnector } from "@/lib/connectors";
import { getPost } from "@/lib/library";
import { runRadar, closeIdea } from "@/lib/radar";
import { aiName, askAi } from "@/lib/brain/ai";
import { deleteChat, renameChat } from "@/lib/brain/chats";
import { refreshAllFeeds, refreshWorldBank } from "@/lib/refresh-feeds";
import { saveContact, logCall, createMessage, editMessage, markMessageSent, logReply } from "@/lib/contacts";

export type Result = { ok: boolean; message: string; details?: string[] } | null;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "");

/** Every action checks the owner first: server actions can be called directly. */
async function run(event: string, fn: () => { message: string; details?: string[] }): Promise<Result> {
  await requireOwner();
  try {
    const r = fn();
    audit(event, { message: r.message }, "owner");
    await save();
    revalidatePath("/earnos", "layout");
    return { ok: true, ...r };
  } catch (e) { return { ok: false, message: (e as Error).message }; }
}

export async function createLead(_: Result, fd: FormData) {
  return run("lead_added", () => {
    const id = addLead(getDb(), Object.fromEntries(LEAD_FIELDS.map((f) => [f, str(fd, f)])) as LeadInput);
    return { message: `Saved as record #${id}. Find it under Explorer.` };
  });
}
export async function importCsv(_: Result, fd: FormData) {
  await requireOwner();
  const file = fd.get("file");
  const text = file instanceof File && file.size ? (file.size > 900_000 ? null : await file.text()) : str(fd, "csv");
  return run("leads_imported", () => {
    if (text === null) throw new Error("File is too large (limit about 900 KB)");
    const r = importLeads(getDb(), text, str(fd, "type"));
    const ignored = r.ignoredColumns.length ? [`Ignored columns: ${r.ignoredColumns.join(", ")}`] : [];
    return { message: `Added ${r.added}, skipped ${r.skipped.length}.`, details: [...ignored, ...r.skipped.slice(0, 30)] };
  });
}
export async function tracking(id: number, _: Result, fd: FormData) {
  return run("tracking_saved", () => {
    saveTracking(getDb(), id, { stage: str(fd, "stage"), nextAction: str(fd, "nextAction"), followUpOn: str(fd, "followUpOn"), notes: str(fd, "notes") });
    return { message: "Saved." };
  });
}
export async function verified(id: number) {
  return run("marked_verified", () => { markVerified(getDb(), id); return { message: "Recorded that you checked the source today." }; });
}
export async function newDraft(id: number, _: Result, fd: FormData) {
  return run("draft_created", () => { createDraft(getDb(), id, str(fd, "kind")); return { message: "Draft created below. Fill in the parts in [brackets]." }; });
}
/** Save, approve, reject and mark-sent share one form, so approval always applies to the text on screen. */
export async function draftStep(draftId: number, _: Result, fd: FormData) {
  const step = str(fd, "step");
  return run(`draft_${step || "save"}`, () => {
    const d = getDb();
    if (step === "sent") { markSent(d, draftId); return { message: "Recorded as sent by you." }; }
    updateDraft(d, draftId, { recipient: str(fd, "recipient"), subject: str(fd, "subject"), body: str(fd, "body") });
    if (step === "approve") { decideDraft(d, draftId, "approved"); return { message: "Approved. Copy it, send it yourself, then press 'I sent it'." }; }
    if (step === "reject") { decideDraft(d, draftId, "rejected"); return { message: "Rejected." }; }
    return { message: "Draft saved." };
  });
}
export async function money(opportunityId: number | null, _: Result, fd: FormData) {
  return run("money_added", () => {
    addMoney(getDb(), { opportunityId, kind: str(fd, "kind"), amount: str(fd, "amount"), currency: str(fd, "currency"), onDate: str(fd, "onDate"), note: str(fd, "note") });
    return { message: "Recorded." };
  });
}
export async function removeMoney(id: number) {
  return run("money_voided", () => { voidMoney(getDb(), id); return { message: "Removed." }; });
}
export async function settings(_: Result, fd: FormData) {
  return run("settings_saved", () => {
    saveSettings(getDb(), Object.fromEntries([...fd.keys()].map((k) => [k, str(fd, k)])));
    return { message: "Settings saved. Scores update at the next refresh." };
  });
}
export async function addSearch(q: string, type: string, _: Result, fd: FormData) {
  return run("search_saved", () => { saveSearch(getDb(), str(fd, "name"), q, type); return { message: "Saved. New matches will show on Today." }; });
}
export async function seenSearch(id: number) {
  return run("search_seen", () => { markSeen(getDb(), id); return { message: "Marked as seen." }; });
}
export async function removeSearch(id: number) {
  return run("search_removed", () => { deleteSearch(getDb(), id); return { message: "Removed." }; });
}
export async function runFeeds() {
  await requireOwner();
  const results = await refreshAllFeeds("manual");
  await save();
  revalidatePath("/earnos", "layout");
  return { ok: results.some((r) => r.result.ok), message: "Feed check finished.", details: results.map((r) => r.result.ok ? `${r.name}: ${r.result.inserted} new, ${r.result.updated} updated` : `${r.name}: ${r.result.error}`) };
}
export async function contact(id: number | null, _: Result, fd: FormData) {
  const dial = dialCode((await getPlace())?.country);
  return run("contact_saved", () => {
    const saved = saveContact(getDb(), { ...Object.fromEntries([...fd.keys()].map((k) => [k, str(fd, k)])), dial }, id ?? undefined);
    return { message: `Saved contact #${saved}.` };
  });
}
export async function newMessage(contactId: number, _: Result, fd: FormData) {
  return run("message_drafted", () => { createMessage(getDb(), contactId, str(fd, "purpose"), str(fd, "channel")); return { message: "Draft added below." }; });
}
export async function messageStep(messageId: number, _: Result, fd: FormData) {
  const step = str(fd, "step");
  return run(step === "sent" ? "message_sent_by_owner" : "message_saved", () => {
    editMessage(getDb(), messageId, str(fd, "subject"), str(fd, "body"));
    if (step === "sent") { markMessageSent(getDb(), messageId); return { message: "Recorded as sent by you." }; }
    return { message: "Saved." };
  });
}
export async function reply(contactId: number, _: Result, fd: FormData) {
  return run("reply_logged", () => { logReply(getDb(), contactId, str(fd, "channel"), str(fd, "body"), fd.get("optOut") === "on"); return { message: "Reply recorded." }; });
}

export type Search = { ok: boolean; message: string; field: string; city: string; results: Business[] } | null;
/** Looks businesses up on request. Nothing is saved until the owner ticks and saves. */
export async function searchBusinesses(_: Search, fd: FormData): Promise<Search> {
  await requireOwner();
  const field = str(fd, "field") as FieldId; const city = str(fd, "city").trim().slice(0, 80);
  const place = await getPlace();
  const fail = (message: string): Search => ({ ok: false, message, field, city, results: [] });
  if (!Object.hasOwn(FIELDS, field)) return fail("Choose a field");
  if (!place) return fail("Set your country in Settings first");
  try {
    const at = !city || city.toLowerCase() === place.city.toLowerCase() ? place : await geocode(city, place.country);
    const radius = Math.min(50, Math.max(3, Number(str(fd, "radius")) || 20));
    const results = await findBusinesses(field, at.lat, at.lon, radius, fd.get("noWebsite") === "on");
    audit("lead_search", { field, city: city || place.city, found: results.length }, "owner");
    return { ok: true, field, city: city || place.city, results, message: results.length ? `${results.length} businesses with a phone number.` : "None found with a phone number. Try a larger radius, another field or another city." };
  } catch (e) { return fail((e as Error).message); }
}
export async function saveFound(field: string, city: string, _: Result, fd: FormData) {
  const dial = dialCode((await getPlace())?.country);
  return run("leads_saved", () => {
    let added = 0; const skipped: string[] = [];
    const picked = fd.getAll("pick");
    if (!picked.length) throw new Error("Tick at least one business");
    for (const raw of picked) {
      const b = JSON.parse(String(raw)) as Business;
      try {
        saveContact(getDb(), { name: b.name, kind: "client", phone: b.phone, dial, email: b.email ?? "", location: b.address ?? city, source: "OpenStreetMap", source_url: b.url, status: "new", permission: "permitted", permission_note: "Business phone listed publicly on OpenStreetMap", field, notes: b.website ? `Website: ${b.website}` : "No website listed" });
        added++;
      } catch (e) { skipped.push(`${b.name}: ${(e as Error).message}`); }
    }
    return { message: `Saved ${added} to your call list.`, details: skipped.slice(0, 15) };
  });
}
export async function callResult(contactId: number, _: Result, fd: FormData) {
  return run("call_logged", () => { logCall(getDb(), contactId, str(fd, "outcome")); return { message: "Recorded." }; });
}
export async function countryTenders(): Promise<Result> {
  await requireOwner();
  const place = await getPlace();
  const r = await refreshWorldBank(place?.country ?? "", "manual");
  await save();
  revalidatePath("/", "layout");
  return r.ok ? { ok: true, message: `${place!.name}: ${r.inserted} new, ${r.updated} updated open notices.` } : { ok: false, message: r.error };
}
/** Called once the browser's time zone is known. */
export async function noteCountry() {
  await requireOwner();
  const place = await getPlace();
  if (place && !getSettings(getDb()).country) rememberCountry(getDb(), place.country);
}
export async function publishItem(id: number, on: boolean) {
  return run(on ? "picture_published" : "picture_unpublished", () => { setPublished(getDb(), id, on); revalidatePath("/library"); return { message: on ? "Published to your library." : "Removed from your library." }; });
}
export async function removePost(id: number) {
  return run("post_removed", () => { const p = deletePost(getDb(), id); removeUpload(p?.image ?? null); removeUpload(p?.video ?? null); revalidatePath("/library"); revalidatePath("/blog"); return { message: "Removed." }; });
}
export async function publishPost(id: number) {
  return run("post_published", () => { approvePost(getDb(), id); revalidatePath("/library"); revalidatePath("/blog"); return { message: "Published." }; });
}
export async function connect(id: string, _: Result, fd: FormData) {
  return run("connector_saved", () => {
    if (!isConnector(id)) throw new Error("Unknown connector");
    saveConnector(getDb(), id, Object.fromEntries([...fd.keys()].map((k) => [k, str(fd, k)])));
    return { message: "Connected. Open Posts and press its button to send one." };
  });
}
export async function disconnect(id: string) {
  return run("connector_removed", () => { removeConnector(getDb(), id); return { message: "Disconnected." }; });
}
export async function shareTo(postId: number, id: string): Promise<Result> {
  await requireOwner();
  try {
    const post = getPost(getDb(), postId, true);
    if (!post || !isConnector(id)) throw new Error("Post not found");
    const message = await send(getDb(), id, post);
    audit("post_shared", { postId, id }, "owner");
    return { ok: true, message };
  } catch (e) { return { ok: false, message: (e as Error).message }; }
}

export async function checkMarket(): Promise<Result> {
  await requireOwner();
  const r = await runRadar(getDb(), { ask: aiName() ? (p) => askAi(p, true) : null });
  await save();
  revalidatePath("/earnos/radar");
  return { ok: r.failed === 0, message: `${r.added} new headlines, ${r.ideas} new suggestions${r.failed ? `, ${r.failed} searches did not answer` : ""}.` };
}
export async function ideaDone(id: number) {
  return run("idea_closed", () => { closeIdea(getDb(), id); return { message: "Cleared." }; });
}
export async function removeChat(id: number) {
  return run("chat_deleted", () => { deleteChat(id); revalidatePath("/earnos/brain"); return { message: "Chat deleted." }; });
}
export async function renameChatTitle(id: number, title: string) {
  return run("chat_renamed", () => { renameChat(id, title); revalidatePath("/earnos/brain"); return { message: "Chat renamed." }; });
}
