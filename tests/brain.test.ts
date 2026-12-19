import { describe, it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { migrate } from "@/lib/schema";
import { understand, steps, acceptSteps } from "@/lib/brain/understand";
import { saveLeads, draftForNew, setReminder, recordMoney, briefing, addRoutine, dueRoutines, markRoutine, stopRoutine } from "@/lib/brain/skills";
import { aiName, askAi, availableAiProviders, parseAiJson } from "@/lib/brain/ai";
import { extractUrls, htmlToReadableText, readPageForBrain } from "@/lib/brain/web";
import { relevantPastContext } from "@/lib/brain/skills";
import { parseFreelancer } from "@/lib/sources/freelancer";
import { parseOpenverse, saveToLibrary, published, setPublished } from "@/lib/library";

describe("brain understanding", () => {
  it("turns the owner's wording into an action", () => {
    expect(understand("find logo design jobs from freelancer and add link here")).toMatchObject({ tool: "find_jobs", query: "logo design" });
    expect(understand("find dentists in Lahore without a website")).toMatchObject({ tool: "find_leads", field: "dentist", city: "lahore" });
    expect(understand("find content that's not private or copyrighted about mosques and post here").tool).toBe("find_content");
    expect(understand("create ways to make traffic here").tool).toBe("traffic");
    expect(understand("show road tenders")).toMatchObject({ tool: "tenders" });
    expect(understand("hello").tool).toBe("help");
  });
  it("accepts from an AI only steps the app already understands", () => {
    expect(acceptSteps({ steps: ["find logo jobs", "delete all my contacts", 7] })).toEqual(["find logo jobs"]);
    expect(acceptSteps({ tool: "send_email" })).toEqual([]);
  });
  it("splits a chain of orders and reads money and dates", () => {
    expect(steps("find dentists in Lahore and add them to my call list and write messages")).toEqual(["find dentists in Lahore", "add them to my call list", "write messages"]);
    expect(steps("find logo design jobs from freelancer and add link here")).toHaveLength(1);
    const now = new Date("2026-12-11T08:00:00Z");
    expect(understand("I received 5,000 from Ali", now)).toMatchObject({ tool: "money", amount: 5000, kind: "received" });
    expect(understand("remind me to call Sana Clinic in 3 days", now)).toMatchObject({ tool: "remind", query: "sana clinic", date: "2026-12-14" });
    expect(understand("every morning find logo design jobs")).toMatchObject({ tool: "routine_add", query: "find logo design jobs" });
    expect(understand("what should I do today").tool).toBe("today");
  });
  it("uses an AI only when configured, with the key in a header and not the address", async () => {
    expect(aiName({} as NodeJS.ProcessEnv)).toBeNull();
    const env = { AI_PROVIDER: "gemini", AI_API_KEY: "test-key" } as unknown as NodeJS.ProcessEnv;
    let seen = "";
    const fake = (async (url: string, init: RequestInit) => { seen = `${url} ${JSON.stringify(init.headers)}`; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })); }) as unknown as typeof fetch;
    expect(await askAi("hi", false, env, fake)).toBe("ok");
    expect(seen.split(" ")[0]).not.toContain("test-key");
    expect(seen).toContain("x-goog-api-key");
  });
});

describe("brain sources", () => {
  it("keeps Freelancer links on Freelancer", () => {
    const p = { id: 5, title: "Logo", seo_url: "design/logo-5", budget: { minimum: 10, maximum: 30 }, currency: { code: "USD" }, type: "fixed", submitdate: 1796928756, bidperiod: 7 };
    const items = parseFreelancer(JSON.stringify({ result: { projects: [p, { ...p, id: 6, seo_url: "https://evil.test" }, { ...p, id: 7, seo_url: "../x" }] } }));
    expect(items.map((i) => i.externalId)).toEqual(["5"]);
    expect(items[0]).toMatchObject({ url: "https://www.freelancer.com/projects/design/logo-5", salary: "USD 10–30" });
  });
  it("accepts only free licences and publishes nothing by itself", () => {
    const r = { title: "A", url: "https://x.test/a.jpg", foreign_landing_url: "https://x.test/a", license: "cc0" };
    const items = parseOpenverse(JSON.stringify({ results: [r, { ...r, url: "https://x.test/b.jpg", license: "by-nc" }] }));
    expect(items).toHaveLength(1);
    const d = new DatabaseSync(":memory:"); migrate(d);
    const [id] = saveToLibrary(d, items); saveToLibrary(d, items);
    expect(published(d)).toHaveLength(0);
    setPublished(d, id, true);
    expect(published(d)).toHaveLength(1);
  });
});

