import { CHANNEL_ID } from "@/lib/prefs";

/**
 * Turns "@name", a channel link or a channel number into the channel's number and name, so a visitor can
 * add it to their feed. It only ever asks youtube.com, at addresses built here.
 */
export async function GET(request: Request) {
  const asked = (new URL(request.url).searchParams.get("q") ?? "").trim().replace(/^https?:\/\/(www\.|m\.)?youtube\.com\//i, "");
  const handle = /^@?([\w.-]{3,40})(?:[/?].*)?$/.exec(asked)?.[1], direct = /^(?:channel\/)?(UC[\w-]{22})/.exec(asked)?.[1];
  const no = (message: string) => Response.json({ ok: false, message }, { status: 400 });
  if (!direct && !handle) return no("Paste a YouTube channel link or @name.");
  try {
    let id = direct;
    if (!id) {
      const page = await (await fetch(`https://www.youtube.com/@${encodeURIComponent(handle!)}`, { headers: { "accept-language": "en", cookie: "CONSENT=YES+1", "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) })).text();
      id = /"(?:externalId|channelId)":"(UC[\w-]{22})"/.exec(page)?.[1] ?? /channel_id=(UC[\w-]{22})/.exec(page)?.[1];
    }
    if (!id || !CHANNEL_ID.test(id)) return no("That channel was not found.");
    const feed = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, { signal: AbortSignal.timeout(8000) });
    const name = feed.ok ? /<title>([^<]*)<\/title>/.exec(await feed.text())?.[1] : undefined;
    return name ? Response.json({ ok: true, id, name: name.replace(/&amp;/g, "&").replace(/&#39;/g, "'").slice(0, 60) }) : no("That channel has no public videos.");
  } catch {
    return no("YouTube did not answer. Try again.");
  }
}
