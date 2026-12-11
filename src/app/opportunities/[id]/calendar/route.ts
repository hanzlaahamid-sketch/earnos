import { getOpportunity } from "@/lib/queries";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const clean = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, " ").slice(0, 200);

/** A calendar file with the closing time and a reminder two days before. Public tenders only. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const o = Number.isInteger(id) ? getOpportunity(id)?.o : undefined;
  if (!o?.closes_at) return new Response("Not found", { status: 404 });
  const end = new Date(o.closes_at);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EarnOS//EN", "BEGIN:VEVENT", `UID:tender-${o.id}@earnos`, `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(new Date(end.getTime() - 3_600_000))}`, `DTEND:${stamp(end)}`, `SUMMARY:${clean(`Tender closes: ${o.title}`)}`, `DESCRIPTION:${clean(`Check the original notice: ${o.canonical_url}`)}`,
    "BEGIN:VALARM", "TRIGGER:-P2D", "ACTION:DISPLAY", "DESCRIPTION:Tender closes in two days", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""];
  return new Response(lines.join("\r\n"), { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="tender-${o.id}.ics"` } });
}
