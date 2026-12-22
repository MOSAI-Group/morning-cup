# Morning Cup — Build plan

Dec 21, 2026 · @Drew

## Summary

One app replaces both the Framer marketing site (morningcup.framer.website) and the Replit “Submit Your Info” app (info.morningcupnetworking.com). It runs on Cloudflare, keeps its data and sign-ins in Supabase, and sends email through Brevo.

The app has four parts:

- **Public site:** homepage, Guidelines, member directory, member profiles, contact.
- **Join flow:** a new member builds a listing that waits for admin approval.
- **Member portal:** edit your listing, send and track referrals, report Won amounts.
- **Admin portal:** approvals, the quarterly review, referral history, site content, and a super-admin page that only Drew sees.

Every screen already exists as a design canvas (see Pages and routes). **Using this doc with Claude Code:** put it in the repo as `docs/BUILD_PLAN.md` (Share › Export › Markdown), point Claude Code at it and the canvas links, and build in the order under Build order. Each phase ends with something you can click through.

## What Drew sets up before the build

These are the accounts, exports and answers the build needs. Keys and passwords go into the project’s environment settings, never into a chat, a doc or the repo.

**Accounts**

- [ ] GitHub: create a private, empty repo (for example `morning-cup`) and connect it to Claude Code.
- [ ] Supabase: create a project in a US East region. Save the Project URL, the publishable (anon) key and the secret (service role) key in a password manager.
- [ ] Brevo: create the account, then add and verify the domain morningcupnetworking.com (it gives you SPF, DKIM and DMARC records for DNS). Add the sender hello@morningcupnetworking.com. Create an API key and SMTP credentials.
- [ ] Cloudflare: create the account and add morningcupnetworking.com to it, or tell me where the domain’s DNS lives today. Connect the GitHub repo so pushes deploy.

**Data and files**

- [ ] Export the Members collection from Framer CMS as CSV, including image URLs. Framer is the only source of member data; the Replit app kept none.
- [ ] Satoshi as .woff2 from Fontshare: Regular, Medium, Bold, Black.
- [ ] Final logo SVG (the prototype you sent works for now).

**People and content**

- [ ] Names and email addresses of the three admins, and the email you’ll sign in with.
- [ ] OnePagerr About, ideal referral and social links for your profile.
- [ ] Where replies to hello@ should land (a shared inbox, or your email).

## Stack and project structure

The app is one Next.js project (App Router, TypeScript) on Cloudflare Workers, with Supabase for data, sign-in and file storage. Public pages render on the server so profiles show up properly in Google and in link previews.

| Piece | Choice | Notes |
| --- | --- | --- |
| Framework | Next.js App Router + TypeScript | Start with `npm create cloudflare@latest -- morning-cup --framework=next`. Cloudflare now runs new Next.js apps through vinext, which is in beta ([Cloudflare docs](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)); if something breaks, the [OpenNext adapter](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) is the fallback. |
| Hosting | Cloudflare Workers | Deploys on push to `main`; preview deploys on pull requests. |
| Scheduled jobs | Cloudflare Cron Triggers | Monday reminder email; nightly clean-up. |
| Database | Supabase Postgres | Row-level security on every table. Schema changes as SQL migration files in `supabase/migrations`. |
| Sign-in | Supabase Auth, email magic link | No passwords. Sign-in emails go out through Brevo SMTP. |
| Files | Supabase Storage | Buckets `headshots` and `logos`, public read, owner write. Resize on upload to 800 px max. |
| Email | Brevo transactional API | Templates kept in the repo as React Email or HTML, sent through the API. |
| Styling | Tailwind CSS | Colours and fonts as theme tokens (below). |
| Fonts | Inter (Google Fonts, display optical size) for headings; Satoshi (.woff2, self-hosted) for body | Logo wordmark is Inter Display Bold. |

**Brand tokens:** navy `#2D4B78`, blue `#506ED0`, light `#F5F8FC`, text `#262626`, body text `#575757`, footer `#1D3355`, sky `#9DBDEB`.

