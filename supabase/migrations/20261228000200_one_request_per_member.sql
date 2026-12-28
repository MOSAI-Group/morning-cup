-- A member's waiting edits are one request for the admins: profile and
-- business changes are decided together, and saving again adds to the
-- waiting request instead of starting a new one.

-- When a waiting edit was last changed, so an admin's decision can tell
-- whether the member added to it after the admin opened the page.
alter table public.listing_changes add column updated_at timestamptz;
update public.listing_changes set updated_at = created_at;
alter table public.listing_changes alter column updated_at set not null;
alter table public.listing_changes alter column updated_at set default now();

-- A sent-back edit stays in the member's form until they send it again or
-- discard it.
alter table public.listing_changes add column dismissed_at timestamptz;

-- Proposing again updates the waiting edit of that kind in place (same
-- request, same place in the queue) rather than replacing it.
create or replace function public.propose_listing_change(p_member_id uuid, p_kind text, p_changes jsonb)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
  m public.members;
  before_value jsonb;
  new_id uuid;
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  select * into m from public.members where id = p_member_id;
  if m.id is null or m.status not in ('active', 'paused') then
    raise exception 'Only a live listing needs approval' using errcode = 'P0002';
  end if;
  if not (private.owns_member(m.id) or private.is_admin()) then
    raise exception 'You can only edit your own listing' using errcode = '42501';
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

  -- Sending again settles anything that was sent back.
  update public.listing_changes
     set dismissed_at = now()
   where member_id = m.id and proposed_by = me and status = 'sent_back' and dismissed_at is null;

  update public.listing_changes
     set changes = p_changes, before = before_value, updated_at = now()
   where member_id = m.id and kind = p_kind and proposed_by = me and status = 'pending'
  returning id into new_id;
  if new_id is null then
    insert into public.listing_changes (member_id, proposed_by, kind, changes, before)
    values (m.id, me, p_kind, p_changes, before_value)
    returning id into new_id;
  end if;
  return new_id;
end;
$$;

-- An admin decides everything one person has waiting for one listing:
-- 'approve', 'send_back' (a note is required), 'reject', or 'clear' (an edit
-- that changed nothing). p_seen is when the admin's page last saw the
-- request; if the member added to it since, nothing is decided (MC001).
-- Returns the outcome: approved, sent_back, rejected or withdrawn.
create function public.decide_listing_changes(
  p_member_id uuid,
  p_proposed_by uuid,
  p_decision text,
  p_note text default null,
  p_seen timestamptz default null
)
returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  v_note text := nullif(trim(coalesce(p_note, '')), '');
  c public.listing_changes;
  outcome public.change_status;
  latest timestamptz;
begin
  if p_decision not in ('approve', 'send_back', 'reject', 'clear') then
    raise exception 'Unknown decision' using errcode = 'check_violation';
  end if;
  perform 1 from public.listing_changes
   where member_id = p_member_id and proposed_by is not distinct from p_proposed_by and status = 'pending'
   for update;
  if not found then
    raise exception 'That change was already handled' using errcode = 'P0002';
  end if;
  select max(updated_at) into latest from public.listing_changes
   where member_id = p_member_id and proposed_by is not distinct from p_proposed_by and status = 'pending';
  if p_seen is not null and latest > p_seen then
    raise exception 'The edit was updated after you opened it' using errcode = 'MC001';
  end if;
  if p_decision = 'send_back' and v_note is null then
    raise exception 'Write a note saying what to change' using errcode = 'check_violation';
  end if;
  if length(coalesce(v_note, '')) > 500 then
    raise exception 'Keep the note under 500 characters' using errcode = 'check_violation';
  end if;

  if p_decision = 'approve' then
    for c in select * from public.listing_changes
              where member_id = p_member_id and proposed_by is not distinct from p_proposed_by and status = 'pending'
              order by created_at loop
      perform public.approve_listing_change(c.id);
    end loop;
    return 'approved';
  end if;

  if p_proposed_by = me then
    -- An admin can't send back or reject their own edit, only withdraw it.
    if p_decision = 'send_back' then
      raise exception 'Another admin has to decide your edit' using errcode = '42501';
    end if;
    outcome := 'withdrawn';
  elsif p_decision = 'send_back' then
    outcome := 'sent_back';
  else
    outcome := 'rejected';
  end if;
  update public.listing_changes
     set status = outcome, decided_by = me, decided_at = now(),
         note = case when p_decision = 'clear' then 'Nothing changed' else v_note end
   where member_id = p_member_id and proposed_by is not distinct from p_proposed_by and status = 'pending';
  return outcome::text;
end;
$$;

revoke execute on function public.decide_listing_changes(uuid, uuid, text, text, timestamptz) from public, anon;
grant execute on function public.decide_listing_changes(uuid, uuid, text, text, timestamptz) to authenticated;

-- A member discards edits an admin sent back, and starts again from their
-- live listing.
create function public.dismiss_sent_back_changes()
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
begin
  update public.listing_changes
     set dismissed_at = now()
   where proposed_by = me and member_id = me and status = 'sent_back' and dismissed_at is null;
end;
$$;

revoke execute on function public.dismiss_sent_back_changes() from public, anon;
grant execute on function public.dismiss_sent_back_changes() to authenticated;

-- Edit history: one line per request (an edit to the profile and to the
-- businesses, decided together, is one line).
drop function public.admin_edit_history(int, int);
create function public.admin_edit_history(p_limit int default 30, p_offset int default 0)
returns table (
  member_id uuid,
  member_name text,
  member_slug text,
  edited_by text,
  self_edit boolean,
  edited_at timestamptz,
  outcome text,
  decided_by text,
  decided_at timestamptz,
  note text,
  fields int,
  total bigint
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  with rows as (
    select c.member_id,
           c.proposed_by as editor,
           max(c.updated_at) as edited_at,
           c.status::text as outcome,
           c.decided_by as decider,
           c.decided_at,
           max(c.note) as note,
           null::int as fields
      from public.listing_changes c
     group by c.member_id, c.proposed_by, c.status, c.decided_by, c.decided_at,
              -- Withdrawn edits were withdrawn one at a time, so each is its own line.
              case when c.status = 'withdrawn' then c.id end
    union all
    select e.member_id,
           e.actor_id,
           min(e.created_at),
           'direct',
           e.actor_id,
           min(e.created_at),
           null,
           count(*)::int
      from public.listing_edits e
      join public.members a on a.id = e.actor_id
     where (e.actor_id <> e.member_id or a.role in ('admin', 'super_admin'))
       and not exists (select 1 from public.listing_changes c
                        where c.member_id = e.member_id and c.status = 'approved'
                          and c.decided_at = e.created_at)
     group by e.member_id, e.actor_id, e.created_at
  )
  select r.member_id,
         coalesce(trim(m.first_name || ' ' || m.last_name), 'A former member'),
         m.slug,
         coalesce(trim(ed.first_name || ' ' || ed.last_name), 'A former admin'),
         r.editor is not distinct from r.member_id,
         r.edited_at,
         r.outcome,
         case when r.decider is null then null
              else coalesce(trim(de.first_name || ' ' || de.last_name), 'A former admin') end,
         r.decided_at,
         r.note,
         r.fields,
         count(*) over ()
    from rows r
    left join public.members m on m.id = r.member_id
    left join public.members ed on ed.id = r.editor
    left join public.members de on de.id = r.decider
   order by coalesce(r.decided_at, r.edited_at) desc
   limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end;
$$;

revoke execute on function public.admin_edit_history(int, int) from public, anon;
grant execute on function public.admin_edit_history(int, int) to authenticated;
