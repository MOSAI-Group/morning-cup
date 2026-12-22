-- Three additions Drew asked for before launch:
--   1. Visitors can message a member from their public profile (inquiries).
--   2. Members message each other in the portal (conversations, messages).
--   3. An admin's edit to someone else's live listing waits until a second
--      admin approves it (listing_changes).

------------------------------------------------------------------------------
-- Email setting for new messages
------------------------------------------------------------------------------

alter table public.email_prefs
  add column new_message boolean not null default true;

grant update (new_message) on public.email_prefs to authenticated;

------------------------------------------------------------------------------
-- 1. Inquiries: a visitor's message to one member, from their profile
------------------------------------------------------------------------------

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 120),
  email extensions.citext not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  phone text check (phone is null or length(phone) <= 40),
  message text not null check (length(trim(message)) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index inquiries_member_idx on public.inquiries (member_id, created_at desc);

alter table public.inquiries enable row level security;

-- Only the member it was sent to can read it. Visitors send through
-- send_inquiry(), never by inserting directly.
grant select, delete on public.inquiries to authenticated;

create policy "Members read inquiries sent to them" on public.inquiries
  for select to authenticated using (private.owns_member(member_id));
create policy "Members delete inquiries sent to them" on public.inquiries
  for delete to authenticated using (private.owns_member(member_id));

-- Returns the member's email and name so the server can forward it, or
-- raises: P0002 if the profile isn't live, P0001/rate_limited when one
-- address sends more than 5 an hour, or a member gets more than 20 an hour.
create function public.send_inquiry(p_slug text, p_name text, p_email text, p_phone text, p_message text)
returns table (inquiry_id uuid, member_email text, member_first_name text)
language plpgsql security definer
set search_path = ''
as $$
declare
  m public.members;
  new_id uuid;
begin
  select * into m from public.members where slug = p_slug and status = 'active';
  if m.id is null then
    raise exception 'That profile isn''t available' using errcode = 'P0002';
  end if;
  if (select count(*) from public.inquiries
       where email = p_email::extensions.citext and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.inquiries
       where member_id = m.id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many messages. Please try again later.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;
  insert into public.inquiries (member_id, name, email, phone, message)
  values (m.id, trim(p_name), trim(p_email), nullif(trim(coalesce(p_phone, '')), ''), trim(p_message))
  returning id into new_id;
  return query select new_id, m.email::text, m.first_name;
end;
$$;

grant execute on function public.send_inquiry(text, text, text, text, text) to anon, authenticated;

create function public.mark_inquiry_read(p_id uuid)
returns void
language sql security definer
set search_path = ''
as $$
  update public.inquiries set read_at = now()
   where id = p_id and read_at is null and private.owns_member(member_id);
$$;

grant execute on function public.mark_inquiry_read(uuid) to authenticated;

------------------------------------------------------------------------------
-- 2. Member-to-member messages
------------------------------------------------------------------------------

-- One conversation per pair of members; member_a is the smaller id.
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  member_a uuid not null references public.members (id) on delete cascade,
  member_b uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (member_a < member_b),
  unique (member_a, member_b)
);

create index conversations_b_idx on public.conversations (member_b);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.members (id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_unread_idx on public.messages (conversation_id) where read_at is null;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create function private.in_conversation(p_conversation_id uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
     where c.id = p_conversation_id
       and private.current_member_id() in (c.member_a, c.member_b))
$$;

-- Only the two people in a conversation see it; admins don't. Writing goes
-- through send_message() and mark_conversation_read().
grant select on public.conversations, public.messages to authenticated;

create policy "Members see their own conversations" on public.conversations
  for select to authenticated
  using ((select private.current_member_id()) in (member_a, member_b));
create policy "Members see messages in their conversations" on public.messages
  for select to authenticated
  using (private.in_conversation(conversation_id));

-- Sends a message to another member, starting the conversation if needed.
-- notify is true when the recipient should get an email: they want one,
-- and this is the first message they haven't read yet in this conversation
-- (so a quick back-and-forth sends one email, not one per line).
create function public.send_message(p_to uuid, p_body text)
returns table (conversation_id uuid, notify boolean, recipient_email text, recipient_first_name text)
language plpgsql security definer
set search_path = ''
as $$
declare
  me public.members;
  them public.members;
  conv uuid;
  unread_before boolean;
  wants boolean;
begin
  select * into me from public.members where user_id = auth.uid();
  if me.id is null or me.status not in ('active', 'paused') then
    raise exception 'Only members with a listing can send messages' using errcode = '42501';
  end if;
  select * into them from public.members where id = p_to;
  if them.id is null or them.id = me.id or them.status not in ('active', 'paused') or them.deleted_at is not null then
    raise exception 'That member can''t receive messages' using errcode = 'P0002';
  end if;
  if length(trim(coalesce(p_body, ''))) = 0 or length(p_body) > 5000 then
    raise exception 'Write a message of up to 5,000 characters' using errcode = 'check_violation';
  end if;
  if (select count(*) from public.messages
       where sender_id = me.id and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many messages. Please try again later.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;

  insert into public.conversations (member_a, member_b)
  values (least(me.id, them.id), greatest(me.id, them.id))
  on conflict (member_a, member_b) do update set last_message_at = now()
  returning id into conv;

  select exists (select 1 from public.messages m
                  where m.conversation_id = conv and m.sender_id = me.id and m.read_at is null)
    into unread_before;
  insert into public.messages (conversation_id, sender_id, body) values (conv, me.id, trim(p_body));

  select coalesce((select p.new_message from public.email_prefs p where p.member_id = them.id), true) into wants;
  return query select conv, (wants and not unread_before), them.email::text, them.first_name;
end;
$$;

grant execute on function public.send_message(uuid, text) to authenticated;

create function public.mark_conversation_read(p_conversation_id uuid)
returns void
language sql security definer
set search_path = ''
as $$
  update public.messages set read_at = now()
   where conversation_id = p_conversation_id
     and read_at is null
     and sender_id <> private.current_member_id()
     and private.in_conversation(p_conversation_id);
$$;

grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- The portal's notification bubble: unread messages plus unread inquiries.
create function public.unread_counts()
returns table (messages bigint, inquiries bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    (select count(*) from public.messages m
       join public.conversations c on c.id = m.conversation_id
      where private.current_member_id() in (c.member_a, c.member_b)
        and m.sender_id <> private.current_member_id()
        and m.read_at is null),
    (select count(*) from public.inquiries i
      where i.member_id = private.current_member_id() and i.read_at is null)
$$;

grant execute on function public.unread_counts() to authenticated;

-- A deleted profile takes the messages visitors sent it along.
create function private.members_after_delete_profile() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    delete from public.inquiries where member_id = new.id;
  end if;
  return new;
end;
$$;

create trigger members_after_delete_profile after update of deleted_at on public.members
  for each row execute function private.members_after_delete_profile();

------------------------------------------------------------------------------
-- 3. A second admin approves edits to someone else's live listing
------------------------------------------------------------------------------

create function private.member_is_live(p_member_id uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where id = p_member_id and status in ('active', 'paused'))
$$;

-- Admins can no longer change a live listing that isn't theirs directly:
-- they propose the change, and another admin approves it. Listings still
-- going through Approvals (draft, sent back, pending) stay directly editable.
-- The super admin's edits go live straight away (and are still logged in
-- listing_edits, with Undo).
drop policy "Members edit their own listing; admins edit any" on public.members;
create policy "Members edit their own listing; admins edit ones not yet live" on public.members
  for update to authenticated
  using (user_id = (select auth.uid())
         or (select private.is_super_admin())
         or ((select private.is_admin()) and status not in ('active', 'paused')))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy "Add a business to your own listing" on public.businesses;
drop policy "Edit businesses on your own listing" on public.businesses;
drop policy "Remove a business from your own listing" on public.businesses;

create policy "Add a business to your own listing" on public.businesses
  for insert to authenticated
  with check (private.owns_member(member_id)
              or (select private.is_super_admin())
              or ((select private.is_admin()) and not private.member_is_live(member_id)));
create policy "Edit businesses on your own listing" on public.businesses
  for update to authenticated
  using (private.owns_member(member_id)
         or (select private.is_super_admin())
              or ((select private.is_admin()) and not private.member_is_live(member_id)))
  with check (private.owns_member(member_id)
              or (select private.is_super_admin())
              or ((select private.is_admin()) and not private.member_is_live(member_id)));
create policy "Remove a business from your own listing" on public.businesses
  for delete to authenticated
  using (private.owns_member(member_id)
         or (select private.is_super_admin())
              or ((select private.is_admin()) and not private.member_is_live(member_id)));

create type public.change_status as enum ('pending', 'approved', 'rejected', 'withdrawn');

-- kind 'profile': changes holds members columns (About you).
-- kind 'businesses': changes = { member: {phone, onepagerr_url, layout},
--   businesses: [{id or null, name, about, ...}] } in display order; a
--   business left out is removed.
create table public.listing_changes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  proposed_by uuid references public.members (id) on delete set null,
  kind text not null check (kind in ('profile', 'businesses')),
  changes jsonb not null,
  before jsonb not null,
  status public.change_status not null default 'pending',
  decided_by uuid references public.members (id) on delete set null,
  decided_at timestamptz,
  note text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now()
);

create index listing_changes_pending_idx on public.listing_changes (created_at) where status = 'pending';

alter table public.listing_changes enable row level security;

grant select on public.listing_changes to authenticated;

create policy "Admins see proposed listing changes" on public.listing_changes
  for select to authenticated using ((select private.is_admin()));

-- Saves an admin's edit to a live listing for a second admin to approve.
create function public.propose_listing_change(p_member_id uuid, p_kind text, p_changes jsonb)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  m public.members;
  before_value jsonb;
  new_id uuid;
begin
  select * into m from public.members where id = p_member_id;
  if m.id is null or m.status not in ('active', 'paused') then
    raise exception 'Only a live listing needs a second admin' using errcode = 'P0002';
  end if;
  if m.id = me then
    raise exception 'Edit your own listing from your portal' using errcode = 'check_violation';
  end if;
  if p_kind = 'profile' then
    before_value := to_jsonb(m);
  elsif p_kind = 'businesses' then
    before_value := jsonb_build_object(
      'member', jsonb_build_object('phone', m.phone, 'onepagerr_url', m.onepagerr_url, 'layout', m.layout),
      'businesses', coalesce((select jsonb_agg(to_jsonb(b) order by b.position)
                                from public.businesses b where b.member_id = m.id), '[]'::jsonb));
  else
    raise exception 'Unknown kind of change' using errcode = 'check_violation';
  end if;
  insert into public.listing_changes (member_id, proposed_by, kind, changes, before)
  values (m.id, me, p_kind, p_changes, before_value)
  returning id into new_id;
  return new_id;
end;
$$;

grant execute on function public.propose_listing_change(uuid, text, jsonb) to authenticated;

-- First come, first served: any admin but the one who proposed it.
create function public.approve_listing_change(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  c public.listing_changes;
  m public.members;
  r public.members;
  b jsonb;
  br public.businesses;
  keep uuid[] := '{}';
  pos smallint := 0;
  bid uuid;
begin
  select * into c from public.listing_changes where id = p_id for update;
  if c.id is null or c.status <> 'pending' then
    raise exception 'That change was already handled' using errcode = 'P0002';
  end if;
  if c.proposed_by = me then
    raise exception 'Another admin has to approve your edit' using errcode = '42501';
  end if;
  select * into m from public.members where id = c.member_id for update;

  if c.kind = 'profile' then
    r := jsonb_populate_record(m, c.changes);
    update public.members
       set first_name = r.first_name, last_name = r.last_name, pronunciation = r.pronunciation,
           pronouns = r.pronouns, title = r.title, city = r.city, service_area = r.service_area,
           headshot_path = r.headshot_path
     where id = m.id;
  else
    r := jsonb_populate_record(m, coalesce(c.changes -> 'member', '{}'::jsonb));
    update public.members
       set phone = r.phone, onepagerr_url = r.onepagerr_url, layout = r.layout
     where id = m.id;

    for b in select * from jsonb_array_elements(coalesce(c.changes -> 'businesses', '[]'::jsonb)) loop
      bid := nullif(b ->> 'id', '')::uuid;
      if bid is not null and exists (select 1 from public.businesses where id = bid and member_id = m.id) then
        keep := keep || bid;
      end if;
    end loop;
    delete from public.businesses where member_id = m.id and not (id = any (keep));

    for b in select * from jsonb_array_elements(coalesce(c.changes -> 'businesses', '[]'::jsonb)) loop
      pos := pos + 1;
      bid := nullif(b ->> 'id', '')::uuid;
      if bid is not null and bid = any (keep) then
        select * into br from public.businesses where id = bid;
        br := jsonb_populate_record(br, b - 'id' - 'member_id' - 'position');
        update public.businesses
           set name = br.name, about = br.about, ideal_referral = br.ideal_referral, services = br.services,
               industry_id = br.industry_id, website = br.website, brand_color = br.brand_color,
               socials = br.socials, logo_path = br.logo_path, position = pos
         where id = bid;
      else
        br := jsonb_populate_record(null::public.businesses, b - 'id' - 'position');
        insert into public.businesses
          (member_id, position, name, about, ideal_referral, services, industry_id, website,
           brand_color, socials, logo_path)
        values (m.id, pos, br.name, br.about, br.ideal_referral, coalesce(br.services, '{}'),
                br.industry_id, br.website, br.brand_color, coalesce(br.socials, '{}'::jsonb), br.logo_path)
        returning id into bid;
        -- The insert rule numbers a new business last; put it where it was placed.
        update public.businesses set position = pos where id = bid and position <> pos;
      end if;
    end loop;
  end if;

  update public.listing_changes set status = 'approved', decided_by = me, decided_at = now() where id = c.id;
end;
$$;

grant execute on function public.approve_listing_change(uuid) to authenticated;

-- Another admin rejects it, or the admin who proposed it withdraws it.
create function public.reject_listing_change(p_id uuid, p_note text default null)
returns public.listing_changes
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  c public.listing_changes;
begin
  select * into c from public.listing_changes where id = p_id for update;
  if c.id is null or c.status <> 'pending' then
    raise exception 'That change was already handled' using errcode = 'P0002';
  end if;
  update public.listing_changes
     set status = case when c.proposed_by = me then 'withdrawn' else 'rejected' end::public.change_status,
         decided_by = me, decided_at = now(), note = nullif(trim(coalesce(p_note, '')), '')
   where id = c.id
  returning * into c;
  return c;
end;
$$;

grant execute on function public.reject_listing_change(uuid, text) to authenticated;

-- The portal's conversation list. Names come through here because a paused
-- or former member's listing is otherwise hidden from other members.
create function public.my_conversations()
returns table (
  id uuid,
  other_id uuid,
  other_name text,
  other_slug text,
  other_active boolean,
  last_message_at timestamptz,
  last_body text,
  last_from_me boolean,
  unread bigint
)
language sql stable security definer
set search_path = ''
as $$
  with me as (select private.current_member_id() as id)
  select c.id,
         o.id,
         o.first_name || ' ' || o.last_name,
         o.slug,
         o.status = 'active',
         c.last_message_at,
         l.body,
         l.sender_id = me.id,
         (select count(*) from public.messages u
           where u.conversation_id = c.id and u.sender_id <> me.id and u.read_at is null)
    from public.conversations c
    cross join me
    join public.members o on o.id = case when c.member_a = me.id then c.member_b else c.member_a end
    left join lateral (select m.body, m.sender_id from public.messages m
                        where m.conversation_id = c.id order by m.created_at desc, m.id desc limit 1) l on true
   where me.id in (c.member_a, c.member_b)
   order by c.last_message_at desc
$$;

grant execute on function public.my_conversations() to authenticated;
