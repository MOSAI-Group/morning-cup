-- Messages from Morning Cup become "notifications": one kind, with a switch
-- for whether the member can reply, which admins can change at any time.
-- Admins no longer write a subject: a notification is just its message, and
-- the "subject" column keeps a short preview of it for lists. Ones already
-- sent keep the subject they were sent with.
-- Ones already sent keep their behaviour: a conversation allows replies, a
-- notice doesn't.

alter table public.admin_threads add column allow_replies boolean not null default false;
update public.admin_threads set allow_replies = (kind = 'conversation');

drop function public.admin_send_message(uuid[], text, text, text);
drop function public.reply_admin_thread(uuid, text);
alter table public.admin_threads drop column kind;

-- An admin sends a notification to one or more members (live or paused).
-- Returns who to email.
create function public.admin_send_notification(p_member_ids uuid[], p_body text, p_allow_replies boolean)
returns table (thread_id uuid, member_id uuid, email text, first_name text)
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  b text := trim(coalesce(p_body, ''));
  first_line text := trim(split_part(b, E'\n', 1));
  s text := case when length(first_line) > 90 then rtrim(left(first_line, 88)) || '…' else first_line end;
  r record;
  t uuid;
begin
  if length(b) = 0 or length(b) > 5000 then
    raise exception 'Write a message' using errcode = '23514';
  end if;
  for r in
    select m.id, m.email::text as email, m.first_name
      from public.members m
     where m.id = any (p_member_ids) and m.status in ('active', 'paused') and m.deleted_at is null
  loop
    insert into public.admin_threads (member_id, subject, allow_replies, created_by, admin_read_at)
      values (r.id, s, coalesce(p_allow_replies, false), me, now()) returning id into t;
    insert into public.admin_posts (thread_id, author_id, from_admin, body) values (t, me, true, b);
    thread_id := t; member_id := r.id; email := r.email; first_name := r.first_name;
    return next;
  end loop;
end;
$$;

-- Admins turn replies on or off for a notification, sent or not.
create function public.set_admin_thread_replies(p_thread_id uuid, p_allow boolean)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.admin_threads set allow_replies = coalesce(p_allow, false) where id = p_thread_id;
  if not found then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
end;
$$;

-- A reply: by an admin (any notification), or by the member (their own, when
-- replies are on).
create function public.reply_admin_thread(p_thread_id uuid, p_body text)
returns table (from_admin boolean, member_email text, member_first_name text, member_name text, subject text, allow_replies boolean)
language plpgsql security definer
set search_path = ''
as $$
declare
  t public.admin_threads;
  b text := trim(coalesce(p_body, ''));
  m public.members;
begin
  select * into t from public.admin_threads where id = p_thread_id;
  if t.id is null then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if length(b) = 0 or length(b) > 5000 then
    raise exception 'Write a message' using errcode = '23514';
  end if;
  select * into m from public.members where id = t.member_id;
  if private.owns_member(t.member_id) then
    if not t.allow_replies then
      raise exception 'Replies aren''t open on this notification' using errcode = '42501';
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
  member_name := m.first_name || ' ' || m.last_name; subject := t.subject; allow_replies := t.allow_replies;
  return next;
end;
$$;

revoke execute on function public.admin_send_notification(uuid[], text, boolean) from public, anon;
revoke execute on function public.set_admin_thread_replies(uuid, boolean) from public, anon;
revoke execute on function public.reply_admin_thread(uuid, text) from public, anon;
grant execute on function public.admin_send_notification(uuid[], text, boolean) to authenticated;
grant execute on function public.set_admin_thread_replies(uuid, boolean) to authenticated;
grant execute on function public.reply_admin_thread(uuid, text) to authenticated;
