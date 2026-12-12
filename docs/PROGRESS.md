# Progress log

## 2026-12-11 — online preview
Private repo github.com/hanzlaahamid-sketch/earnos; Vercel project earnos, connected to it; live at https://earnos-sand.vercel.app. Read-only public pages from showcase/hub.db (`npm run snapshot`, then commit and push to refresh). No env vars set, so the private area is locked. NOT done: Supabase. The app uses SQLite on local disk; putting the owner workspace online needs a Postgres port plus file storage. Vercel CLI needs a hostname workaround on this PC (emoji in computer name).

## 2026-12-11 — connectors
/earnos/connectors: Telegram (with photo/video), Discord, WordPress (as draft), generic webhook; keys encrypted with data/connector.key; share links for WhatsApp, X, LinkedIn. Sends only by button or a typed order, never by AI. Not tested against the real services (no accounts/keys). Removed the model-name line from the chat.

## 2026-12-11 — chat interface, blog, website control
/earnos/brain is a chat (Enter sends, Tab accepts predicted text, attach photos/videos, New chat). AI reads slang and Roman Urdu; looks at attached photos (sent to Google); makes drafts from attachments. /blog with drafts. Brain edits home headline/subtitle/announcement, lists/unpublishes posts; delete and publish only by a typed order or button. 60 tests; AI paths live-checked. The chat screen has NOT been checked visually.

## 2026-12-11 — video posts; brain does more
Posts take pictures (8 MB) and video (100 MB or YouTube link), stored in data/uploads (NOT included in npm run backup). Brain: memory, follow-ups from earlier requests, post drafts (publish only by typed order or button), bid drafts (never submitted), status report, settings and theme by request. 58 tests; Gemini live-checked.

## 2026-12-11 — brain acts
Chains of orders (“... and add them ... and write messages”), briefing, save leads to call list, draft messages (never sent), reminders, money entries, daily routines (run by the app while it is running), AI connection check. With an AI, free wording is rewritten into known phrases only; unmatched questions get an answer. Verified live: Lahore dentists -> call list -> 5 drafts -> routine. 53 tests. Not done: 3D model search, place photos, learning from skips.

## 2026-12-10 — the brain (owner)
/earnos/brain: typed instructions -> find_jobs (Freelancer public search), find_leads, find_content (Openverse CC0/public domain, publish by button to /library), tenders, traffic ideas. Works without AI by keyword understanding; AI_PROVIDER=gemini|ollama adds a model that may only choose among those tools. Machine has 6 GB RAM and no GPU. Check Freelancer's API terms before using this beyond personal searches.

## 2026-12-10 — listing cards
Contracts and jobs are painted tickets with days-left on the stub; found businesses and the call queue are truck number plates. Compared against Freelancer and Guru, which use plain rows.

## 2026-12-10 — cards in our own colours
Owner feedback: the previous pass copied the reference. Removed the green palette and strip; kept only the card idea, redrawn as arched truck-panel cards with painted rosettes, coloured by the live sun theme.

## 2026-12-10 — identity and navbar
One navbar for public and private pages: real tender count strip, forest bar, Find/Reach/Track menus of tall cards with original isometric drawings (src/components/Art.tsx, identity.css), after a Dribbble reference the owner chose. Our own logo mark (sun on three steps), Urbanist type.

## 2026-12-10 — worldwide, sun theme, lead finding, calls
Country, city and currency from the browser time zone (override in Settings). Theme follows the real sun (dawn, day, truck-art sunset, night). New sources: World Bank procurement notices per country; OpenStreetMap business search (free server, sometimes full; verified 55 Islamabad restaurants with phones). Find leads, Calls with script and one-tap result. 44 tests.
Not covered: national tender portals other than Pakistan; local job boards.

## 2026-12-10 — contacts, messaging, pictures
Added: private Contacts and a manual message log (opens WhatsApp/email/SMS with the text filled in; the owner sends; Do-not-contact blocks drafting; opt-out recorded from a reply). Pictures in public/images were generated with ChatGPT at 1672x941 and upscaled with ffmpeg to 3840x2160 (not native 4K); replace the files with native 4K renders when available. 38 tests.