describe("job relevance", () => {
  it("drops jobs that do not mention the words asked for", () => {
    const job = (id: number, title: string, preview_description: string) => ({ id, title, preview_description, seo_url: "x/" + id });
    const json = JSON.stringify({ result: { projects: [job(1, "Logo for a club", "design wanted"), job(2, "Shower handles", "product engineering")] } });
    expect(parseFreelancer(json, "logo design").map((i) => i.externalId)).toEqual(["1"]);
  });
});

describe("brain actions on your records", () => {
  it("saves found leads once, drafts without sending, reminds, records money and briefs", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    const found = [{ id: "node/1", name: "Sana Clinic", phone: "03001234567", website: null, email: null, address: null, url: "https://www.openstreetmap.org/node/1" }];
    expect(saveLeads(d, found, "clinic", "Lahore", "92")).toEqual({ added: 1, skipped: 0 });
    expect(saveLeads(d, found, "clinic", "Lahore", "92")).toEqual({ added: 0, skipped: 1 });
    expect(draftForNew(d, "", "websites")).toHaveLength(1);
    expect(draftForNew(d, "", "websites")).toHaveLength(0);
    expect(d.prepare("SELECT status, body FROM messages").get()).toMatchObject({ status: "draft" });
    expect(String(d.prepare("SELECT body FROM messages").get()!.body)).toContain("[your name]");
    expect(setReminder(d, "sana", "2026-12-11")).toMatchObject({ ok: true, name: "Sana Clinic" });
    expect(setReminder(d, "nobody", "2026-12-11").ok).toBe(false);
    recordMoney(d, "received", 5000, "PKR", "from Sana", "2026-12-11");
    const text = briefing(d, new Date("2026-12-11T08:00:00Z")).map((l) => l.text).join(" ");
    expect(text).toContain("Follow up with Sana Clinic");
    expect(text).toContain("written but not sent");
    expect(text).toContain("PKR 5,000");
  });
  it("runs a routine once a day and can stop it", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    const id = addRoutine(d, "find logo jobs");
    expect(dueRoutines(d, "2026-12-11")).toHaveLength(1);
    markRoutine(d, id, "2026-12-11");
    expect(dueRoutines(d, "2026-12-11")).toHaveLength(0);
    expect(dueRoutines(d, "2026-12-12")).toHaveLength(1);
    expect(stopRoutine(d, id)).toBe(true);
  });
});

describe("busy AI model", () => {
  it("moves to the other model when one is busy or hangs", async () => {
    const env = { AI_PROVIDER: "gemini", AI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv;
    const asked: string[] = [];
    const fake = (async (url: string) => { asked.push(url); return asked.length === 1 ? new Response("", { status: 503 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })); }) as unknown as typeof fetch;
    expect(await askAi("hi", false, env, fake)).toBe("ok");
    expect(asked[1]).not.toBe(asked[0]);
    let calls = 0;
    const hangs = (async () => { if (++calls === 1) throw new DOMException("slow", "TimeoutError"); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })); }) as unknown as typeof fetch;
    expect(await askAi("hi", false, env, hangs)).toBe("ok");
  });
});

