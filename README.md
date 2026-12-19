# Haarmony Labs CRM

Our own CRM: leads, follow-ups, ad results, projects and payments. Next.js + Supabase. Two logins only.

## Try it now (invented data, no login)
```
cd D:\agency\crm
npm run demo
```
Open http://localhost:3001. Changes disappear when you stop it. Use this mode for screenshots.

## What is in it
- **Today**: new leads to contact, follow-ups due, open leads with no reminder, payments due, last 7 days for the weekly review.
- **Leads**: board with 7 stages (drag a card or use its menu), search, notes, history, WhatsApp button with the first message filled in, delete on request.
- **Import from Meta**: upload the CSV from Leads Center. Duplicates and test leads are skipped. Ads are matched by name.
- **Ads**: spend per day against leads, qualified leads, sales and money received, for each ad.
- **Projects**: stage, due date, payments. The plan is set from the price (50/50 website, 40/40/20 with a CRM).
- **Money**: what is in hand, money in and out per month, every expense, monthly budgets. Client payments come in from Projects by themselves. Log Meta top-ups here; the daily spend on Ads does not change the balance.
- **Files**: logos, posters, templates, documents, client files and receipts, up to 50 MB each, in a private Supabase bucket called `agency`. Files can be tied to a project.
- **Website enquiries**: `POST /api/intake/website`, contract in `../website/docs/crm-enquiry-api.md`.

## Go live
1. **Supabase**: make an account for the business at supabase.com, then a new project. Ours is in Ireland (eu-west-1), so the host should run there too (`vercel.json` is set to Dublin). Save the database password in your password manager.
2. **Tables**: SQL Editor > New query > run the files in `supabase/migrations/` in order (0001, 0002, 0003). Do not run `demo-seed.sql`.
3. **Logins**: `npm run login -- someone@example.com "Full Name"` creates a login, or gives an existing one a new password. The password is written to `.env.first-logins.txt`: move it to a password manager, then delete that file. The email must also be in `MEMBERS`. In the Supabase Authentication settings, turn off new sign-ups.
4. **Settings**: copy `.env.example` to `.env.local` and fill it in. It says where each value is. Make `INTAKE_TOKEN` with your password manager (40 random characters).
5. **Check on this PC**: `npm run dev`, open http://localhost:3001 and log in.
6. **Host it**, add the same settings there, and connect crm.haarmonylabs.com.
7. **Website**: in Cloudflare Pages set `CRM_ENDPOINT` = `https://crm.haarmonylabs.com/api/intake/website` and `CRM_TOKEN` = the same value as `INTAKE_TOKEN`. Send one test enquiry from the site.

Hosting note: Vercel's free Hobby plan is for non-commercial use only, and this is a business tool. Use Vercel Pro, or a host whose free plan allows business use.

Supabase's free plan pauses a project after a week with no activity (restart it from the dashboard) and has no automatic backups. Keep your own copy of every important file as well. Export the leads, projects and payments tables once a week from the Table Editor until you move to a paid plan.

## Rules
- No passwords in the CRM, not even in notes.
- Never commit or share `.env.local`.
- Screenshots come from demo mode only.
- When someone asks us to remove their details, open the lead and use Delete this lead. Leads with no activity for 12 months show on Today for deletion, as the privacy page promises.

## For whoever changes the code
- `src/lib/db.ts` is the only way to the database. Row level security is on with no policies, so Supabase's public API cannot read the tables.
- Every page and every action must call `requireUser()`.
- New tables or columns: add a new numbered file in `supabase/migrations/` and list it in `db.ts` for demo mode.
- Saved files: the browser sends them straight to storage with a one-time link (`startUpload`, then `finishUpload` in `actions.ts`), so Vercel's request size limit does not matter. `private.members` in the database decides who can open them; `npm run login` adds people to it.
- `0003_storage.sql` is for Supabase only. Demo mode keeps files in memory (`src/lib/storage.ts`).
- Look: `globals.css` has the colours and shared styles. `Hero`, `Head`, `Avatar` and `Empty` are in `components/ui.tsx`. The logo lines are `public/mark-lines.webp`. Chart colours `--color-in` and `--color-out` were checked for colour-blind readers.
- Checks: `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Change log
- 2026-12-19: **Guide** page (`/guide`): Meta setup, daily lead import, follow-up, stages, ad costs, problems. Import page now points to Instant forms, because the Leads Center file can leave out answers. Automatic Meta leads (webhook) are not built.
- 2026-12-19: **Change password** page (in the side menu, or the key icon on phones). Asks for the current password, refuses numbers-only passwords, logs out other devices.
- 2026-12-19: `npm run login -- email --choose` lets a partner type their own password. Phone numbers are refused, because ours are printed on the website.
- 2026-12-19: **Live at https://haarmonylabs-crm.vercel.app** (user deployed it). Both logins and all main pages tested there. haarmonylabs.com form tested end to end with one fake lead, then removed. Website secrets CRM_ENDPOINT and CRM_TOKEN are set; change CRM_ENDPOINT when crm.haarmonylabs.com works.
- 2026-12-19: **New design** on every screen and the login page (user said v1 looked plain). New **Money** and **Files** sections, migrations 0002 and 0003 applied to the real database. Loaded our ledger (balance ₹240), 4 logos, 4 posters and 9 templates. Tested: adding and removing an expense, budgets, upload, download, rename, delete, phone layout, and that strangers cannot open files.
- 2026-12-19: Both partner logins created with the new `npm run login` script; publishable key and `MEMBERS` filled. Tested in a browser against the real database: wrong password refused, both logins, all 7 main pages, log out. Names in `MEMBERS` must match `OWNERS` in `src/lib/const.ts`. User chose Vercel for hosting. Still to do: change the database password, turn off sign-ups, host.
- 2026-12-19: Connected to the business Supabase project `valygtesefbbbsqkgxzv` (region eu-west-1, Ireland). Tables created, website intake tested with one fake lead, then removed. Settings are in `.env.local`. Go live steps 1 and 2 are done. Still empty there: the publishable key and the two member emails.
- 2026-12-19: Version 1 built and tested in demo mode (tests, build, browser click-through on computer and phone sizes). Not connected to Supabase yet.
