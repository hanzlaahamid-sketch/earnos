import { load } from "cheerio";
import { politeFetchText } from "../security/fetcher.ts";

export interface ReadPage {
  url: string;
  title: string;
  text: string;
  error?: string;
}

/** Extracts up to `max` unique http(s) URLs from a message, stripping trailing punctuation. */
export function extractUrls(message: string, max = 2): string[] {
  const matches = message.match(/https?:\/\/[^\s<>"'`]+/gi) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[).,;!?:'"\]]+$/, "");
    try {
      const u = new URL(cleaned);
      if ((u.protocol === "http:" || u.protocol === "https:") && !seen.has(u.href)) {
        seen.add(u.href);
        out.push(u.href);
        if (out.length >= max) break;
      }
    } catch { /* ignore invalid URL */ }
  }
  return out;
}

/** Strips scripts, styles, nav, and boilerplate so only readable page text reaches the AI. */
export function htmlToReadableText(raw: string, maxChars = 5000): { title: string; text: string } {
  const trimmed = raw.trim();
  if (!/<[a-z][\s\S]*>/i.test(trimmed)) {
    return { title: "", text: trimmed.replace(/\s+/g, " ").slice(0, maxChars) };
  }
  const $ = load(trimmed);
  $("script, style, noscript, svg, iframe, form, nav, footer, header").remove();
  const title = ($("title").first().text() || $("h1").first().text() || "").replace(/\s+/g, " ").trim().slice(0, 140);
  const body = ($("main").text() || $("article").text() || $("body").text() || "").replace(/\s+/g, " ").trim().slice(0, maxChars);
  return { title, text: body };
}

/** Safely fetches a public URL through EarnOS's SSRF-checked polite fetcher and returns readable text. */
export async function readPageForBrain(
  url: string,
  fetcher: (u: string) => Promise<string> = (u) =>
    politeFetchText(u, { retries: 1, timeoutMs: 12_000, accept: "text/html,text/plain;q=0.9" }),
): Promise<ReadPage> {
  try {
    const raw = await fetcher(url);
    const { title, text } = htmlToReadableText(raw);
    if (!text) return { url, title, text: "", error: "The page returned no readable text." };
    return { url, title, text };
  } catch (e) {
    return { url, title: "", text: "", error: (e as Error).message || "Could not read that page." };
  }
}