## 2026-12-10 — automation, settings, visuals
Added: scheduled checking while the app runs (src/instrumentation.ts); Remotive + Jobicy remote-job feeds (private, credited, max once per 6 h); Settings page; saved searches with new-match flags on Today; icons; pipeline chart; removed the empty Market Pulse and Research pages. 36 tests; live run fetched 150 PPRA, 50 Jobicy, 14 Remotive on a throwaway database.
Pictures: slots ready for public/images/{hero-site,blueprints,desk}.jpg at 3840x2160 (hidden until the files exist). ElevenLabs free daily image limit reached before 4K renders; flow PeEi3rrAmHHdrbhHCFtv has the three prompts set to Seedream 5.5 at 3840x2160.

## 2026-12-10 — 5-day sprint, Day 1
Added: opportunity `type`, `next_action`, `notes`, `verified_at` columns (additive upgrade on start); public pages and counts limited to government tenders so private leads cannot leak; `npm run backup` / `npm run restore`.

Also built the same day (Days 2-4 core): manual lead entry and CSV import; type filter; pipeline stages, next action and follow-up dates; template drafts with exact-text approval and manual 'I sent it'; money ledger (only received is cash); Today page. 33 tests; clicked through on a throwaway database copy.
Not built: automatic sources beyond PPRA, scheduled refresh, saved searches, survey, deployment, AI drafting.

## 2026-12-09 — Milestone 1 (Phase 1 foundation)
Built: Next 16 project; PPRA adapter + saved-fixture tests; SSRF-safe polite fetcher; status/dedupe/100-pt scoring; idempotent refresh job with run history & overlap guard; protected job endpoint; public site (home, opportunities, construction, detail, tools, about, placeholders for Market Pulse/Research); private EarnOS (login, overview, explorer w/ score breakdown, sources/refresh/pause); full Postgres schema + RLS draft.
Decisions: SQLite locally (no credentials/cost); `cacheComponents` disabled; owner-password auth until Supabase exists; dedupe key includes reference no. (real-data collision found); contact email parsed strictly (real-data bug found).
Tests: 22 vitest tests pass; lint, tsc, `next build` clean; live refresh verified against epms.ppra.gov.pk (50 records, 17 construction, idempotent re-run skipped; forged cookie rejected; public pages show no scores).
Owner approvals needed: Supabase project, deployment, any paid service, outreach/sending.

- 2026-12-11: full footer (brand, links, source credits, disclaimer); sign in/out stays visible on phones.