import { kindOf, videoLink, saveUpload } from "@/lib/uploads";
import { addPost, listPosts, approvePost } from "@/lib/library";
import { remember, memories, forget } from "@/lib/brain/skills";
describe("videos, drafts and memory", () => {
  it("trusts file contents, not names, and accepts only playable video links", () => {
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom0000")]);
    expect(kindOf(mp4)).toBe("mp4");
    expect(kindOf(Buffer.from("<script>alert(1)</script>"))).toBeNull();
    expect(() => saveUpload(mp4, "picture")).toThrow(/not a JPG/);
    expect(videoLink("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(() => videoLink("https://evil.test/page")).toThrow();
    expect(() => videoLink("javascript:alert(1)")).toThrow();
  });
  it("hides drafts from visitors until published, and remembers facts", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    const id = addPost(d, { title: "Draft one", body: "x", draft: true });
    expect(listPosts(d)).toHaveLength(0);
    expect(listPosts(d, true)).toHaveLength(1);
    approvePost(d, id);
    expect(listPosts(d)).toHaveLength(1);
    expect(understand("remember that I charge 5000 per logo")).toMatchObject({ tool: "remember", query: "I charge 5000 per logo" });
    expect(understand("remind me to call Ali").tool).toBe("remind");
    expect(understand("write a post about my logo service").tool).toBe("write_post");
    const m = remember(d, "I design logos");
    expect(memories(d)[0].fact).toBe("I design logos");
    expect(forget(d, m)).toBe(true);
  });
});

import { statusReport, jobsToBid } from "@/lib/brain/skills";
describe("brain can check, bid and customise", () => {
  it("reads those orders", () => {
    expect(understand("check everything").tool).toBe("status");
    expect(understand("check ai").tool).toBe("check_ai");
    expect(understand("write bids for those jobs")).toMatchObject({ tool: "bid", query: "" });
    expect(understand("write a bid for the logo job")).toMatchObject({ tool: "bid", query: "logo" });
    expect(understand("use dark mode")).toMatchObject({ tool: "theme", query: "night" });
    expect(understand("I offer logo design")).toMatchObject({ tool: "set", query: "offer", city: "logo design" });
    expect(understand("turn off automatic checking")).toMatchObject({ tool: "set", query: "autoRefresh", city: "off" });
    expect(understand("publish draft").tool).toBe("publish_post");
  });
  it("never lets an AI publish, and reports from real records", () => {
    expect(acceptSteps({ steps: ["publish post 1", "check everything"] })).toEqual(["check everything"]);
    const d = new DatabaseSync(":memory:"); migrate(d);
    expect(statusReport(d).join(" ")).toContain("Open jobs: 0");
    expect(jobsToBid(d, "logo", [])).toEqual([]);
  });
});

import { getPost, hidePost } from "@/lib/library";
import { getSite, setSite } from "@/lib/settings";
describe("website management and blog", () => {
  it("reads website orders and never lets an AI publish or delete", () => {
    expect(understand("change headline to Find real work")).toMatchObject({ tool: "site", query: "title", city: "Find real work" });
    expect(understand("set announcement to Eid offer is on")).toMatchObject({ tool: "site", query: "announcement" });
    expect(understand("write a blog about winning your first client").tool).toBe("write_blog");
    expect(understand("delete post 3")).toMatchObject({ tool: "delete_post", id: 3 });
    expect(acceptSteps({ steps: ["delete post 1", "publish draft", "show my posts"] })).toEqual(["show my posts"]);
  });
  it("keeps articles apart from posts and hides drafts", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    const id = addPost(d, { title: "Article", body: "x", kind: "blog" });
    addPost(d, { title: "Photo", body: "y" });
    expect(listPosts(d, false, "blog")).toHaveLength(1);
    expect(listPosts(d, false, "post")).toHaveLength(1);
    hidePost(d, id);
    expect(getPost(d, id)).toBeUndefined();
    expect(getPost(d, id, true)!.title).toBe("Article");
    setSite(d, "title", "Hello");
    expect(getSite(d)).toMatchObject({ title: "Hello", announcement: "" });
  });
});

import { problems } from "@/lib/brain/about";
describe("website review", () => {
  it("is asked for in plain words and reports real gaps", () => {
    expect(understand("can you tell me all the features and defects").tool).toBe("review");
    expect(understand("how can we improve the website").tool).toBe("review");
    expect(understand("write a blog about new features").tool).toBe("write_blog");
    const d = new DatabaseSync(":memory:"); migrate(d);
    const found = problems(d, false).join(" ");
    expect(found).toContain("No AI is connected");
    expect(found).toContain("name is not set");
  });
});

describe("upload requests", () => {
  it("tells apart finding free pictures from attaching your own", () => {
    expect(understand("upload photos of minarets here")).toMatchObject({ tool: "find_content", query: "minarets" });
    expect(understand("can you upload a video")).toMatchObject({ tool: "upload", query: "video" });
    expect(understand("can you the AI if i ask you to upload a video can you do it").tool).toBe("upload");
    expect(understand("upload a photo").tool).toBe("upload");
  });
});

