# Opportunity Hub + EarnOS Intelligence Engine

Public, source-linked opportunity site (Opportunity Hub) and a private owner workspace (EarnOS, `/earnos`).
Stack: Next.js 16 (App Router) · TypeScript · local SQLite store for now (`node:sqlite`), Supabase Postgres schema prepared · Vitest.

## Run
```bash
npm install
cp .env.example .env.local   # set EARNOS_ADMIN_PASSWORD, EARNOS_SESSION_SECRET (>=32 chars), JOB_SECRET
npm run dev                  # http://localhost:3000
npm test && npm run typecheck && npm run lint && npm run build
```
First data: sign in at `/earnos/login` → **Sources** → *Refresh from PPRA now*, or
`curl -X POST -H "Authorization: Bearer $JOB_SECRET" http://localhost:3000/api/jobs/refresh`.
If the password/secret are unset, `/earnos` stays locked (fail-closed).

## Try it without setup
`npm run build && npm run demo` runs the app at http://localhost:3217 on a copy of your data. The demo password is in `data/demo/login.txt`. Add `-- --keep` to reopen the last copy.

## Backup and restore
Data lives in `data/hub.db` (or `HUB_DB_PATH`) and survives restarts.
```bash
npm run backup                              # safe while the app is running; writes backups/hub-<timestamp>.db
npm run restore -- backups/<file>.db        # STOP the app first; the replaced data is saved to backups/ too
```
`backups/` is git-ignored and holds private data. Copy it off this computer now and then.

## Daily use (private `/earnos`)
**Today** shows what is due. **Add leads** takes one lead or a CSV. Open a record to set its stage and follow-up, write a draft, approve it, send it yourself and press *I sent it*. Record money on the record or under **Money**; only *Received* is cash. The app never sends anything.

## Countries, leads and calls
The app reads your country from the browser time zone (change it in Settings). **Find leads** searches OpenStreetMap by field and city; the free server is often busy, so try again if it says so. **Calls** shows who to ring next with a short script. Tenders: PPRA for Pakistan, World Bank notices for other countries it finances; many countries (for example the UK and US) have none there.

## Contacts and messages
**Contacts** keeps people and a message history. Write a draft, press *Open in WhatsApp/Email*, send it from your own app, then press *I sent it*. Record replies by hand; ticking *asked me to stop* blocks further drafts. The app never sends anything.

## Automatic checking
While the app is running it reads PPRA, Remotive and Jobicy (first check about 20 s after start, then every 6 h by default). Change or switch off under **Settings**. Job feeds are private to the owner and credited to their source.

## Environments
- **Development:** local SQLite at `data/hub.db` (git-ignored), manual refresh.
- **Preview / Production:** *not set up.* Needs approval + a Supabase project (apply `supabase/migrations/0001_init.sql` after review) and a repository layer replacing `src/lib/db.ts`. SQLite is not suitable for serverless hosting.

## Layout
`src/lib/sources/ppra.ts` adapter · `src/lib/security/*` SSRF allowlist + polite fetcher · `src/lib/pipeline/*` status, dedupe, scoring · `src/lib/refresh.ts` job (locking, idempotent, run history) · `src/lib/approvals.ts` approval binding · `tests/` (fixture is a real captured PPRA page).

## Known limitations (honest list)
- Tender data comes from PPRA only (3 pages of 50 by default, up to 10). Remote jobs come from Remotive and Jobicy; many may not accept applicants from Pakistan, so check each listing.
- PPRA has no documented API; parser depends on HTML layout and the closing-time timezone is *assumed* PKT. Detail enrichment is limited to 12 construction records per run.
- "Open per source" = source says Published + closing time in future; amended/awarded detection depends on the source's status text, which we have only seen as "Published".
- Estimated cost is usually unpublished; economics scoring is therefore 0 for most records. Owner profile (registrations, value range) is hard-coded in `scoring.ts` and unconfigured, so eligibility is always "unresolved".
- **Not built yet:** surveys and reports, email alerts, community, AI drafting, data export/deletion screens, rate limiting on public routes.
- Login uses a single owner password + signed cookie with in-memory throttling (single instance only); intended to be replaced by Supabase Auth.
- The Supabase migration has not been executed anywhere.
