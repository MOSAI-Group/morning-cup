-- Messages from Morning Cup (the admins) to members, kept apart from
-- member-to-member messages. Each is a thread with a subject. A
-- "notification" is one-way; a "conversation" lets the member reply, and
-- every admin sees the reply. Members only ever see their own threads.

create table public.admin_threads (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  subject text not null check (length(trim(subject)) between 1 and 150),
  kind text not null check (kind in ('notice', 'conversation')),
  created_by uuid references public.members (id) on delete set null,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  member_read_at timestamptz,
  admin_read_at timestamptz
);

create index admin_threads_member_idx on public.admin_threads (member_id, last_at desc);
create index admin_threads_last_idx on public.admin_threads (last_at desc);

create table public.admin_posts (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.admin_threads (id) on delete cascade,
  author_id uuid references public.members (id) on delete set null,
  from_admin boolean not null,
  body text not null check (length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index admin_posts_thread_idx on public.admin_posts (thread_id, created_at);

alter table public.admin_threads enable row level security;
alter table public.admin_posts enable row level security;
grant select on public.admin_threads, public.admin_posts to authenticated;

create policy "Admins see every thread; members see their own" on public.admin_threads
  for select to authenticated
  using ((select private.is_admin()) or private.owns_member(member_id));
create policy "Posts of threads you can see" on public.admin_posts
  for select to authenticated
  using (exists (select 1 from public.admin_threads t where t.id = thread_id
                  and ((select private.is_admin()) or private.owns_member(t.member_id))));

-- An admin sends a message to one or more members (live or paused listings).
-- Returns who to email.
create function public.admin_send_message(p_member_ids uuid[], p_subject text, p_body text, p_kind text)
returns table (thread_id uuid, member_id uuid, email text, first_name text)
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  s text := trim(coalesce(p_subject, ''));
  b text := trim(coalesce(p_body, ''));
  r record;
  t uuid;
begin
  if p_kind not in ('notice', 'conversation') then
    raise exception 'Unknown kind' using errcode = '22023';
  end if;
  if length(s) = 0 or length(s) > 150 or length(b) = 0 or length(b) > 5000 then
    raise exception 'Write a subject and a message' using errcode = '23514';
  end if;
  for r in
    select m.id, m.email::text as email, m.first_name
      from public.members m
     where m.id = any (p_member_ids) and m.status in ('active', 'paused') and m.deleted_at is null
  loop
    insert into public.admin_threads (member_id, subject, kind, created_by, admin_read_at)
      values (r.id, s, p_kind, me, now()) returning id into t;
    insert into public.admin_posts (thread_id, author_id, from_admin, body) values (t, me, true, b);
    thread_id := t; member_id := r.id; email := r.email; first_name := r.first_name;
    return next;
  end loop;
end;
$$;

-- A reply in a thread: by an admin (any thread), or by the member (their own
-- conversation, not a notification).
create function public.reply_admin_thread(p_thread_id uuid, p_body text)
returns table (from_admin boolean, member_email text, member_first_name text, member_name text, subject text)
language plpgsql security definer
set search_path = ''
as $$
declare
  t public.admin_threads;
  b text := trim(coalesce(p_body, ''));
  mine boolean;
  m public.members;
begin
  select * into t from public.admin_threads where id = p_thread_id;
  if t.id is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if length(b) = 0 or length(b) > 5000 then
    raise exception 'Write a message' using errcode = '23514';
  end if;
  mine := private.owns_member(t.member_id);
  select * into m from public.members where id = t.member_id;
  if mine then
    if t.kind <> 'conversation' then
      raise exception 'Replies aren''t open on a notification' using errcode = '42501';
    end if;
    insert into public.admin_posts (thread_id, author_id, from_admin, body) values (t.id, t.member_id, false, b);
    update public.admin_threads set last_at = now(), member_read_at = now(), admin_read_at = null where id = t.id;
    from_admin := false;
  elsif private.is_admin() then
    insert into public.admin_posts (thread_id, author_id, from_admin, body)
      values (t.id, private.current_member_id(), true, b);
    update public.admin_threads set last_at = now(), admin_read_at = now(), member_read_at = null where id = t.id;
    from_admin := true;
  else
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  member_email := m.email::text; member_first_name := m.first_name;
  member_name := m.first_name || ' ' || m.last_name; subject := t.subject;
  return next;
end;
$$;

-- Opening a thread marks it read: for the member if it's theirs, else for
-- the admins.
create function public.read_admin_thread(p_thread_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.admin_threads where id = p_thread_id and private.owns_member(member_id)) then
    update public.admin_threads set member_read_at = now() where id = p_thread_id and member_read_at is null;
  elsif private.is_admin() then
    update public.admin_threads set admin_read_at = now() where id = p_thread_id and admin_read_at is null;
  end if;
end;
$$;

-- Unread threads: the member's own (for their Messages bubble), and member
-- replies no admin has read yet (0 unless the caller is an admin).
create function public.admin_thread_unread()
returns table (mine bigint, for_admins bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    (select count(*) from public.admin_threads
      where member_id = private.current_member_id() and member_read_at is null),
    case when private.is_admin()
      then (select count(*) from public.admin_threads where admin_read_at is null)
      else 0 end
$$;

revoke execute on function public.admin_send_message(uuid[], text, text, text) from public, anon;
revoke execute on function public.reply_admin_thread(uuid, text) from public, anon;
revoke execute on function public.read_admin_thread(uuid) from public, anon;
revoke execute on function public.admin_thread_unread() from public, anon;
grant execute on function public.admin_send_message(uuid[], text, text, text) to authenticated;
grant execute on function public.reply_admin_thread(uuid, text) to authenticated;
grant execute on function public.read_admin_thread(uuid) to authenticated;
grant execute on function public.admin_thread_unread() to authenticated;