**Folders:** `app/(public)` for the site, `app/join`, `app/portal` for members, `app/admin`, `lib/supabase` for the server and browser clients, `lib/email` for templates and sending, `supabase/migrations` and `supabase/seed.sql`, `scripts/migrate` for the one-time import.

## Data model

Eleven tables hold everything. A member is one `members` row tied to one Supabase sign-in; each of their businesses is a `businesses` row, so one person can represent several organizations.

| Table | Holds | Key fields |
| --- | --- | --- |
| `members` | One row per person | `id`, `user_id` (Supabase auth), `slug` (unique, keeps `/members/<slug>`), `first_name`, `last_name`, `pronunciation`, `pronouns`, `title`, `headshot_path`, `email`, `phone`, `city`, `service_area`, `status` (`draft`, `pending`, `active`, `sent_back`, `paused`, `archived`), `admin_note`, `layout` (`tabs`, `stacked`, `combined`), `onepagerr_url`, `role` (`member`, `admin`, `super_admin`), `joined_at`, `approved_at`, `approved_by` |
| `businesses` | One row per organization a member represents | `id`, `member_id`, `position` (order), `name`, `logo_path`, `brand_color`, `website`, `industry_id`, `services` (short words), `about`, `ideal_referral`, `socials` (JSON: platform → URL) |
| `industries` | Directory filter chips | `id`, `name`, `position` |
| `referrals` | One per referral sent | `id`, `from_member_id`, `to_member_id`, `to_business_id`, `contact_name`, `contact_company`, `contact_email`, `contact_phone`, `need`, `warm_intro` (yes/no), `status` (`new`, `contacted`, `meeting`, `won`, `not_a_fit`), `amount_cents`, `amount_flagged`, `amount_confirmed_by`, `created_at`, `status_changed_at` |
| `referral_events` | History of each referral | `referral_id`, `actor_id`, `from_status`, `to_status`, `amount_cents`, `created_at` |
| `reviews` | Quarterly review answers | `quarter` (e.g. `2026-Q1`), `member_id`, `admin_id`, `seen` (yes/no), `created_at` |
| `listing_edits` | Every change a member makes to a live listing | `member_id`, `business_id`, `field`, `before`, `after`, `created_at`, `undone_at`, `undone_by` |
| `site_settings` | One row of site-wide values | meeting day and time, venue, address, `no_meeting_dates`, ad space settings (on/off, price, minimum run, spots) |
| `guidelines` | The Member Guidelines text | `section`, `title`, `body`, `position`, `updated_at`, `updated_by` |
| `email_prefs` | What each member wants emailed | `member_id`, `monday_reminder`, `referral_updates`, `new_referral` (sign-in links and admin alerts can’t be turned off) |
| `email_log` | What was sent, for support | `to_email`, `template`, `brevo_message_id`, `status`, `created_at` |

**Views and functions:** a `public_directory` view exposes only `active` members and their businesses, without email or phone for anonymous visitors. A `homepage_stats` function returns this year’s Won total (unflagged amounts only), referral count and active member count. Admin and super-admin actions (approve, send back, pause, confirm an amount, undo an edit, add or remove an admin) are Postgres functions that check the caller’s role, so the rules live in one place.

## Roles and access rules

There are four levels: visitor, member, admin and super admin. Drew is the only super admin; three admins share the day-to-day work. Supabase row-level security enforces every rule below, so a bug in a page can’t show or change data it shouldn’t.

