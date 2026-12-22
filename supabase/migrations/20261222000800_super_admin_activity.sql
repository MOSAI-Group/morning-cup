-- The super admin's "All activity" area: every referral, member-to-member
-- message and profile contact-form message, kept even after a member
-- deletes it from their own inbox.

------------------------------------------------------------------------------
-- Visitor messages are hidden, not deleted, when a member deletes them
------------------------------------------------------------------------------

alter table public.inquiries add column deleted_at timestamptz;

revoke delete on public.inquiries from authenticated;
drop policy "Members delete inquiries sent to them" on public.inquiries;
drop policy "Members read inquiries sent to them" on public.inquiries;
create policy "Members read inquiries sent to them" on public.inquiries
  for select to authenticated using (private.owns_member(member_id) and deleted_at is null);

create or replace function public.unread_counts()
returns table (messages bigint, inquiries bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    (select count(*) from public.my_conversations() c where c.unread > 0 or c.marked_unread),
    (select count(*) from public.inquiries i
      where i.member_id = private.current_member_id()
        and i.read_at is null and i.archived_at is null and i.deleted_at is null)
$$;

create or replace function public.mark_inquiry_read(p_id uuid)
returns void
language sql security definer
set search_path = ''
as $$
  update public.inquiries set read_at = now()
   where id = p_id and read_at is null and deleted_at is null and private.owns_member(member_id);
$$;

create or replace function public.update_mailbox(p_conversations uuid[], p_inquiries uuid[], p_action text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
  ids uuid[];
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_action not in ('archive', 'unarchive', 'delete', 'read', 'unread') then
    raise exception 'Unknown action' using errcode = '22023';
  end if;

  select coalesce(array_agg(c.id), '{}') into ids
    from public.conversations c
   where c.id = any (coalesce(p_conversations, '{}')) and me in (c.member_a, c.member_b);

  insert into public.conversation_states (conversation_id, member_id)
  select unnest(ids), me
  on conflict (conversation_id, member_id) do nothing;

  update public.conversation_states s
     set archived_at = case p_action when 'archive' then now() when 'unarchive' then null when 'delete' then null else s.archived_at end,
         deleted_at = case when p_action = 'delete' then now() else s.deleted_at end,
         marked_unread = case p_action when 'unread' then true when 'read' then false when 'delete' then false else s.marked_unread end
   where s.member_id = me and s.conversation_id = any (ids);

  if p_action = 'read' then
    update public.messages set read_at = now()
     where conversation_id = any (ids) and sender_id <> me and read_at is null;
  end if;

  update public.inquiries i
     set archived_at = case p_action when 'archive' then now() when 'unarchive' then null else i.archived_at end,
         read_at = case p_action when 'read' then coalesce(i.read_at, now()) when 'unread' then null else i.read_at end,
         deleted_at = case when p_action = 'delete' then now() else i.deleted_at end
   where i.id = any (coalesce(p_inquiries, '{}')) and i.member_id = me and i.deleted_at is null;
end;
$$;

-- A deleted profile hides the messages visitors sent it, rather than
-- removing them.
create or replace function private.members_after_delete_profile() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null then
    update public.inquiries set deleted_at = coalesce(deleted_at, now()) where member_id = new.id;
  end if;
  return new;
end;
$$;

------------------------------------------------------------------------------
-- Read-only views for the super admin
------------------------------------------------------------------------------

-- private.require_super_admin() (rules migration) refuses everyone else.

-- Every conversation, newest activity first. p_q matches either member's
-- name or any message text.
create function public.super_conversations(p_q text default '', p_limit int default 25, p_offset int default 0)
returns table (
  id uuid,
  member_a_name text,
  member_a_slug text,
  member_b_name text,
  member_b_slug text,
  message_count bigint,
  last_body text,
  last_at timestamptz,
  total bigint
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  like_q text := '%' || coalesce(nullif(trim(p_q), ''), '') || '%';
begin
  perform private.require_super_admin();
  return query
  with c as (
    select cv.id,
           trim(a.first_name || ' ' || a.last_name) as a_name, a.slug::text as a_slug,
           trim(b.first_name || ' ' || b.last_name) as b_name, b.slug::text as b_slug,
           (select count(*) from public.messages m where m.conversation_id = cv.id) as n,
           (select m.body from public.messages m where m.conversation_id = cv.id order by m.created_at desc limit 1) as body,
           (select max(m.created_at) from public.messages m where m.conversation_id = cv.id) as at
      from public.conversations cv
      join public.members a on a.id = cv.member_a
      join public.members b on b.id = cv.member_b
     where like_q = '%%'
        or (a.first_name || ' ' || a.last_name) ilike like_q
        or (b.first_name || ' ' || b.last_name) ilike like_q
        or exists (select 1 from public.messages m where m.conversation_id = cv.id and m.body ilike like_q)
  )
  select c.id, c.a_name, c.a_slug, c.b_name, c.b_slug, c.n, c.body, c.at, count(*) over ()
    from c
   where c.n > 0
   order by c.at desc nulls last
   limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
end;
$$;

-- One conversation in full, including what either member deleted.
create function public.super_conversation_messages(p_id uuid)
returns table (id uuid, sender_name text, sender_slug text, body text, created_at timestamptz, read_at timestamptz)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_super_admin();
  return query
  select m.id, trim(s.first_name || ' ' || s.last_name), s.slug::text, m.body, m.created_at, m.read_at
    from public.messages m
    join public.members s on s.id = m.sender_id
   where m.conversation_id = p_id
   order by m.created_at;
end;
$$;

-- Every profile contact-form message, including ones the member deleted.
create function public.super_inquiries(p_q text default '', p_limit int default 25, p_offset int default 0)
returns table (
  id uuid,
  member_name text,
  member_slug text,
  name text,
  email text,
  phone text,
  message text,
  created_at timestamptz,
  read_at timestamptz,
  deleted_at timestamptz,
  total bigint
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  like_q text := '%' || coalesce(nullif(trim(p_q), ''), '') || '%';
begin
  perform private.require_super_admin();
  return query
  select i.id, trim(m.first_name || ' ' || m.last_name), m.slug::text, i.name::text, i.email::text, i.phone::text,
         i.message, i.created_at, i.read_at, i.deleted_at, count(*) over ()
    from public.inquiries i
    join public.members m on m.id = i.member_id
   where like_q = '%%'
      or i.name ilike like_q or i.email::text ilike like_q or i.message ilike like_q
      or (m.first_name || ' ' || m.last_name) ilike like_q
   order by i.created_at desc
   limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
end;
$$;

revoke execute on function public.super_conversations(text, int, int) from public, anon;
revoke execute on function public.super_conversation_messages(uuid) from public, anon;
revoke execute on function public.super_inquiries(text, int, int) from public, anon;
grant execute on function public.super_conversations(text, int, int) to authenticated;
grant execute on function public.super_conversation_messages(uuid) to authenticated;
grant execute on function public.super_inquiries(text, int, int) to authenticated;

------------------------------------------------------------------------------
-- Share images: members whose headshot has no share image beside it yet
------------------------------------------------------------------------------

create function public.super_share_images_missing()
returns table (member_id uuid, headshot_path text)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_super_admin();
  return query
  select m.id, m.headshot_path
    from public.members m
   where m.headshot_path is not null
     and m.headshot_path !~ '^https?://'
     and m.deleted_at is null
     and not exists (
       select 1 from storage.objects o
        where o.bucket_id = 'headshots'
          and o.name = regexp_replace(m.headshot_path, '\.[^./]+$', '') || '-share.jpg'
     )
   order by m.last_name, m.first_name;
end;
$$;

revoke execute on function public.super_share_images_missing() from public, anon;
grant execute on function public.super_share_images_missing() to authenticated;
