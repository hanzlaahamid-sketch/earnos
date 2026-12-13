/** A headline that opens on this site, with the outlet that wrote it named first. */
import Link from "next/link";
import { storyId, type Story } from "@/lib/news";

export const ago = (at: number) => { const m = Math.max(1, Math.round((Date.now() - at) / 60_000)); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
/** The BBC's feed carries a small picture; the same address serves a large one. */
export const bigger = (url: string) => url.replace("/standard/240/", "/standard/976/").replace("/ws/240/", "/ws/976/");
export const storyHref = (s: Story) => `/news/story/${storyId(s.link)}`;

export function NewsCard({ s, size = "card" }: { s: Story; size?: "lead" | "side" | "card" }) {
  return (
    <Link href={storyHref(s)} className={`n-${size}${s.image ? "" : " n-plain"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the outlet's own picture */}
      {s.image && <img src={bigger(s.image)} alt="" loading={size === "lead" ? "eager" : "lazy"} referrerPolicy="no-referrer" />}
      <span className="n-by"><b>{s.source}</b> {ago(s.at)}</span>
      <strong>{s.title}</strong>
      {size !== "side" && s.line && <em>{s.line}</em>}
    </Link>
  );
}