| Action | Visitor | Member | Admin | Super admin |
| --- | --- | --- | --- | --- |
| See active listings (name, businesses, about, links) | Yes | Yes | Yes | Yes |
| See a member’s phone and email | Yes, on the profile page only | Yes | Yes | Yes |
| Create, edit and submit their own listing | No | Own only | Own only | Own only |
| Send a referral; see referrals they sent or received | No | Own only | Own only | Own only |
| Mark a received referral’s status and Won amount | No | Own only | Own only | Own only |
| Approve, edit or send back new listings | No | No | Yes | Yes |
| Quarterly review; pause and restore listings | No | No | Yes | Yes |
| See all referrals and amounts; confirm flagged amounts | No | No | Yes | Yes |
| Edit meeting details and Guidelines | No | No | Yes | Yes |
| Recent edits log and Undo | No | No | No | Yes |
| Homepage ad space settings | No | No | No | Yes |
| Add or remove admins; transfer super admin; export all data | No | No | No | Yes |

**Rules for the build:**

- The browser only ever holds the publishable key. The secret key lives in Cloudflare secrets and is used only by server code and the migration script.
- `role` can’t be changed by the member themselves; only the super-admin function changes it, and there must always be exactly one super admin.
- Phone and email are public on profiles today. That stays, but the directory list and any API response for anonymous visitors leave them out, which makes scraping harder.

## Pages and routes

Each route below has a finished design; build to the canvas, and use the phone layouts for every public page below 768 px.

