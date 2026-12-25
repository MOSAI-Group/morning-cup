-- Weekly Asks: each member can post one short Ask a week ("looking for an
-- intro to a commercial landlord downtown"). The Monday email features up to
-- 8 of them, the same for everyone; the rest are on the Asks page. Members
-- only: never shown to visitors.
--
-- An Ask is "open" until a Monday email goes out, then belongs to that
-- week's list (sent_on) until the next one.

create table public.asks (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_on date,                -- the Monday email it went out with
  featured boolean not null default false, -- one of that email's 8
  removed_at timestamptz,
  removed_by uuid references public.members (id) on delete set null,
  removed_reason text check (length(removed_reason) <= 500)
);

-- One open Ask per member at a time.
create unique index asks_one_open on public.asks (member_id) where sent_on is null and removed_at is null;
create index asks_sent_on on public.asks (sent_on desc);

alter table public.asks enable row level security;

-- Signed-in members and admins see Asks from active members (and their own).
create policy "Members read Asks" on public.asks for select to authenticated
  using (
    member_id = (select private.current_member_id())
    or (select private.is_admin())
    or (
      removed_at is null
      and exists (select 1 from public.members m where m.id = (select private.current_member_id()) and m.status in ('active', 'paused'))
      and exists (select 1 from public.members m where m.id = asks.member_id and m.status = 'active' and m.deleted_at is null)
    )
  );
grant select on public.asks to authenticated;

-- A member writes, changes or takes back their open Ask.
create function public.save_my_ask(p_body text) returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
  b text := btrim(coalesce(p_body, ''));
  id uuid;
begin
  if me is null or not exists (select 1 from public.members where members.id = me and status = 'active') then
    raise exception 'Only active members can post an Ask' using errcode = '42501';
  end if;
  if b = '' or length(b) > 280 then
    raise exception 'An Ask is 1 to 280 characters' using errcode = 'check_violation';
  end if;
  update public.asks set body = b, updated_at = now()
   where member_id = me and sent_on is null and removed_at is null
  returning asks.id into id;
  if id is null then
    insert into public.asks (member_id, body) values (me, b) returning asks.id into id;
  end if;
  return id;
end;
$$;

create function public.delete_my_ask() returns void
language sql security definer
set search_path = ''
as $$
  delete from public.asks
   where member_id = private.current_member_id() and sent_on is null and removed_at is null;
$$;

-- An admin takes an Ask down, with a reason.
create function public.remove_ask(p_id uuid, p_reason text) returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only admins can remove an Ask' using errcode = '42501';
  end if;
  update public.asks
     set removed_at = now(), removed_by = private.current_member_id(), removed_reason = nullif(btrim(p_reason), '')
   where id = p_id and removed_at is null;
  if not found then
    raise exception 'That Ask was already removed' using errcode = 'P0002';
  end if;
end;
$$;

-- The Monday email: closes the week's open Asks and picks the 8 to feature,
-- members featured longest ago (or never) first, then the earliest posted.
-- Returns every Ask that went out, featured ones first. Scheduled job only.
create function public.send_week_asks(p_on date, p_feature int default 8)
returns table (id uuid, member_id uuid, body text, featured boolean)
language plpgsql security definer
set search_path = ''
as $$
begin
  return query
  with open as (
    select a.id, a.member_id, a.created_at,
           (select max(p.sent_on) from public.asks p where p.member_id = a.member_id and p.featured) as last_featured
      from public.asks a
      join public.members m on m.id = a.member_id and m.status = 'active' and m.deleted_at is null
     where a.sent_on is null and a.removed_at is null
  ), ranked as (
    select o.id, row_number() over (order by o.last_featured nulls first, o.created_at) as n from open o
  ), done as (
    update public.asks a set sent_on = p_on, featured = r.n <= p_feature
      from ranked r where r.id = a.id
    returning a.id, a.member_id, a.body, a.featured, r.n
  )
  select d.id, d.member_id, d.body, d.featured from done d order by d.n;
end;
$$;

revoke execute on function public.save_my_ask(text), public.delete_my_ask(), public.remove_ask(uuid, text) from public, anon;
grant execute on function public.save_my_ask(text), public.delete_my_ask(), public.remove_ask(uuid, text) to authenticated;
revoke execute on function public.send_week_asks(date, int) from public, anon, authenticated;
grant execute on function public.send_week_asks(date, int) to service_role;
