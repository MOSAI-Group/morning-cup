-- Morning Cup schema: types, tables, indexes.
-- Access rules (grants and row-level security) live in the next migration.

create extension if not exists citext with schema extensions;

-- Helpers that row-level security policies call. Kept out of the API schema.
create schema if not exists private;

------------------------------------------------------------------------------
-- Types
------------------------------------------------------------------------------

create type public.member_status as enum ('draft', 'pending', 'active', 'sent_back', 'paused', 'archived');
create type public.member_role as enum ('member', 'admin', 'super_admin');
create type public.listing_layout as enum ('tabs', 'stacked', 'combined');
create type public.referral_status as enum ('new', 'contacted', 'meeting', 'won', 'not_a_fit');

------------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
------------------------------------------------------------------------------

create function private.touch_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

------------------------------------------------------------------------------
-- industries: directory filter chips
------------------------------------------------------------------------------

create table public.industries (
  id smallint generated always as identity primary key,
  name text not null unique check (length(trim(name)) between 1 and 60),
  position smallint not null default 0
);

------------------------------------------------------------------------------
-- members: one row per person
------------------------------------------------------------------------------

create table public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  first_name text not null check (length(trim(first_name)) between 1 and 60),
  last_name text not null check (length(trim(last_name)) between 1 and 60),
  pronunciation text check (length(pronunciation) <= 120),
  pronouns text check (length(pronouns) <= 40),
  title text check (length(title) <= 120),
  headshot_path text,
  email extensions.citext not null unique check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text check (length(phone) <= 40),
  city text check (length(city) <= 80),
  service_area text check (length(service_area) <= 200),
  status public.member_status not null default 'draft',
  admin_note text check (length(admin_note) <= 2000),
  layout public.listing_layout not null default 'tabs',
  onepagerr_url text check (onepagerr_url ~ '^https?://'),
  role public.member_role not null default 'member',
  joined_at timestamptz not null default now(),
  submitted_at timestamptz,
  approved_at timestamptz,
  approved_by uuid references public.members (id) on delete set null,
  wording_flags text[] not null default '{}',
  updated_at timestamptz not null default now()
);

comment on column public.members.wording_flags is
  'Phrases found on submit that are likely against Guidelines §4. Warnings only; shown on the approval card.';

-- At most one super admin. The role functions keep it at exactly one.
create unique index members_one_super_admin on public.members ((true)) where role = 'super_admin';
create index members_status_idx on public.members (status);

create trigger members_touch before update on public.members
  for each row execute function private.touch_updated_at();

------------------------------------------------------------------------------
-- slug_redirects: old profile addresses that now point somewhere else
------------------------------------------------------------------------------

create table public.slug_redirects (
  old_slug text primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now()
);

------------------------------------------------------------------------------
-- businesses: one row per organization a member represents
------------------------------------------------------------------------------

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  position smallint not null default 1 check (position between 1 and 10),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 120),
  logo_path text,
  brand_color text check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  website text check (website ~ '^https?://'),
  industry_id smallint references public.industries (id) on delete set null,
  services text[] not null default '{}',
  about text check (length(about) <= 3000),
  ideal_referral text check (length(ideal_referral) <= 1500),
  socials jsonb not null default '{}'::jsonb check (jsonb_typeof(socials) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, slug)
);

create index businesses_member_idx on public.businesses (member_id, position);
create index businesses_industry_idx on public.businesses (industry_id);

create trigger businesses_touch before update on public.businesses
  for each row execute function private.touch_updated_at();

------------------------------------------------------------------------------
-- referrals and their history
------------------------------------------------------------------------------

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  from_member_id uuid not null references public.members (id) on delete restrict,
  to_member_id uuid not null references public.members (id) on delete restrict,
  to_business_id uuid references public.businesses (id) on delete set null,
  contact_name text not null check (length(trim(contact_name)) between 1 and 120),
  contact_company text check (length(contact_company) <= 120),
  contact_email text check (length(contact_email) <= 200),
  contact_phone text check (length(contact_phone) <= 40),
  need text not null check (length(trim(need)) between 1 and 2000),
  warm_intro boolean not null default false,
  status public.referral_status not null default 'new',
  amount_cents bigint check (amount_cents >= 0),
  amount_flagged boolean not null default false,
  amount_confirmed_by uuid references public.members (id) on delete set null,
  created_at timestamptz not null default now(),
  status_changed_at timestamptz not null default now(),
  check (from_member_id <> to_member_id)
);