| Route | Page | Who | Design |
| --- | --- | --- | --- |
| `/` | Homepage with live stats band | Everyone | [Homepage](https://claude.ai/artifact/6BgdZikLapMR5UkoUTd44Z) |
| `/guidelines` | Member Guidelines | Everyone | [Guidelines](https://claude.ai/artifact/WhsLtWCzcDdwmhTY8SxrU8) |
| `/members` | Directory with search and industry filters | Everyone | [Member Directory](https://claude.ai/artifact/3pzppPK4E6aaR2TmTsKiYJ) |
| `/members/[slug]` | Member profile; `?b=<business-slug>` opens that business’s tab | Everyone | [Member Profile](https://claude.ai/artifact/GNhXfQQozwP8rjtvqo7rk4) |
| `/contact` | Contact form (sends to hello@ through Brevo) | Everyone | [Contact](https://claude.ai/artifact/2kCEJR2RM1gDXY1AmN6ccR) |
| `/login` | Email entry, then “check your email” | Everyone | Join Flow, first two screens |
| `/join`, `/join/profile`, `/join/business`, `/join/review`, `/join/pending` | Build a listing and submit it | New members | [Join Flow](https://claude.ai/artifact/Ub7XX6ifwdD6qPu63bDqJW) |
| `/portal`, `/portal/listing`, `/portal/referrals`, `/portal/referrals/new`, `/portal/account` | Dashboard, edit listing, referrals, send a referral, email settings | Members | [Member Portal](https://claude.ai/artifact/VgPRTGeFv3EPGqvqXMsSoa) |
| `/admin`, `/admin/approvals`, `/admin/review`, `/admin/referrals`, `/admin/content` | Overview, approvals, quarterly review, referrals, site content | Admins | [Admin Portal](https://claude.ai/artifact/N8T3MnfRoHoBUGyTAAkT9D) |
| `/admin/super` | Recent edits with Undo, ad space, admins, permissions | Super admin | Admin Portal, “Super admin” board |
| Emails | Eight transactional emails | — | [Emails](https://claude.ai/artifact/7DD7qs55XZVTerk79FCzd6) |
| All public pages at 390 px | Phone layouts and the full-screen menu | Everyone | [Phone layouts](https://claude.ai/artifact/6P1P914VXfLLQnbaz1PJ9y) |

The logo is board 27 on the [logo canvas](https://claude.ai/artifact/HT1Cz31Y6aSAxEocDNNB6p): the mug mark with “Morning Cup” in Inter Display Bold. Also needed, with no design yet: `/privacy`, `/terms` and a 404 page in the same style.

## Business rules

A listing goes live only after one admin approves it; after that, members edit freely and the super admin can undo any edit. Referrals feed the homepage total once their amounts are trusted.

*Diagram: A listing goes live only after an admin approves it (listing states · 5 states, 6 moves)*

Draft\
Pending approval\
Active in directory\
Sent back\
Paused\
Submit\
Admin approves\
Send back with note\
Member edits\
Back at a meeting\
Not seen in review

Only an admin moves a listing into or out of Active; a member’s own edits to an Active listing go live without review.

**Listings**

- A new member starts as `draft`, becomes `pending` on submit, and is `active` once any admin approves. The first admin to act removes it from everyone’s queue.
- “Send back with note” sets `sent_back` and emails the note. Saving changes returns it to `pending`.
- Edits to an `active` listing go live at once and are written to `listing_edits`. Only the super admin sees that log and can undo an edit. There is no notification or daily email about edits.
- A member can represent up to 3 businesses. With 2 or more, they pick a layout: side-by-side tabs, stacked, or combined.
- Slugs are `first-last` in lowercase, with `-2` added on a clash. They don’t change after approval unless the super admin changes one, and then the old address redirects to the new one.

**Flags** (warnings only: they never block anything, and one admin decides)

- **Unusual amount:** a Won amount above a threshold (start at $10,000, or 3 times the year’s median once there are 10 Won referrals) is marked `amount_flagged`. It stays out of the homepage total until an admin confirms or corrects it. The threshold lives in `site_settings`.
- **Listing wording:** on submit, text that is likely against Guidelines §4 shows a warning on the approval card: three or more words in all capitals, “!!”, “#1”, “best in”, or “guaranteed”.

**Referrals**

- The sender picks the member and, if they have several, the business. The receiver moves it through New, Contacted, Meeting, Won or Not a fit.
- Every status change emails the sender. Won asks “How much business did this bring in?”; the amount is optional and the receiver can correct it later.
- Admins see every referral and amount and can export them.

**Quarterly review**

- Reviews run in January, April, July and October; the due date is set in site content. Members approved in the last 6 months are left out.
- Each admin marks every other member Seen or Not seen at a meeting in the last 6 months. A member is suggested for pausing when at least one admin says Not seen and none says Seen.
- An admin confirms the pause list. Paused listings disappear from the directory, nothing is deleted, and each member gets the courtesy email. An admin restores the listing when the member is back at a meeting.

**Homepage stats and meeting details**

- The stats band shows this calendar year’s confirmed Won total, the number of referrals sent this year and the number of active members. It refreshes every 10 minutes.
- “No meeting on” dates show a notice site-wide and skip that week’s Monday reminder.
- Homepage ad space ships switched off, and only the super admin can turn it on.

## Emails

The app sends eight emails, all from hello@morningcupnetworking.com through Brevo. Only the sign-in link and the admin alert can’t be switched off.

| Email | Sent when | To | Can be turned off |
| --- | --- | --- | --- |
| Sign-in link | Someone asks to sign in or starts joining | That person | No |
| You’re live | An admin approves a listing | The member | No (one-time) |
| Sent back with a note | An admin sends a listing back | The member | No (one-time) |
| You’ve been referred | A referral is sent to a member | The receiver | Yes |
| Referral update | The receiver changes a referral’s status | The sender | Yes |
| Monday reminder | Mondays at 4pm Eastern, unless the next day is a “No meeting” date | Active members | Yes |
| We’ve missed you | An admin confirms a pause in the quarterly review | The member | No (one-time) |
| New listing waiting | A listing is submitted or resubmitted | All admins | No |

**How it’s wired:**

- Supabase Auth sends the sign-in link through Brevo’s SMTP relay, using the sign-in design as its template.
- Everything else is sent by server code through the Brevo API right after the action that causes it, and logged in `email_log`.
- The Monday reminder runs from a Cloudflare Cron Trigger.
- Gmail and many other email apps won’t load Satoshi or Inter, so templates fall back to system sans-serif fonts. Layouts use simple tables so they hold up in Outlook.
- Each email’s footer links to Account › Emails in the member portal.

## Migration plan

All 81 members move over as active listings with their current profile addresses unchanged, and nobody has to fill anything in again. They claim their account later just by signing in with the same email.

1. **Collect.** Export the Framer Members collection as CSV, including image URLs. Save the list of every live profile address from the Framer site so each one can be checked later.
2. **Check.** A script in `scripts/migrate` validates every record and writes a `problems.csv`: missing email, duplicate names, broken links or images. Drew fixes each problem once.
3. **Shape.** The script maps each record to a `members` row and one or more `businesses` rows. Slugs are copied exactly from the Framer addresses. Known multi-business members (Drew, Jessica Garza, Tyler Sabado) get their extra businesses added by hand.
4. **Images.** Headshots and logos are downloaded from Framer, resized to 800 px and uploaded to Supabase Storage.
5. **Rehearse.** Import into a separate staging Supabase project and click through the preview deploy. Drew spot-checks 10 profiles against the current site.
6. **Set roles.** Drew becomes super admin and the three admins become admins. Everyone starts the quarterly review at “First review”.
7. **Cut over.** Stop editing the Framer CMS the evening before, re-export, import into production, then point morningcupnetworking.com at Cloudflare. The old Framer site and the Replit intake app (info.morningcupnetworking.com) are retired, with no redirects: profile addresses keep their Framer slugs, so links to /members/… on the main domain still work.
8. **Verify.** A script requests every saved profile address and fails on anything that isn’t a 200 or a redirect to one. Submit the sitemap to Google Search Console.
9. **Tell members.** A one-time email (sent as a Brevo campaign, not part of the app) plus a mention at the Tuesday meeting: “Sign in with your email to update your listing and send referrals.”

## Build order

The build runs in six phases, each ending in a preview you can click through. Phase 1 can start as soon as the GitHub repo, Supabase project and Cloudflare account exist; Brevo is needed by Phase 3 and the member exports by Phase 6.

1. **Foundation.** Scaffold the project, deploy a first preview to Cloudflare, and connect Supabase. Write the schema, access rules and sample seed data as migrations, with tests proving that each role can only do what the access table allows. Add fonts, colour tokens, the logo, and the shared header and footer.
2. **Public site.** Homepage, Guidelines, directory, profiles (all three layouts and `?b=` links) and contact, on desktop and phone, using seed data.
3. **Joining and approval.** Sign-in by email link, the join flow, the admin approvals page, and the sign-in, “You’re live”, “Sent back” and “New listing waiting” emails. Done when a stranger can join, an admin approves, and the listing appears in the directory.
4. **Member portal.** Dashboard, listing editing (with the edit log), sending and tracking referrals, Won amounts, email settings, and the two referral emails.
5. **Admin portal.** Overview, quarterly review with pause and courtesy email, referrals with flags and CSV export, site content, the super-admin page, and the Monday reminder job.
6. **Migration and launch.** Run the migration plan against staging, fix what it finds, then cut over.

**First message to Claude Code**, once the repo is connected:

> Read `docs/BUILD_PLAN.md`. We’re building Morning Cup in the phases listed under Build order. Start Phase 1 (Foundation). Ask me for any environment values you need rather than guessing, and stop at the end of the phase so I can review the preview.

## Open questions

None of these block Phase 1; each has a default the build uses until Drew decides.

| Question | Default until decided | Needed by |
| --- | --- | --- |
| Does the Framer CMS have an email address for every member? Sign-in depends on it. | Missing ones are collected at a Tuesday meeting | Phase 6 |
| Where does the morningcupnetworking.com DNS live today, and what does the bare domain show? | Move DNS to Cloudflare | Phase 6 |
| Should phone and email stay visible on public profiles? | Yes, as today, but left out of the directory list | Phase 2 |
| Is $10,000 the right starting point for flagging an unusual amount? | $10,000 | Phase 5 |
| Is 4pm Eastern on Monday right for the reminder? | 4pm | Phase 5 |
| Is 3 the right maximum number of businesses per member? | 3 | Phase 3 |
| Do the current Privacy Policy and Terms carry over as written? | Copy them from the Framer site | Phase 2 |
| Ad space price and minimum run, if it’s ever switched on | Stays off | Later |
