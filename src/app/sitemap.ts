import type { MetadataRoute } from "next";
import { TRADES, TOOLS } from "@/lib/trades";

const SITE = "https://earnos-sand.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/opportunities", "/construction", "/business", "/market", "/alerts", "/digest", "/tools", "/blog", "/news", "/daybook", "/pricing", "/resources", "/feed", "/about", "/privacy", "/terms", "/your-data", ...TRADES.map((t) => `/business/${t.slug}`), ...Object.keys(TOOLS).map((t) => `/tools/${t}`)];
  return pages.map((path) => ({ url: `${SITE}${path}`, changeFrequency: "daily" }));
}
