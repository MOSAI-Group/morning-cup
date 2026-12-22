# Setup

How to run Morning Cup locally, and how the hosted pieces (Supabase, Cloudflare) are wired. The build plan is in [BUILD_PLAN.md](BUILD_PLAN.md).

## Local development (developers only)

You need Node 22 and Docker.

```bash
npm install
cp .env.example .env.local        # points local work at local Supabase, not the hosted one
cp .dev.vars.example .dev.vars    # then paste the SECRET_KEY from `npx supabase status`
npm run db:start                  # local Supabase: applies migrations and seed data
npm run dev                       # http://localhost:5173
```

Sign-in emails sent locally land in Mailpit at http://127.0.0.1:54324. The sample accounts are listed at the top of `supabase/seed.sql` (for example `drew@example.com` is the super admin).

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` / `npm run start` | Production build, then run it locally in the Workers runtime (port 4173) |
| `npm run typecheck` | Generates Worker types, then runs TypeScript |
| `npm test` | Unit tests (Vitest) |
| `npm run db:reset` | Rebuild the local database from migrations and seed |
| `npm run db:test` | Database access-rule tests (pgTAP, `supabase/tests`) |
| `npm run db:types` | Regenerate `lib/supabase/database.types.ts` after a schema change |

GitHub Actions runs typecheck, unit tests, build and the database tests on every pull request (`.github/workflows/ci.yml`).

## How the code is laid out

- `app/(public)` public site, `app/join`, `app/portal`, `app/admin` (later phases)
- `components/site` header, phone menu, footer, logo
- `lib/supabase` browser, server and secret-key clients, plus generated types
- `proxy.ts` refreshes the sign-in session on signed-in areas only, so public pages stay cacheable
- `supabase/migrations` schema, rules, access, functions, storage; `supabase/seed.sql` sample data; `supabase/tests` access tests

### Where the rules live

- **Who can read or write what:** column grants and row-level security in `20261221000300_access.sql`. Members can only write the listing fields they own; role, status, slug and approval fields aren't writable by anyone through the API.
- **Actions:** approve, send back, pause, restore, confirm an amount, undo an edit, change roles and change a profile address are Postgres functions in `20261221000400_functions.sql`. Each checks the caller's role.
- **Automatic behaviour:** triggers in `20261221000200_rules.sql` fill in slugs, link a sign-in to an imported member by email, cap businesses at the `site_settings.max_businesses` value, log edits to live listings, record referral history and flag unusual Won amounts.
- **Visitors** read active listings through the `public_directory` view (no email or phone) and one profile's contact details at a time through `member_contact(slug)`.

## Environment values

| Name | Where it goes | Secret? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.production` (committed); `.env.local` for local work | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.production` (committed); `.env.local` for local work | No (it's in the browser) |
| `SUPABASE_SECRET_KEY` | Cloudflare Worker secret; `.dev.vars` for local work | **Yes.** Never in the repo, a chat or a doc |
| `BREVO_API_KEY` | Cloudflare Worker secret; `.dev.vars` for local work (leave empty to skip sending) | **Yes** |
| `CF_ACCOUNT_ID`, `CF_ANALYTICS_TOKEN`, `CF_WEB_ANALYTICS_TOKEN` | Cloudflare Worker secrets for Site analytics (Phase 6, step 6); optional in `.dev.vars` | The API token, **yes** |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | GitHub repository secrets | Yes |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` | GitHub repository secrets | Yes |

`NEXT_PUBLIC_*` values are baked into the build, which is why they live in a committed file rather than in Cloudflare.

## Hosted setup (no terminal needed)

GitHub does the deploying. Nothing is run from a computer:

- **Deploy site** (`.github/workflows/deploy.yml`): every push to `main` builds the site and deploys it to Cloudflare. Every pull request uploads a preview version with its own address, without changing what's live.
- **Update database** (`.github/workflows/database.yml`): when new migration files reach `main`, it applies them to Supabase. Run it by hand from the Actions tab, with "Also load the sample members" ticked, to load the sample data once.
- **CI** (`.github/workflows/ci.yml`): checks every pull request.

### One-time setup

**1. Cloudflare: Account ID and API token**

