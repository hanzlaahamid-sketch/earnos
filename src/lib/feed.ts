/** An RSS feed, so a feed reader can tell someone about new tenders without an account here. */
const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ");

export function rss(title: string, site: string, items: { id: number; title: string; issuer: string | null; closes: string | null; seen: string }[]) {
  const item = (i: (typeof items)[number]) => `<item><title>${xml(i.title)}</title><link>${site}/opportunities/${i.id}</link><guid>${site}/opportunities/${i.id}</guid><pubDate>${new Date(i.seen).toUTCString()}</pubDate><description>${xml([i.issuer, i.closes ? `Closes ${i.closes.slice(0, 10)}` : "No closing date shown"].filter(Boolean).join(" · "))}</description></item>`;
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(title)}</title><link>${site}</link><description>Open public tenders, each linking to its official source.</description>${items.map(item).join("")}</channel></rss>`;
}