import { saveConnector, send, checkConfig, connected } from "@/lib/connectors";
describe("connectors", () => {
  const k = Buffer.alloc(32, 7);
  it("stores keys encrypted and sends only to the chosen service", async () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    const url = "https://discord.com/api/webhooks/123/abc-secret";
    saveConnector(d, "discord", { url }, k);
    expect(String(d.prepare("SELECT config FROM connectors").get()!.config)).not.toContain("secret");
    expect(connected(d)).toEqual(["discord"]);
    let seen = "", body = "";
    const fake = (async (u: string, init: RequestInit) => { seen = u; body = String(init.body); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    await send(d, "discord", { title: "Hi", body: "@everyone", image: null, video: null }, { fetchImpl: fake, key: k, skipDns: true });
    expect(seen).toBe(url);
    expect(body).toContain('"parse":[]');
    const refuse = (async () => new Response("", { status: 401 })) as unknown as typeof fetch;
    await expect(send(d, "discord", { title: "x", body: null, image: null, video: null }, { fetchImpl: refuse, key: k, skipDns: true })).rejects.not.toThrow(/secret/);
  });
  it("refuses wrong or unsafe addresses and never lets an AI send", () => {
    expect(() => checkConfig("discord", { url: "https://evil.test/x" })).toThrow();
    expect(() => checkConfig("webhook", { url: "http://localhost/x" })).toThrow();
    expect(understand("share latest post to telegram")).toMatchObject({ tool: "share", query: "telegram" });
    expect(acceptSteps({ steps: ["share post 1 to discord", "show connectors"] })).toEqual(["show connectors"]);
  });
});

import { sessionSecret } from "@/lib/secret";
import { cloudOn } from "@/lib/cloud";
describe("online settings", () => {
  it("derives a sign-in secret from the database secret and stays offline on the owner's computer", () => {
    expect(sessionSecret({ SUPABASE_JWT_SECRET: "abc" } as unknown as NodeJS.ProcessEnv)).toHaveLength(64);
    expect(sessionSecret({} as NodeJS.ProcessEnv)).toBe("");
    expect(cloudOn()).toBe(false);
    expect(aiName({ AI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv)).toBe("Gemini");
  });
});

import { verifyGoogle } from "@/lib/google";
describe("google sign-in", () => {
  const token = { aud: "app", iss: "https://accounts.google.com", email: "Me@Example.test", email_verified: "true", exp: String(Date.now() / 1000 + 600) };
  const google = (body: object, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  it("accepts only a verified token made for this app", async () => {
    expect(await verifyGoogle("t", "app", google(token))).toBe("me@example.test");
    expect(await verifyGoogle("t", "app", google({ ...token, aud: "someone-else" }))).toBeNull();
    expect(await verifyGoogle("t", "app", google({ ...token, email_verified: "false" }))).toBeNull();
    expect(await verifyGoogle("t", "app", google({ ...token, exp: "1" }))).toBeNull();
    expect(await verifyGoogle("t", "app", google(token, 400))).toBeNull();
    expect(await verifyGoogle("t", "", google(token))).toBeNull();
  });
});
describe("website orders", () => {
  it("reads section, colour and undo orders without an AI", () => {
    expect(understand("hide the cities section")).toMatchObject({ tool: "site", query: "hide", city: "cities" });
    expect(understand("change accent colour to green")).toMatchObject({ tool: "site", query: "accent", city: "green" });
    expect(understand("undo website change")).toMatchObject({ tool: "site", query: "undo" });
    expect(understand("hide post 3").tool).toBe("unpublish_post");
  });
});

import { plainOrder } from "@/lib/brain/understand";
describe("never guessing", () => {
  const sentence = "keep this in mind this is the owner account type i am logged into and i am your developer your demo name is brain and i am hanzla";
  it("reads a note about the owner as something to remember, not a business search", () => {
    expect(understand(sentence).tool).toBe("remember");
    expect(understand("this is the owner account i am logged in to").tool).toBe("help");
    expect(understand("dentists in Lahore").tool).toBe("find_leads");
  });
  it("acts without the AI only on short, obvious orders", () => {
    expect(plainOrder("find logo design jobs")).toBe(true);
    expect(plainOrder("how do i get my first client in karachi")).toBe(false);
    expect(plainOrder("i think my account has a problem")).toBe(false);
  });
  it("asks a second model when the first one hangs", async () => {
    const env = { AI_PROVIDER: "gemini", AI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv;
    let calls = 0;
    const fake = ((_: string, init: RequestInit) => ++calls === 1
      ? new Promise<Response>((_, no) => init.signal!.addEventListener("abort", () => no(new Error("aborted"))))
      : Promise.resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })))) as unknown as typeof fetch;
    expect(await askAi("hi", false, env, fake)).toBe("ok");
    expect(calls).toBe(2);
  }, 10_000);
});

