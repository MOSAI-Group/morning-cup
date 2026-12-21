# Setup

How to run Morning Cup locally, and how the hosted pieces (Supabase, Cloudflare) are wired. The build plan is in [BUILD_PLAN.md](BUILD_PLAN.md).

## Local development

You need Node 22 and Docker.

```bash
npm install
cp .env.example .env.local        # points the app at local Supabase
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
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local`; Cloudflare build variables | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local`; Cloudflare build variables | No (it's in the browser) |
| `SUPABASE_SECRET_KEY` | `.dev.vars`; Cloudflare Worker secret | **Yes.** Never in the repo, a chat or a doc |

`NEXT_PUBLIC_*` values are baked into the build, so on Cloudflare they're **build** variables, not runtime ones.

## Hosted setup

### Supabase

1. In the Supabase project: Authentication › URL Configuration. Set Site URL to the site's address, and add the preview address pattern (for example `https://*-morning-cup.<account>.workers.dev/**`) to Redirect URLs.
2. Apply the migrations from a computer with the repo checked out:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

   For a preview or staging project only, load the sample data too: `npx supabase db push --include-seed`. Don't seed production.

### Cloudflare

Connect the GitHub repo to a Worker named `morning-cup` (Workers & Pages › Create › Import a repository), then in the Worker's settings:

- **Build › Deploy command:** `npm run deploy`
- **Build › Non-production branch deploy command:** `npx vinext-cloudflare deploy --no-promote` (uploads a version with its own preview URL without making it live)
- **Build › Variables:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- **Settings › Variables and Secrets:** add `SUPABASE_SECRET_KEY` as a secret
- **Settings › Domains & Routes:** turn on Preview URLs

The deploy commands come from vinext's documentation and haven't yet been run against this account; check them on the first deploy.