create index referrals_from_idx on public.referrals (from_member_id, created_at desc);
create index referrals_to_idx on public.referrals (to_member_id, created_at desc);
create index referrals_created_idx on public.referrals (created_at);

create table public.referral_events (
  id bigint generated always as identity primary key,
  referral_id uuid not null references public.referrals (id) on delete cascade,
  actor_id uuid references public.members (id) on delete set null,
  from_status public.referral_status,
  to_status public.referral_status not null,
  amount_cents bigint,
  created_at timestamptz not null default now()
);

create index referral_events_referral_idx on public.referral_events (referral_id, created_at);

------------------------------------------------------------------------------
-- reviews: quarterly "seen at a meeting" answers
------------------------------------------------------------------------------

create table public.reviews (
  id bigint generated always as identity primary key,
  quarter text not null check (quarter ~ '^\d{4}-Q[1-4]$'),
  member_id uuid not null references public.members (id) on delete cascade,
  admin_id uuid not null references public.members (id) on delete cascade,
  seen boolean not null,
  created_at timestamptz not null default now(),
  unique (quarter, member_id, admin_id),
  check (member_id <> admin_id)
);

------------------------------------------------------------------------------
-- listing_edits: every change to a live listing, for the super admin's Undo
------------------------------------------------------------------------------

create table public.listing_edits (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete set null,
  actor_id uuid references public.members (id) on delete set null,
  field text not null,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now(),
  undone_at timestamptz,
  undone_by uuid references public.members (id) on delete set null
);

comment on column public.listing_edits.field is
  'Column name that changed, or "business_added" / "business_removed" with the whole business row in after / before.';

create index listing_edits_created_idx on public.listing_edits (created_at desc);

------------------------------------------------------------------------------
-- site_settings: one row of site-wide values
------------------------------------------------------------------------------

create table public.site_settings (
  id boolean primary key default true check (id),
  meeting_day text not null default 'Tuesday'
    check (meeting_day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
  meeting_start time not null default '08:30',
  meeting_end time not null default '09:45',
  timezone text not null default 'America/New_York',
  venue text not null default 'W XYZ Lounge (7th Floor, Aloft Hotel)',
  address text not null default '2090 Hamilton Pl Blvd, Chattanooga, TN 37421',
  no_meeting_dates date[] not null default '{}',
  review_due_date date,
  amount_flag_threshold_cents bigint not null default 1000000 check (amount_flag_threshold_cents > 0),
  max_businesses smallint not null default 3 check (max_businesses between 1 and 10),
  ad_enabled boolean not null default false,
  ad_price_cents bigint check (ad_price_cents >= 0),
  ad_min_run_weeks smallint check (ad_min_run_weeks > 0),
  ad_spots smallint check (ad_spots >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.members (id) on delete set null
);

insert into public.site_settings (id) values (true);

create trigger site_settings_touch before update on public.site_settings
  for each row execute function private.touch_updated_at();

------------------------------------------------------------------------------
-- guidelines: the Member Guidelines text
------------------------------------------------------------------------------

create table public.guidelines (
  id bigint generated always as identity primary key,
  section text not null unique check (length(trim(section)) between 1 and 20),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null default '',
  position smallint not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.members (id) on delete set null
);

create trigger guidelines_touch before update on public.guidelines
  for each row execute function private.touch_updated_at();

------------------------------------------------------------------------------
-- email_prefs and email_log
------------------------------------------------------------------------------

create table public.email_prefs (
  member_id uuid primary key references public.members (id) on delete cascade,
  monday_reminder boolean not null default true,
  referral_updates boolean not null default true,
  new_referral boolean not null default true
);

create table public.email_log (
  id bigint generated always as identity primary key,
  to_email text not null,
  template text not null,
  brevo_message_id text,
  status text not null,
  created_at timestamptz not null default now()
);

create index email_log_created_idx on public.email_log (created_at desc);