describe("picture orders", () => {
  it("tells making a new picture apart from finding one", () => {
    expect(understand("draw a painted truck art flower")).toMatchObject({ tool: "image", query: "a painted truck art flower" });
    expect(understand("generate an image of a blue door")).toMatchObject({ tool: "image", query: "a blue door" });
    expect(understand("find free pictures of mosques").tool).toBe("find_content");
  });
});

import { makePicture, fastPictures } from "@/lib/cloudflare-image";
describe("fast pictures", () => {
  const env = { CF_ACCOUNT_ID: "a".repeat(32), CF_API_TOKEN: "test" } as unknown as NodeJS.ProcessEnv;
  const answer = (status: number, body: object) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  it("is off until both settings exist, and explains refusals", async () => {
    expect(fastPictures({} as NodeJS.ProcessEnv)).toBe(false);
    expect(fastPictures(env)).toBe(true);
    expect(await makePicture("a door", env, answer(200, { result: { image: "abc" } }))).toBe("abc");
    await expect(makePicture("a door", env, answer(429, {}))).rejects.toThrow("used up");
    await expect(makePicture("a door", { ...env, CF_ACCOUNT_ID: "../x" }, answer(200, {}))).rejects.toThrow("32");
  });
});

describe("casual English", () => {
  it("understands casual ways of asking", () => {
    expect(understand("yo gimme logo design gigs").tool).toBe("find_jobs");
    expect(understand("howdy, round me up some dentists in Austin").tool).toBe("find_leads");
  });
});

describe("questions about the owner's records", () => {
  it("are read without an AI", () => {
    expect(understand("how much did i earn this month")).toMatchObject({ tool: "earnings", query: "month" });
    expect(understand("who should i call today").tool).toBe("whom");
    expect(understand("find contact ali")).toMatchObject({ tool: "contact", query: "ali" });
    expect(understand("what is sana clinic's number")).toMatchObject({ tool: "contact", query: "sana clinic" });
  });
});

describe("upgraded AI engine", () => {
  it("extracts JSON even when wrapped in fences or prose", () => {
    expect(parseAiJson('```json\n{"steps":[],"answer":"hello"}\n```')).toEqual({ steps: [], answer: "hello" });
    expect(parseAiJson('Sure! {"say":"hi","commands":["sold 500 to Ali"]} done')).toEqual({ say: "hi", commands: ["sold 500 to Ali"] });
    expect(() => parseAiJson("no json here")).toThrow();
  });

  it("strips thought parts and sends systemInstruction + multi-turn history to Gemini", async () => {
    const env = { AI_PROVIDER: "gemini", AI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv;
    let sentBody = "";
    const fake = (async (_: string, init: RequestInit) => {
      sentBody = String(init.body);
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [
              { text: "internal reasoning", thought: true },
              { text: "Final crisp answer" },
            ],
          },
        }],
      }));
    }) as unknown as typeof fetch;
    const out = await askAi("follow up", false, env, fake, [], false, {
      system: "You are Brain.",
      history: [{ role: "user", text: "first" }, { role: "assistant", text: "reply" }],
    });
    expect(out).toBe("Final crisp answer");
    const parsed = JSON.parse(sentBody);
    expect(parsed.systemInstruction.parts[0].text).toBe("You are Brain.");
    expect(parsed.contents).toHaveLength(3);
    expect(parsed.contents[1].role).toBe("model");
  });

  it("falls back to Cloudflare Workers AI when Gemini fails and CF keys exist", async () => {
    const env = {
      AI_PROVIDER: "gemini",
      AI_API_KEY: "k",
      CF_ACCOUNT_ID: "a".repeat(32),
      CF_API_TOKEN: "cf-tok",
    } as unknown as NodeJS.ProcessEnv;
    const seenUrls: string[] = [];
    const fake = (async (url: string) => {
      seenUrls.push(url);
      if (url.includes("generativelanguage.googleapis.com")) return new Response("busy", { status: 503 });
      return new Response(JSON.stringify({ result: { response: "Backup answer" } }));
    }) as unknown as typeof fetch;
    expect(await askAi("hi", false, env, fake)).toBe("Backup answer");
    expect(seenUrls.some((u) => u.includes("api.cloudflare.com/client/v4/accounts/") && u.includes("@cf/meta/llama-3.3-70b-instruct-fp8-fast"))).toBe(true);
  });

  it("supports OpenAI-compatible providers", async () => {
    const env = { AI_PROVIDER: "openai", AI_API_KEY: "sk-test", AI_MODEL: "gpt-4.1", AI_BASE_URL: "https://example.test/v1" } as unknown as NodeJS.ProcessEnv;
    let seenUrl = "";
    let seenAuth = "";
    const fake = (async (url: string, init: RequestInit) => {
      seenUrl = url;
      seenAuth = String((init.headers as Record<string, string>).authorization ?? "");
      return new Response(JSON.stringify({ choices: [{ message: { content: "OpenAI ok" } }] }));
    }) as unknown as typeof fetch;
    expect(aiName(env)).toBe("gpt-4.1");
    expect(await askAi("hi", true, env, fake)).toBe("OpenAI ok");
    expect(seenUrl).toBe("https://example.test/v1/chat/completions");
    expect(seenAuth).toBe("Bearer sk-test");
  });

  it("rotates across free-tier backups (Groq -> OpenRouter) and strips <think> tags", async () => {
    const env = {
      AI_PROVIDER: "gemini",
      AI_API_KEY: "gem-k",
      GROQ_API_KEY: "groq-k",
      OPENROUTER_API_KEY: "or-k",
    } as unknown as NodeJS.ProcessEnv;
    expect(availableAiProviders(env)).toEqual(["Gemini", "Groq", "OpenRouter"]);
    const seen: string[] = [];
    const fake = (async (url: string) => {
      seen.push(url);
      if (url.includes("generativelanguage.googleapis.com")) return new Response("rate limited", { status: 429 });
      if (url.includes("api.groq.com")) return new Response("busy", { status: 503 });
      return new Response(JSON.stringify({ choices: [{ message: { content: "<think>hidden</think>Clean R1 answer" } }] }));
    }) as unknown as typeof fetch;
    expect(await askAi("plan my week", false, env, fake)).toBe("Clean R1 answer");
    expect(seen.some((u) => u.includes("api.groq.com"))).toBe(true);
    expect(seen.some((u) => u.includes("openrouter.ai"))).toBe(true);
  });
});

