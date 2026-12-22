-- Sign-in log for the super admin (tech support): one record per stretch of
-- signed-in activity. A record starts at a sign-in, or when someone comes
-- back after 30 minutes away, and its "last active" time moves while they
-- keep using the site. Which pages they open is not recorded.

create table public.access_sessions (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  signed_in boolean not null default false, -- started by a sign-in link
  device text check (length(device) <= 80)
);

create index access_sessions_member_idx on public.access_sessions (member_id, last_seen_at desc);
create index access_sessions_started_idx on public.access_sessions (started_at desc);

-- No direct access: only the functions below read or write it.
alter table public.access_sessions enable row level security;

create function public.record_activity(p_device text default null, p_signed_in boolean default false)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
  latest public.access_sessions;
begin
  if me is null then
    return;
  end if;

  select * into latest
    from public.access_sessions s
   where s.member_id = me
   order by s.last_seen_at desc
   limit 1;

  if not p_signed_in and latest.id is not null and latest.last_seen_at > now() - interval '30 minutes' then
    -- Still the same stretch of activity; write at most once a minute.
    if latest.last_seen_at < now() - interval '1 minute' then
      update public.access_sessions set last_seen_at = now() where id = latest.id;
    end if;
    return;
  end if;

  insert into public.access_sessions (member_id, signed_in, device)
  values (me, p_signed_in, left(nullif(trim(p_device), ''), 80));

  -- Kept for 12 months.
  delete from public.access_sessions
   where member_id = me and last_seen_at < now() - interval '12 months';
end;
$$;

revoke execute on function public.record_activity(text, boolean) from public, anon;
grant execute on function public.record_activity(text, boolean) to authenticated;

-- Recent activity, newest first. p_member narrows it to one person.
create function public.super_access_log(p_member uuid default null, p_limit int default 50, p_offset int default 0)
returns table (
  id bigint,
  member_id uuid,
  member_name text,
  member_slug text,
  member_role text,
  started_at timestamptz,
  last_seen_at timestamptz,
  signed_in boolean,
  device text,
  total bigint
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_super_admin();
  return query
  select s.id, m.id, trim(m.first_name || ' ' || m.last_name), m.slug::text, m.role::text,
         s.started_at, s.last_seen_at, s.signed_in, s.device, count(*) over ()
    from public.access_sessions s
    join public.members m on m.id = s.member_id
   where p_member is null or s.member_id = p_member
   order by s.started_at desc
   limit greatest(1, least(p_limit, 200)) offset greatest(0, p_offset);
end;
$$;

-- One line per person who has been active: when they were last active and
-- how many times in the last 30 days.
create function public.super_access_people()
returns table (
  member_id uuid,
  member_name text,
  member_slug text,
  member_role text,
  last_seen_at timestamptz,
  visits_30d bigint,
  sign_ins_30d bigint,
  last_device text
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_super_admin();
  return query
  select m.id, trim(m.first_name || ' ' || m.last_name), m.slug::text, m.role::text,
         max(s.last_seen_at),
         count(*) filter (where s.started_at > now() - interval '30 days'),
         count(*) filter (where s.signed_in and s.started_at > now() - interval '30 days'),
         (array_agg(s.device order by s.last_seen_at desc))[1]
    from public.access_sessions s
    join public.members m on m.id = s.member_id
   group by m.id
   order by max(s.last_seen_at) desc;
end;
$$;

revoke execute on function public.super_access_log(uuid, int, int) from public, anon;
revoke execute on function public.super_access_people() from public, anon;
grant execute on function public.super_access_log(uuid, int, int) to authenticated;
grant execute on function public.super_access_people() to authenticated;