- 2026-12-11: Rozgaar Atlas home hero, SARKARI stamp on tender tickets, truck-art colour moved to the footer, quieter sunset.
- 2026-12-11: light gradients at every hour (no dark mode), scroll-driven motion, ticker, closing-soon rail, browse by city/kind, how-it-works route, saved tenders, calendar file.
- 2026-12-11: dark night theme with Karachi/Shanghai/New York silhouettes. Supabase (earnos-db, via Vercel Marketplace) keeps the online database file and uploads in a private storage bucket; last write wins. Owner still has to add EARNOS_ADMIN_PASSWORD and AI_API_KEY in Vercel.
- 2026-12-11: Sign in with Google (OWNER_EMAIL is the owner, others are visitors); needs GOOGLE_CLIENT_ID. Brain can hide/show home sections, change accent colour and undo. Daily /api/cron on Vercel. Owner runs scripts/send-key.cjs to put the Gemini key online. Vercel AI Gateway was rejected: it needs a card.
- 2026-12-11: Google Cloud project EarnOS (fine-elf-517414-g5): web client ID created and published; GOOGLE_CLIENT_ID and OWNER_EMAIL set on Vercel and in .env.local.
- 2026-12-11: Brain has a chat list sidebar and temporary chats (rows are deleted before anything is saved). Skyline and announcement are hidden on the chat page.
- 2026-12-11: owner wants the Brain page serious: square corners, neutral colours, flat sidebar.
- 2026-12-11: Brain page keeps the website colours (square shapes stay); icons on sign-in/out and chat actions; sign-in page explains owner vs visitor.
- 2026-12-11: faster replies. One AI call instead of two, 4 s retry on a hang, answer shown before the online save runs.
- 2026-12-11: AI requests are hedged across three flash-lite models. When the AI cannot answer, only short obvious orders run; sentences are never keyword-guessed.
- 2026-12-11: Think harder switch (gemini-flash-latest), better answer instructions, Image maker at /earnos/images (Pollinations, from the browser, about 1 per 45 s).
- 2026-12-11: Pollinations refused every request, replaced with AI Horde (free, queued). Gemini image models need a paid plan. Image maker redesigned.
- 2026-12-11: optional fast pictures via Cloudflare Workers AI (CF_ACCOUNT_ID, CF_API_TOKEN, cap 50 a day); owner runs scripts/send-cloudflare.mjs. Not yet tried against Cloudflare. Falls back to AI Horde when unset.
- 2026-12-11: US zone (New York look, black/grey/white, 4K photo from ElevenLabs flux-3-image) for US time zones; preview at /us, back with /us?off=1. US tenders are not collected.
- 2026-12-11: the US zone follows the visitor's IP country (x-vercel-ip-country), so a VPN counts; time zone is the fallback.
- 2026-12-11: owner dropped the separate US site. Night mode is now black, grey and white, with the New York picture behind the home page's main section; /us is gone.
- 2026-12-12: one constant black/white/grey design with soft accents. Removed sun themes and theme menu, Urdu word, lattice, SARKARI stamp, truck-art footer, skylines and the rosette logo (new block mark, src/app/icon.svg).
- 2026-12-12: removed the four map cards; the New York picture is the full home page background; pictures are no longer greyed.
- 2026-12-12: removed the handwriting doodle; colour New York picture (seedream-4.5, 4K) as home background; accents on ticket stubs.
- 2026-12-12: /construction and /real-estate open with a scroll-driven Three.js tour (src/components/three/scene.ts, built from code, no models), a members studio after sign-in, then the tenders.
- 2026-12-12: the owner rejected the code-built 3D as cartoonish. /real-estate is now a standalone single screen (no menu or footer) that scrolls from a 4K exterior into a 4K interior, with sign-in inside; /realestate, /property and /estate lead there. /construction is the plain tender list again, to be designed separately.
- 2026-12-13: business desks (/business, src/lib/trades.ts), six browser-only tools (/tools/[tool]), /market and /earnos/radar (src/lib/radar.ts: counts + Google News RSS + AI suggestions, owner approves), brain knows trades/demand/margin and logs what it cannot do, hourly GitHub Actions wake-up. Google Search grounding is not on the free Gemini key.
- 2026-12-13: fit ranking with reasons (src/lib/fit.ts) on desks, Today and Brain; reminders from khata and stock; source health on the radar page.
- 2026-12-13: Brain answers from live facts (counts, best fits, today's queue without names or numbers); sitemap and robots.
- 2026-12-13: content security and permissions policies, error/not-found/loading pages, manifest, app icon, social card, offline page, privacy and terms, /api/health, structured data.
- 2026-12-13: alerts (browser saved searches) with RSS feed, compare, weekly digest, bid documents checklist, stages and CSV on saved tenders.
- 2026-12-13: Brain answers earnings, who to call and contact lookup locally.
- 2026-12-13: daily weekday backups in Supabase Storage (backups/hub-0..6.db) and owner download at /earnos/backup.
- 2026-12-13: voice agent in Brain (browser speech), voice search, one-tap call/text/WhatsApp/email/directions, /your-data (backup, restore, delete, text size, install), shortcuts, recently viewed, share, read aloud, same-day deadline warning. A PWA cannot act on the phone by itself.
- 2026-12-13: Brain plans toward a monthly goal, practises negotiation, does what-if and job pricing, briefs in the morning, edits memories.
- 2026-12-13: fixed dialling of stored numbers (missing +); audited every private page on a scratch copy.
- 2026-12-13: a visit also starts the hourly round when it is over 75 minutes old, in case GitHub's schedule is late.
- 2026-12-13 (reverted the same day, owner disliked it; restored photo and coloured cards, added picture banners and icons): de-generic design pass (Archivo/Public Sans, ruled indexes instead of stat tiles and card grids, colour only for urgency, no glass or scroll fade-ins, plainer copy, ticker removed).
- 2026-12-13 (later: side menu removed for a top bar, dark again with the picture behind the home page, Brain chats behind a button)
- 2026-12-13 (same day, redesigned: seven stylesheets replaced by one light design in site.css): side menu (drawer on phones) with closing dates, ticker removed, drawn icons only, fewer boxes and colours, calmer Brain page, no amber focus ring.
