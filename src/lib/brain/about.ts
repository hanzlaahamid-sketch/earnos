import type { DatabaseSync } from "node:sqlite";
import { getSettings } from "../settings.ts";

/** What the website really does and where it really falls short. Keep this true: the brain answers from it. */
export const FEATURES = [
  "Contracts: government tenders (Pakistan PPRA, and World Bank notices for other countries) with deadlines and source links",
  "Jobs: remote and freelance listings from Remotive, Jobicy and Freelancer",
  "Leads: businesses with phone numbers from OpenStreetMap, by field and city",
  "Calls, contacts and messages that you send yourself; do-not-contact is respected",
  "Pipeline, follow-ups, bid and proposal drafts, and a money record",
  "Brain: chat in plain words or slang, reminders, daily routines, writing posts and articles; upload your own photos and videos with the + button",
  "Public site: opportunities, construction tenders, posts with pictures and video, blog, bid planner",
  "Connectors: send posts to Telegram, Discord, WordPress or any webhook, and share links for WhatsApp, X and LinkedIn",
  "Website control by chat: change the headline, subtitle or announcement, hide or show home sections, change the accent colour, undo, and write posts and articles",
  "Image maker: new AI pictures from a description, through AI Horde, a free volunteer-run service",
  "A desk for each kind of business (/business) with matching tenders, steps, a message and tools: margin, quotation and invoice, khata credit book, stock, costing, commission",
  "Market radar: demand counted from listings, news headlines checked hourly, suggestions for the owner to approve",
  "Voice: talk to Brain and hear the answer, in English or Urdu. Phone orders (call, text, WhatsApp, email, directions) are prepared for one tap; a website cannot place calls or send by itself",
  "Earning plan toward a monthly goal, negotiation practice, what-if and job pricing sums, morning brief, editable memory",
  "Sign in with Google: only the owner's address opens the private workspace",
  "One black, white and grey design, and your country detected from the time zone",
];
export const LIMITS = [
  "Free pictures wait in a queue: usually 30 seconds to 3 minutes",
  "The brain changes content and settings, not the program code: brand new features need a developer",
  ...(process.env.VERCEL ? ["Online uploads are limited to about 4 MB, so most videos do not fit"] : ["This copy runs on the owner's computer, so nobody else can visit it"]),
  "Anyone can sign in with Google, but only the owner gets the private workspace",
  "It cannot submit bids or message people for you, and posts go elsewhere only through a connector or a share button",
  "Tender coverage is partial, and jobs are mostly remote ones",
  "The free map server is often busy, so lead searches can be slow or fail",
  "Backups do not include uploaded pictures and videos",
  "Dates are shown in Pakistan time for everyone",
  "The brain cannot watch videos or read the code to find bugs",
];

/** Problems it can actually detect right now, from your own data and settings. */
export function problems(d: DatabaseSync, aiConnected: boolean): string[] {
  const n = (sql: string) => (d.prepare(sql).get() as { c: number }).c;
  const s = getSettings(d), out: string[] = [];
  if (!aiConnected) out.push("No AI is connected, so only simple commands work.");
  if (!s.myName) out.push("Your name is not set: call scripts and messages show a gap. Say “my name is …”.");
  if (!s.offer) out.push("What you offer is not set, so drafts stay generic. Say “I offer …”.");
  if (!s.autoRefresh) out.push("Automatic checking is switched off.");
  for (const r of d.prepare("SELECT source_id, error FROM source_runs WHERE id IN (SELECT MAX(id) FROM source_runs GROUP BY source_id) AND status='error'").all() as { source_id: string; error: string }[]) out.push(`The last check of ${r.source_id} failed: ${r.error}`);
  const stale = n("SELECT COUNT(*) c FROM source_runs WHERE status='ok' AND julianday(finished_at) > julianday('now','-2 days')");
  if (!stale) out.push("No source has been checked successfully in the last two days.");
  const unsent = n("SELECT COUNT(*) c FROM messages WHERE status='draft'");
  if (unsent) out.push(`${unsent} written messages have not been sent.`);
  if (!n("SELECT COUNT(*) c FROM posts WHERE draft=0")) out.push("There is nothing public under Posts or Blog yet.");
  return out;
}
