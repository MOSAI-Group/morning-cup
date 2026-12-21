-- Phase 2: public site.
-- * The real Member Guidelines (site content, not sample data), with a short
--   title for the "On this page" list.
-- * contact_messages: what the Contact form sends. Anyone can send one; only
--   admins can read them.

------------------------------------------------------------------------------
-- Guidelines
------------------------------------------------------------------------------

alter table public.guidelines
  add column short_title text check (length(trim(short_title)) between 1 and 80);

comment on column public.guidelines.section is
  'A number ("1"…"7") is shown before the title and listed in "On this page". '
  '"intro" is the lead paragraph and "commitment" is the closing panel.';
comment on column public.guidelines.body is
  'Plain text. A blank line starts a new paragraph, "- " starts a bullet and '
  '":: value | label" makes a highlight tile (e.g. ":: 1 min | Elevator pitches").';

-- Written as one statement so a re-run (or a database that already has
-- sections from the sample data) ends up with exactly this text.
delete from public.guidelines;

insert into public.guidelines (section, title, short_title, position, updated_at, body) values
('intro', 'Introduction', null, 0, '2026-03-01 12:00:00-05',
$$Morning Cup exists to foster meaningful business relationships, professional growth, and local collaboration. As our community continues to grow, clear expectations help ensure that meetings remain professional, inclusive, and productive for everyone.$$),

('1', 'Professional Conduct & Language', 'Professional Conduct', 1, '2026-03-01 12:00:00-05',
$$Morning Cup is a professional networking organization.

- Disparaging, racially insensitive, or inflammatory language is not permitted.
- Members are expected to communicate respectfully at all times.
- Discussions should remain business-focused.

We are committed to maintaining an environment where all individuals feel welcome and respected.$$),

('2', 'Faith & Personal Beliefs', 'Faith & Personal Beliefs', 2, '2026-03-01 12:00:00-05',
$$Morning Cup Networking, as an organization, is not affiliated with any specific faith or belief system. However, we do recognize that one's faith may be an important or integral role in one's business or business dealings.

Members are welcome to describe their own company or organization as “faith-based” during their 1-minute elevator pitch if applicable. However:

- Elevator pitches should focus primarily on the member’s business, services, and value.
- Excessive witnessing, preaching, testifying, or centering the majority of the 60 seconds around personal faith is not appropriate.
- Meetings are not to be used for religious or political persuasion.

Morning Cup is open to individuals of all backgrounds. Our focus is business growth and professional relationship-building.$$),

('3', 'Meeting Structure & Time Limits', 'Meeting Structure', 3, '2026-03-01 12:00:00-05',
$$To ensure fairness and efficiency for all members:

:: 1 min | Elevator pitches
:: 15 sec | Shout-outs

This provides enough time to share what went well or highlight a positive experience, without extended storytelling. Moderators may politely enforce time limits to protect the structure of the meeting. Structure ensures equal opportunity for every member.$$),

('4', 'Directory Listings', 'Directory Listings', 4, '2026-03-01 12:00:00-05',
$$Morning Cup maintains an online directory as a benefit of active participation.

- Directory submissions may be edited for clarity, formatting, professionalism, and guideline compliance.
- Listings must remain business-focused.
- Promotional exaggeration, misleading claims, or inappropriate language may result in revision or removal.

Leadership reserves the right to maintain consistency and professionalism across all listings.$$),

('5', 'Participation Requirements & Directory Term Limits', 'Participation & Term Limits', 5, '2026-03-01 12:00:00-05',
$$Active participation strengthens the network.

- Directory listings are reserved for active members.
- Members who have not attended a meeting within the past 6 months may be temporarily removed from the website directory.
- A courtesy email will be sent inviting re-engagement.
- Listings may be reinstated upon returning to a meeting.

The directory may be audited periodically to ensure accuracy and active involvement.$$),

('6', 'Website Advertising Opportunities', 'Advertising', 6, '2026-03-01 12:00:00-05',
$$Morning Cup will be implementing paid promotional placements on the website homepage.

- Ad space is available to members.
- Advertisements must comply with Morning Cup’s professionalism standards.
- Placement, pricing, and duration are subject to availability.

Additional details will be provided as this program rolls out.$$),

('7', 'Leadership Discretion & Enforcement', 'Leadership & Enforcement', 7, '2026-03-01 12:00:00-05',
$$Morning Cup leadership reserves the right to:

- Address violations privately
- Issue warnings
- Edit or remove directory listings
- Limit speaking privileges
- Revoke participation if necessary

These measures are taken to preserve the integrity, professionalism, and effectiveness of the network.$$),

('commitment', 'Our Commitment', 'Our Commitment', 8, '2026-03-01 12:00:00-05',
$$Morning Cup exists to help members:

- Build trusted relationships
- Generate referrals
- Grow their businesses
- Strengthen the local professional community

Clear guidelines allow us to scale responsibly while protecting the culture that makes Morning Cup valuable. Thank you for helping us maintain a respectful, productive, and opportunity-driven environment.$$);

grant insert (short_title), update (short_title) on public.guidelines to authenticated;

------------------------------------------------------------------------------
-- Contact form messages
------------------------------------------------------------------------------

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  email extensions.citext not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  topic text not null default 'general'
    check (topic in ('general', 'visiting', 'listing', 'advertising')),
  message text not null check (length(trim(message)) between 1 and 5000),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid references public.members (id) on delete set null
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

-- Visitors send messages but can't read any back (the form doesn't ask for
-- the row back).
grant insert (name, email, topic, message) on public.contact_messages to anon, authenticated;
grant select, update (handled_at, handled_by) on public.contact_messages to authenticated;

create policy "Anyone can send a contact message" on public.contact_messages
  for insert to anon, authenticated with check (true);
create policy "Admins read contact messages" on public.contact_messages
  for select to authenticated using ((select private.is_admin()));
create policy "Admins mark contact messages handled" on public.contact_messages
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- A light brake on floods: 5 messages an hour from one address, 60 an hour
-- in all. Server code (the secret key) is exempt.
create function private.contact_messages_limit() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_api_user() then
    return new;
  end if;
  if (select count(*) from public.contact_messages
       where email = new.email and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.contact_messages
       where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many messages. Please try again later.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;
  new.created_at := now();
  new.handled_at := null;
  new.handled_by := null;
  return new;
end;
$$;

create trigger contact_messages_limit before insert on public.contact_messages
  for each row execute function private.contact_messages_limit();