describe("safe URL reading and past-context recall", () => {
  it("extracts clean URLs and strips scripts/styles from HTML", async () => {
    expect(extractUrls("Check https://example.com/tender/1, and (https://example.com/tender/1).")).toEqual(["https://example.com/tender/1"]);
    expect(extractUrls("Ignore ftp://example.com and javascript:alert(1)")).toEqual([]);
    const parsed = htmlToReadableText("<html><head><title>Road Tender</title><script>bad()</script></head><body><nav>menu</nav><main><h1>Build road</h1><p>Deadline Friday.</p></main></body></html>");
    expect(parsed.title).toBe("Road Tender");
    expect(parsed.text).toContain("Deadline Friday");
    expect(parsed.text).not.toContain("bad()");
    expect(parsed.text).not.toContain("menu");
    const page = await readPageForBrain("https://example.com/t", async () => "<html><title>T</title><body><main>Solar bid</main></body></html>");
    expect(page).toMatchObject({ title: "T", text: "Solar bid" });
    const bad = await readPageForBrain("https://example.com/bad", async () => { throw new Error("Redirect refused"); });
    expect(bad.error).toContain("Redirect refused");
  });

  it("recalls relevant past chats (phones redacted) and matching open listings", () => {
    const d = new DatabaseSync(":memory:"); migrate(d);
    d.prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,?,?,?)").run("2026-12-01", "how to price solar tender", "chat", JSON.stringify({ text: "Add 15% margin and call 03001234567" }), 1);
    d.prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,?,?,?)").run("2026-12-02", "solar money entry", "money", JSON.stringify({ text: "PKR 99999" }), 2);
    d.prepare("INSERT INTO brain_log(at,command,tool,reply,chat_id) VALUES(?,?,?,?,?)").run("2026-12-03", "solar current chat", "chat", JSON.stringify({ text: "already here" }), 99);
    d.prepare("INSERT INTO opportunities(source_id,external_id,canonical_url,title,type,status,closes_at) VALUES('ppra','1','https://x.test/1','Solar panels for school','government_tender','active','2026-12-30')").run();
    const got = relevantPastContext(d, "help me bid on solar school tender", 99);
    expect(got.past).toHaveLength(1);
    expect(got.past[0]).toContain("[number]");
    expect(got.past[0]).not.toContain("03001234567");
    expect(got.past[0]).not.toContain("PKR 99999");
    expect(got.opps.map((o) => o.title)).toEqual(["Solar panels for school"]);
  });
});