1. In the Cloudflare dashboard, open **Workers & Pages**. Copy the **Account ID** shown on the right.
2. Go to **My Profile › API Tokens › Create Token**. Use the **Edit Cloudflare Workers** template. Under Account Resources, pick your account; under Zone Resources, pick **All zones from an account** and your account. Create the token and copy it (it's shown once).

Don't connect the repository under Workers & Pages › Import a repository; GitHub deploys instead. Don't change any DNS records for morningcupnetworking.com yet: the current site stays where it is until cut-over in Phase 6.

**2. Supabase: access token and database password**

1. In Supabase, click your avatar › **Account preferences › Access Tokens › Generate new token**. Name it `morning-cup-github-deploy`, limit it to this project, and give it only these permissions (everything else stays at No access):
   - Project › **Project settings: Read**
   - Database › **Migrations: Read and write**
   - Database › **Connection pooling: Read**
   - Database › **Database config: Read**

   Copy the token (it's shown once). If a run of "Update database" fails for lack of a permission, its log names the one to add.
2. You need the database password set when the project was created. If you don't have it: **Project Settings › Database › Reset database password**, and save the new one in your password manager.

**3. GitHub: add the four secrets**

In the repository on GitHub: **Settings › Secrets and variables › Actions › New repository secret**. Add each one exactly as named:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | the token from step 1.2 |
| `CLOUDFLARE_ACCOUNT_ID` | the Account ID from step 1.1 |
| `SUPABASE_ACCESS_TOKEN` | the token from step 2.1 |
| `SUPABASE_DB_PASSWORD` | the password from step 2.2 |

**4. Merge and load sample data**

1. Merge the pull request. Under the **Actions** tab, "Deploy site" and "Update database" start on their own.
2. Then **Actions › Update database › Run workflow**, tick "Also load the sample members", and **Run workflow**. Do this once, and only before launch.

### Phase 3: sign-in and email

Do these before opening the Phase 3 preview. Both secrets are required: until they exist, deploys and previews fail with a message naming the missing one, and the live site stays as it was.

**1. Brevo: verify the domain and get two keys**

1. In Brevo, **Settings › Senders, Domains & Dedicated IPs › Domains › Add a domain**: `morningcupnetworking.com`. Brevo lists a few DNS records (a code, DKIM, DMARC). Choose to add them yourself.
2. In Cloudflare, **morningcupnetworking.com › DNS › Records › Add record**, and add each one exactly as Brevo shows it. Set any CNAME to **DNS only** (grey cloud). These are email records only; the website keeps working. If you use Cloudflare Email Routing for hello@, keep **one** SPF record (`v=spf1 …`) and put both includes in it, for example `v=spf1 include:_spf.mx.cloudflare.net include:spf.brevo.com ~all`.
3. Back in Brevo, click **Verify**. It can take up to an hour.
4. Under **Senders**, add `hello@morningcupnetworking.com` with the name `Morning Cup`.
5. **SMTP & API › API keys › Generate a new API key**, named `morning-cup-worker`. Copy it (it's shown once).
6. **SMTP & API › SMTP**: note the login, then **Generate a new SMTP key** named `morning-cup-supabase`. Copy it too.

**2. Cloudflare: add the two secrets to the Worker**

**Workers & Pages › morning-cup › Settings › Variables and Secrets › Add**. Pick type **Secret** for each:

| Name | Value |
| --- | --- |
| `SUPABASE_SECRET_KEY` | Supabase › **Project Settings › API Keys › Secret keys**. Create one named `cloudflare-worker` if none exists and copy it |
| `BREVO_API_KEY` | the API key from step 1.5 |

**3. Supabase: sign-in links**

1. **Authentication › URL Configuration**. Site URL: `https://morningcupnetworking.com` (it was the workers.dev address until the Phase 6 cut-over). Under Redirect URLs, add both of these:
   - `https://morning-cup.morningcupnetworking.workers.dev/**`
   - `https://*-morning-cup.morningcupnetworking.workers.dev/**` (pull request previews)
2. **Authentication › Emails › SMTP Settings**: turn on **Enable custom SMTP**. Sender email `hello@morningcupnetworking.com`, sender name `Morning Cup`, host `smtp-relay.brevo.com`, port `587`, username = the Brevo SMTP login from step 1.6, password = the SMTP key from step 1.6. Save.
3. **Authentication › Emails › Templates**. The sign-in email lives in the repository at `supabase/templates/sign-in.html` (open it on GitHub and click **Raw**, then select all and copy). Paste it into **both** of these templates, with the subject `Your Morning Cup sign-in link`:
   - **Confirm signup** (people signing in for the first time)
   - **Magic Link** (everyone after that)

   The link in that file must stay exactly as it is: it's what makes a link opened on a different device work.
4. **Authentication › Rate Limits**: set "Rate limit for sending emails" to at least 30 per hour.

**4. Make yourself the super admin**

The sample data has a sample super admin (`drew@example.com`). Give that listing your real email, and your first sign-in takes it over. In Supabase › **SQL Editor › New query**, paste this with your email in it, and **Run**:

```sql
update public.members set email = 'you@yourdomain.com' where slug = 'drew-sample';
```

Then sign in at `/login` with that email. You land on the admin area. (Before launch, the sample members go and your real listing replaces this one.)

**5. Try it**

Open the preview, click **Join**, and add a listing with another email address you can read. Every admin gets a "New listing waiting" email. Approve it under **Admin › Approvals**, and it appears in the directory with a "You're live" email to the member. Contact form messages now email hello@ too, with Reply-To set to the visitor. Every email is also recorded in Supabase › Table Editor › `email_log`.

### Phase 4: member portal

Nothing new to set up: it uses the same Brevo and Supabase secrets as Phase 3. To try it on a preview:

1. Sign in with your admin email and click **My portal** at the top of the admin area (members land on the portal straight away).
2. **Send a referral** to a sample member. To see the receiving side, give a sample member an email you can read (Supabase › SQL Editor: `update public.members set email = 'you+test@yourdomain.com' where slug = 'morgan-member';`), then sign in as them in a private window. They get a "New referral" email and see it under **Referrals**.
3. As the receiver, mark it **Contacted**, then **Won** with an amount. The sender gets a "Referral update" email each time the status changes, and the homepage total goes up.
4. Edit **My listing** and save. Changes are live at once, and each one is recorded in Supabase › Table Editor › `listing_edits` (the super admin sees them under **Admin › Super admin**, with Undo).
5. **Account** has the switches for each email. A member who turns one off simply doesn't get it; `email_log` shows only emails that were attempted.

### Phase 5: admin portal

Nothing new to set up. The admin area now has **Quarterly review**, **Referrals** (with **Export CSV**), **Site content** (meeting details, "No meeting" dates, the review due date and the Guidelines text) and, for the super admin only, **Super admin** (recent listing edits with Undo, ad space, admins, and **Export all data**).

The **Monday reminder** runs by itself: Cloudflare starts the Worker at 20:00 and 21:00 UTC every day, and it sends only when it's 4pm in the site's time zone, tomorrow is the meeting day, and tomorrow isn't a "No meeting" date. It goes to active members who haven't turned it off under **Account**. To see that it ran: Cloudflare dashboard › Workers & Pages › morning-cup › **Settings › Trigger events** shows the schedule, and **Logs** shows a `[monday-reminder]` line for each run (for example "not sending: no meeting tomorrow" or "meeting 2027-01-05: sent 42, failed 0").

Emails to the sample members' example.com addresses are skipped (they'd only bounce), so before launch only real addresses get anything.

### Phase 6: new features, the member import and launch

**What's new (nothing to set up):**

- **Messages** in the member portal works like an email inbox: **Inbox** and **Archived**, filters (Unread, Members, Website form), search, tick boxes with **Archive / Mark read / Mark unread / Delete**, and 25 per page. **Compose** finds anyone by name, business, category, title, city or services. A red bubble on **Messages** counts unread conversations; the first unread message in a conversation is also emailed (members can turn that off under **Account › New messages**). Archiving and deleting only affect your own side of a conversation.
- **Headers:** admins get an **Admin / My profile** switch. The portal and admin headers have an always-visible **Directory** button and your photo top right. On the public site, signed-in people see their photo and **My dashboard** instead of Member Login / Join.
- **"Send {name} a message"** on every public profile. Visitors' messages are saved under the member's **Messages › From your profile** and emailed to them, with Reply-To set to the visitor. Signed-in members get a **Message** button instead.
- **Admin › Members** lists every listing, with **Edit**. When an admin edits someone else's live listing, it doesn't go live until a *different* admin approves it under **Admin › Edits to approve** (the other admins are emailed). The super admin's edits go live straight away and are logged under **Super admin**, with Undo.
- The OnePagerr section on the homepage, above the footer.

**1. Add the secret key to GitHub (once)**

The import runs in GitHub Actions, which needs the Supabase secret key.

1. Supabase › **Project Settings › API Keys › Secret keys** › **New secret key**, name it `github-import`, and copy it.
2. GitHub › the repository › **Settings › Secrets and variables › Actions › New repository secret**. Name: `SUPABASE_SECRET_KEY`. Paste the key. **Add secret**.

**2. Check your own email**

The import matches people by email. If the email on your super admin listing (the one you sign in with) is the same as your row in the Framer export, your listing simply becomes your imported one and you stay super admin. If it's different, change one of them first so they match.

**3. Upload the export**

1. In Framer, export the Members collection as CSV (the night before launch, so it's current; stop editing Framer after that).
2. Rename the file to exactly `Members.csv`.
3. Supabase › **Storage › imports** (a private bucket, made by the migrations) › **Upload file** › choose `Members.csv`. If one is already there, delete it first.

**4. Check, then import**

1. GitHub › **Actions › Import members › Run workflow**, choose **check**, **Run workflow**. It changes nothing. When it finishes, open the run: it shows counts only (the log is public). The details are in `report.csv`, now in the same **imports** bucket: download it and look at the **NOT IMPORTED** rows and the notes.
2. Run it again with **import**. Every live member is added (drafts are skipped), with their photo and logo copied from Framer at up to 800px. It's safe to run again; it updates the same people.
3. Run it once more with **remove-samples** to delete the sample members (Morgan, Jordan and the rest) and their test referrals and messages.
4. Open `/members` on the site and spot-check a few profiles.

The import adds members as **live** and doesn't email anyone. Each member signs in at `/login` with the email from Framer, and their listing is waiting for them.

**Adding someone later (one person, or a few)**

Running **import** again would overwrite everyone with the Framer copy, including edits members have made since. To add only the people who aren't in the directory yet:

1. Export a fresh Members.csv from Framer and upload it to the **imports** bucket in Supabase (Storage › imports), replacing the old one.
2. Actions › **Import members** › **Run workflow** › choose **add-new**.
3. The summary says how many were added and how many were already in the directory and left as they are. Names are in report.csv in the same bucket.

After adding people, open **Admin › Super admin › Share images** and click **Make share images** so their profiles share their photo.

**5. Point the domain at the site** (done December 22, 2026)

The domain's nameservers are Cloudflare's (it's registered at Namecheap), and the old Framer site only ever used morningcup.framer.website, so there was nothing to disconnect.

1. Cloudflare › **morningcupnetworking.com › DNS › Records**: delete any leftover `A`, `AAAA` or `CNAME` records for `morningcupnetworking.com` and `www` (for example Namecheap parking). Leave the email records (MX, TXT, `_dmarc`, `brevo1`/`brevo2._domainkey`, `img`, `r`) alone.
2. Cloudflare › **Workers & Pages › morning-cup › Settings › Domains & Routes › Add › Custom domain**: add `morningcupnetworking.com`.
3. **www** goes to the main address: a `CNAME` record `www` → `morningcupnetworking.com`, **Proxied**, plus **Rules › Redirect Rules** › template **Redirect from WWW to root** (`https://www.*` → `https://${1}`, 301, **Preserve query string** ticked). If it warns that www isn't proxied once the record exists, choose **Ignore and deploy rule anyway**.
4. **SSL/TLS › Edge Certificates › Always Use HTTPS**: on.
5. Supabase › **Authentication › URL Configuration**: **Site URL** `https://morningcupnetworking.com`, and **Redirect URLs** include `https://morningcupnetworking.com/**` (keep the two workers.dev ones for previews).

Email links, the Monday reminder and the sitemap all use https://morningcupnetworking.com, even when someone is on the old workers.dev address.

The old Framer site and the Replit intake app (info.morningcupnetworking.com) are retired with no redirects. Profile addresses keep their Framer slugs, so `/members/…` links on the main domain still work.

**6. Site analytics and the sign-in log**

The admin **Site analytics** page shows visits to the public pages (homepage, directory, member profiles, Guidelines and so on) and where visitors came from, using Cloudflare Web Analytics: no cookies, nothing that follows people to other sites. Signed-in pages aren't counted. The super admin's **Sign-in log** needs no setup; it fills in as people sign in.

Add these **before** merging the pull request that adds analytics: the Worker requires all three, and until they exist a deploy stops with a message naming the missing one (the live site stays as it was).

1. Cloudflare › **Analytics & Logs › Web Analytics › Add a site**. Enter `morningcupnetworking.com` and choose the **JavaScript snippet** (manual) option, not automatic setup, so only public pages are counted. Copy the `token` value from the snippet (the long string after `"token":`).
2. Cloudflare › your profile icon › **My Profile › API Tokens › Create Token › Create Custom Token**. Name it `morning-cup-analytics`. Permissions: **Account** · **Account Analytics** · **Read**. Account Resources: your account. **Continue to summary › Create Token**, and copy it. It's shown once.
3. Your **Account ID**: Cloudflare › **Workers & Pages** (or the account home page) shows it in the right-hand column. Copy it.
4. Cloudflare › **Workers & Pages › morning-cup › Settings › Variables and Secrets › Add**. Add each as type **Secret**:

| Name | Value |
| --- | --- |
| `CF_WEB_ANALYTICS_TOKEN` | the snippet token from step 1 |
| `CF_ANALYTICS_TOKEN` | the API token from step 2 |
| `CF_ACCOUNT_ID` | the Account ID from step 3 |

Numbers start from the moment the counting script is live; Cloudflare keeps about six months. The API token can only read analytics, nothing else.
