# Progress

## Completed

- Before the loop: pick your work (cookie), `/my` desk and `/feed` of business videos from YouTube channel feeds
  (`src/lib/social.ts`). Step 1 should build on the `earnos_trade` cookie rather than add a second choice.
- Step 1, For you: trade and city asked once on the home page (`ForYou.tsx`), matching tenders above
  "Closing soonest", one press to change. Committed, not pushed.
- Step 2, new since your last visit: visit time kept in the `earnos_visit` cookie (`visit.ts`), new matching
  tenders on the home page and a count on "Opportunities". Committed, not pushed.
- Step 3, save this search: a button on Opportunities and Construction results once words or a category
  are chosen (`SaveSearch.tsx`, shared `alerts-store.ts`). Committed, not pushed.
- Step 4, saved and closing soon: a strip on the home page for saved tenders closing within three days and
  not yet sent in, with the calendar link (`DueSoon.tsx`, shared `saved-store.ts`). Committed, not pushed.
- Step 5, save from any row: a bookmark on every public tender row (`OppCard`), not on owner or Brain
  lists. Committed, not pushed.
- Feed, at the owner's request: ranked by views and age, English (mostly American creators) for everyone,
  every fourth place a Pakistani creator for visitors in Pakistan.

- Step 6, never a dead end: similar open tenders under each tender, next actions on empty search results
  and empty Alerts. Committed, not pushed.

- Step 7, add to home screen: offered from the second visit, once; instructions on iPhone (`install.ts`,
  `InstallHint.tsx`). Committed, not pushed.

- Day book (`/daybook`): sales, expenses, udhaar with WhatsApp reminders, reorder list, day summary. Uses
  the khata and stock lists. Committed, not pushed.
- Monetization steps 1 to 3: `db/monetization.sql` (the owner runs it in Supabase), `plans.ts` with
  `hasAccess`, `/pricing`. Payments closed, nothing locked. Next: Paddle checkout and webhook, after
  Paddle confirms Pakistan payouts and Vercel is on Pro. Committed, not pushed.

- Monetization step 7: `/guides` with a template, FAQ data and three pages (`guides.ts`).

- A page for every business (`/business/[slug]`): daily jobs, its own tracker, day book, tools, tenders,
  videos (`desks.ts`, `Tracker.tsx`); `/my` goes to it. This covers step 12.

- Owner's "My space" (`/earnos/me`), messages between any signed-in people (opt-in listing, blocking), pop-up notices, profile name
  and colour (`box.ts`, `inbox.ts`). Not pushed until the owner says.

- Fields: `/business` lists five fields, `/business/field/[field]` has a section per trade, each with its own
  page (`fields.ts`). Luxury finish (Bodoni Moda headings, thin rules, short menu). Brain finishes written
  tasks itself and retries with the stronger model. Pictures use FLUX.2 klein with a rewritten prompt.
  Not pushed.

- Slideshows on Industries, field, trade and home pages (`slides.ts`, `Slideshow.tsx`) with eight new
  pictures made with FLUX.2; a live dot and rise-on-scroll.

## Next up

- Step 8.
- Done at the owner's request: player without YouTube's control bar (own pause and sound), newsroom video on
  /news, more channels, and /resources (3D models, free pictures, free sites). Committed, not pushed.
- Business news page (`news.ts`, BBC, New York Times, CNBC, Al Jazeera, Dawn and Business Recorder for
  Pakistan) and a full-height video in Quick watch.
- Quick watch: one video per screen with like, save, share and not-for-me; Saved and Channels tabs.
- Feed, at the owner's request: full-screen reel player with next, previous and auto-advance; add, hide and
  remove channels; order learns from what is watched; owner uploads head the feed. Committed, not pushed.
