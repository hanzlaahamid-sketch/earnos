import type { MetadataRoute } from "next";
import { TRADES, TOOLS } from "@/lib/trades";

const SITE = "https://earnos-sand.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/opportunities", "/construction", "/business", "/market", "/alerts", "/digest", "/tools", "/blog", "/news", "/daybook", "/pricing", "/invest", "/guides", "/business/field/shops-and-trade", "/business/field/construction-and-property", "/business/field/freelancing-and-entrepreneurship", "/business/field/clinics-and-education", "/business/field/food-and-farming", "/guides/how-to-bid-on-a-ppra-tender", "/guides/best-way-to-find-tenders-in-pakistan", "/guides/how-to-keep-udhaar-khata-for-your-shop", "/resources", "/feed", "/about", "/privacy", "/terms", "/your-data", ...TRADES.map((t) => `/business/${t.slug}`), ...Object.keys(TOOLS).map((t) => `/tools/${t}`)];
  return pages.map((path) => ({ url: `${SITE}${path}`, changeFrequency: "daily" }));
}
