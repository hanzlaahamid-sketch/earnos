# Plan

Status: WAITING FOR APPROVAL. Do not start the loop until the owner has agreed to this plan.

## Goal

People who visit EarnOS come back. A visitor should get something on the second visit that the first
did not give them: what is new for their work, what is about to close, and what they saved.

The whole website should feel equally well made while doing this. The Brain page is fine for now and
its interface is left alone.

## What exists already

Saved tenders (`/saved`), saved searches with a "new" count (`/alerts`), a weekly list (`/digest`),
RSS (`/feed.xml`), calendar files, and offline support. They are easy to miss and nothing brings a
visitor to them.

## Rules for every step

- No accounts, payments or new paid services. What is remembered about a visitor stays in their browser.
- No downloads of files or new packages. If a step needs one, leave it and note it in PROGRESS.md.
- Do not change the Brain interface (`Composer.tsx`, `/earnos/brain`, the chat styles).
- One stylesheet, `src/app/site.css`. No override sheets. Dark black, white and grey, top navbar.
- Commit, but do not push: pushing to `main` publishes the site. The owner pushes.

## Steps

1. **For you.** On the home page, let a visitor pick their trade and city once (browser only). Show the
   open tenders that match, above "Closing soonest". One press to change or clear it.
2. **New since your last visit.** Remember when the visitor was last here. Show how many matching
   tenders arrived since, on the home page and as a small count on "Opportunities" in the navbar.
3. **Save this search, where the search is.** A button on the Opportunities and Construction results
   that saves the current words and category to `/alerts`, and says where to find it.
4. **Saved tenders that are about to close.** A quiet strip on the home page for saved tenders closing
   within three days, with the calendar button.
5. **Save from any row.** A save button on each row of the tender list, not only on the tender's page.
6. **Never a dead end.** Empty Saved, Alerts and search results each offer one useful next action.
   A tender page ends with similar open tenders.
7. **Install on the phone.** After the second visit, offer "Add to home screen" once. Dismissing it
   keeps it gone.
8. **The rest of the site matches.** Tender page, Saved, Alerts, Digest, Tools pages, Posts, Blog,
   About, Privacy, Terms and Sign in: check each at desktop and phone width and fix what looks unfinished.
9. **Check the whole journey.** Walk through first visit, second visit and saved-tender reminder on a
   phone width, fix what breaks, and add tests for the "new" and "matching" rules.

## Needs the owner (the loop skips these)

- **Counting return visits.** Without this we cannot tell whether any of the above works. The simplest
  way is Vercel Web Analytics: the owner switches it on in the Vercel dashboard and approves adding its
  package.
- **Reminders by email or WhatsApp.** Needs a sending service, its key, and visitors' consent.
- **New home picture** (New York towers from below at night). Waiting for the owner's yes to download it.

## Definition of done

- Steps 1 to 9 are completed and listed in PROGRESS.md.
- `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` all pass.
- Each step has its own commit.
- A returning visitor with a saved trade sees matching and new tenders on the home page without typing.
- Nothing personal about a visitor is sent to the server or stored there.
