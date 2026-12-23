-- Chain of custody:
--  * member_events: every step of a join application (submitted,
--    sent back with the note, resubmitted, approved, declined) and who did it.
--  * admin_edit_history(): every admin edit to someone else's live listing,
--    with who made it and who approved or rejected it.
--  * email_contents: a copy of what each email said, for the super admin's
--    email log.

------------------------------------------------------------------------------
-- Join applications
------------------------------------------------------------------------------

create table public.member_events (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  action text not null check (action in ('submitted', 'resubmitted', 'sent_back', 'approved', 'declined', 'removed', 'reinstated')),
  actor_id uuid references public.members (id) on delete set null,
  note text check (note is null or length(note) <= 2000),
  created_at timestamptz not null default now()
);

create index member_events_member_idx on public.member_events (member_id, created_at);
create index member_events_created_idx on public.member_events (created_at desc);

alter table public.member_events enable row level security;
grant select on public.member_events to authenticated;
create policy "Admins see member history" on public.member_events
  for select to authenticated using ((select private.is_admin()));

-- What's already known about earlier applications.
insert into public.member_events (member_id, action, actor_id, created_at)
  select id, 'submitted', id, submitted_at from public.members where submitted_at is not null;
insert into public.member_events (member_id, action, actor_id, created_at)
  select id, 'approved', approved_by, approved_at from public.members where approved_at is not null;
insert into public.member_events (member_id, action, actor_id, note, created_at)
  select id, 'sent_back', null, admin_note, updated_at
    from public.members where status = 'sent_back' and admin_note is not null;

create or replace function public.submit_listing()
returns public.member_status
language plpgsql security definer
set search_path = ''
as $$
declare
  me public.members;
begin
  select * into me from public.members where user_id = auth.uid() for update;
  if me.id is null then
    raise exception 'You have no listing yet' using errcode = 'P0002';
  end if;
  if me.status not in ('draft', 'sent_back') then
    raise exception 'This listing can''t be submitted while it is %', me.status
      using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.businesses where member_id = me.id) then
    raise exception 'Add at least one business before submitting' using errcode = 'check_violation';
  end if;

  update public.members
     set status = 'pending',
         submitted_at = now(),
         wording_flags = private.listing_wording_flags(me.id)
   where id = me.id;
  insert into public.member_events (member_id, action, actor_id)
    values (me.id, case when me.status = 'sent_back' then 'resubmitted' else 'submitted' end, me.id);
  return 'pending';
end;
$$;

create or replace function public.approve_listing(p_member_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  admin_id uuid := private.require_admin();
begin
  update public.members
     set status = 'active', approved_at = now(), approved_by = admin_id, admin_note = null
   where id = p_member_id and status = 'pending';
  if not found then
    raise exception 'This listing is no longer waiting for approval' using errcode = 'P0002';
  end if;
  insert into public.member_events (member_id, action, actor_id) values (p_member_id, 'approved', admin_id);
end;
$$;

create or replace function public.send_back_listing(p_member_id uuid, p_note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  admin_id uuid := private.require_admin();
begin
  if coalesce(trim(p_note), '') = '' then
    raise exception 'Add a note saying what to change' using errcode = 'check_violation';
  end if;
  update public.members
     set status = 'sent_back', admin_note = trim(p_note)
   where id = p_member_id and status = 'pending';
  if not found then
    raise exception 'This listing is no longer waiting for approval' using errcode = 'P0002';
  end if;
  insert into public.member_events (member_id, action, actor_id, note)
    values (p_member_id, 'sent_back', admin_id, trim(p_note));
end;
$$;

-- Not approved. The listing never goes live; the note (optional) is kept
-- and included in the email to the applicant.
create function public.decline_listing(p_member_id uuid, p_note text default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  admin_id uuid := private.require_admin();
  n text := nullif(trim(coalesce(p_note, '')), '');
begin
  update public.members
     set status = 'declined', admin_note = n
   where id = p_member_id and status = 'pending';
  if not found then
    raise exception 'This listing is no longer waiting for approval' using errcode = 'P0002';
  end if;
  insert into public.member_events (member_id, action, actor_id, note)
    values (p_member_id, 'declined', admin_id, n);
end;
$$;

grant execute on function public.decline_listing(uuid, text) to authenticated;

------------------------------------------------------------------------------
-- Removing a member (and reinstating one)
------------------------------------------------------------------------------

-- An admin removes a member, with a reason. The listing leaves the directory
-- and the person can no longer use the member area or join again with that
-- email address. Only the super admin can remove an admin, and nobody can
-- remove the super admin or themselves.
create function public.remove_member(p_member_id uuid, p_reason text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  m public.members;
  r text := nullif(trim(coalesce(p_reason, '')), '');
begin
  if r is null then
    raise exception 'Give the reason for removing them' using errcode = 'check_violation';
  end if;
  select * into m from public.members where id = p_member_id for update;
  if m.id is null or m.status in ('archived', 'removed') then
    raise exception 'That member can''t be removed' using errcode = 'P0002';
  end if;
  if m.id = me then
    raise exception 'You can''t remove yourself' using errcode = '42501';
  end if;
  if m.role = 'super_admin' then
    raise exception 'The super admin can''t be removed' using errcode = '42501';
  end if;
  if m.role = 'admin' and not private.is_super_admin() then
    raise exception 'Only the super admin can remove an admin' using errcode = '42501';
  end if;

  update public.members set status = 'removed', role = 'member' where id = m.id;
  insert into public.member_events (member_id, action, actor_id, note) values (m.id, 'removed', me, r);
end;
$$;

-- Undoes a removal, with a note. An approved listing goes live again; one
-- that was never approved goes back to the approval queue.
create function public.reinstate_member(p_member_id uuid, p_note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  n text := nullif(trim(coalesce(p_note, '')), '');
begin
  if n is null then
    raise exception 'Give the reason for reinstating them' using errcode = 'check_violation';
  end if;
  update public.members
     set status = case when approved_at is not null then 'active' else 'pending' end::public.member_status
   where id = p_member_id and status = 'removed';
  if not found then
    raise exception 'That member isn''t removed' using errcode = 'P0002';
  end if;
  insert into public.member_events (member_id, action, actor_id, note) values (p_member_id, 'reinstated', me, n);
end;
$$;

grant execute on function public.remove_member(uuid, text) to authenticated;
grant execute on function public.reinstate_member(uuid, text) to authenticated;

create or replace function public.delete_own_profile()
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  me public.members;
  logos jsonb;
begin
  select * into me from public.members where user_id = auth.uid() for update;
  if me.id is null then
    raise exception 'Sign in to delete your profile' using errcode = '42501';
  end if;
  -- A removed member's record stays, so they can't simply sign up again;
  -- deletion requests from them are handled by email.
  if me.status = 'removed' then
    raise exception 'Your listing was removed. Email us to have your details deleted.'
      using errcode = 'check_violation';
  end if;
  if me.role = 'super_admin' then
    raise exception 'Hand super admin to another member before deleting your profile'
      using errcode = 'check_violation';
  end if;

  select coalesce(jsonb_agg(b.logo_path) filter (where b.logo_path is not null), '[]'::jsonb)
    into logos
    from public.businesses b where b.member_id = me.id;

  -- Not edits to a live listing, so they stay out of the edit log.
  perform set_config('app.skip_edit_log', 'on', true);
  delete from public.businesses where member_id = me.id;
  delete from public.slug_redirects where member_id = me.id;
  delete from public.email_prefs where member_id = me.id;

  update public.members
     set status = 'archived',
         role = 'member',
         deleted_at = now(),
         user_id = null,
         slug = 'former-' || replace(me.id::text, '-', ''),
         email = 'former-' || me.id || '@deleted.invalid',
         pronunciation = null,
         pronouns = null,
         title = null,
         headshot_path = null,
         phone = null,
         city = null,
         service_area = null,
         onepagerr_url = null,
         admin_note = null,
         wording_flags = '{}'
   where id = me.id;

  return jsonb_build_object(
    'user_id', me.user_id,
    'headshot_path', me.headshot_path,
    'logo_paths', logos);
end;
$$;

------------------------------------------------------------------------------
-- Admin edits to someone else's live listing
------------------------------------------------------------------------------

-- One row per edit: second-admin edits (proposed, then approved, rejected or
-- withdrawn) and the super admin's own edits, which go live at once. A
-- super admin edit is recognised in the edit log as an edit by someone
-- other than the member that wasn't the applying of an approved change
-- (that happens in the same transaction, so the times are identical).
create function public.admin_edit_history(p_limit int default 30, p_offset int default 0)
returns table (
  member_id uuid,
  member_name text,
  member_slug text,
  edited_by text,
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
           c.created_at as edited_at,
           c.status::text as outcome,
           c.decided_by as decider,
           c.decided_at,
           c.note,
           null::int as fields
      from public.listing_changes c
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
     where e.actor_id is not null and e.actor_id <> e.member_id
       and not exists (select 1 from public.listing_changes c
                        where c.member_id = e.member_id and c.status = 'approved'
                          and c.decided_at = e.created_at)
     group by e.member_id, e.actor_id, e.created_at
  )
  select r.member_id,
         coalesce(trim(m.first_name || ' ' || m.last_name), 'A former member'),
         m.slug,
         coalesce(trim(ed.first_name || ' ' || ed.last_name), 'A former admin'),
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

grant execute on function public.admin_edit_history(int, int) to authenticated;

------------------------------------------------------------------------------
-- Copies of emails, for the super admin's email log
------------------------------------------------------------------------------

-- One copy per email written; a batch (the Monday reminder) shares one copy,
-- with {{params.firstName}} left in, filled from to_name when shown.
create table public.email_contents (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  html text not null,
  created_at timestamptz not null default now()
);

alter table public.email_contents enable row level security;
-- No policies: read only through super_email().

alter table public.email_log
  add column to_name text,
  add column content_id uuid references public.email_contents (id) on delete set null;

create function public.super_email_log(p_q text default '', p_limit int default 50, p_offset int default 0)
returns table (
  id bigint,
  to_email text,
  to_name text,
  template text,
  subject text,
  status text,
  created_at timestamptz,
  has_copy boolean,
  total bigint
)
language plpgsql stable security definer
set search_path = ''
as $$
declare
  q text := '%' || coalesce(trim(p_q), '') || '%';
begin
  perform private.require_super_admin();
  return query
    select l.id, l.to_email, l.to_name, l.template, c.subject, l.status, l.created_at,
           c.id is not null, count(*) over ()
      from public.email_log l
      left join public.email_contents c on c.id = l.content_id
     where coalesce(trim(p_q), '') = ''
        or l.to_email ilike q or l.to_name ilike q or l.template ilike q or c.subject ilike q
     order by l.created_at desc, l.id desc
     limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end;
$$;

create function public.super_email(p_id bigint)
returns table (
  id bigint,
  to_email text,
  to_name text,
  template text,
  status text,
  created_at timestamptz,
  subject text,
  html text
)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_super_admin();
  return query
    select l.id, l.to_email, l.to_name, l.template, l.status, l.created_at, c.subject, c.html
      from public.email_log l
      left join public.email_contents c on c.id = l.content_id
     where l.id = p_id;
end;
$$;

grant execute on function public.super_email_log(text, int, int) to authenticated;
grant execute on function public.super_email(bigint) to authenticated;

------------------------------------------------------------------------------
-- Retention: copies of emails go with their delivery records (12 months)
------------------------------------------------------------------------------

create or replace function public.run_retention()
returns table (what text, removed bigint)
language plpgsql security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  delete from public.inquiries where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'profile contact messages'; removed := n; return next;

  delete from public.contact_messages where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'contact page messages'; removed := n; return next;

  delete from public.messages where created_at < now() - interval '24 months';
  get diagnostics n = row_count; what := 'member messages'; removed := n; return next;
  delete from public.conversations c
   where not exists (select 1 from public.messages m where m.conversation_id = c.id)
     and c.created_at < now() - interval '1 day';

  delete from public.email_log where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'email delivery records'; removed := n; return next;
  delete from public.email_contents c
   where c.created_at < now() - interval '1 day'
     and not exists (select 1 from public.email_log l where l.content_id = c.id);
  get diagnostics n = row_count; what := 'email copies'; removed := n; return next;

  delete from public.access_sessions where last_seen_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'sign-in records'; removed := n; return next;

  update public.referrals r
     set contact_name = 'Removed',
         contact_company = null,
         contact_email = null,
         contact_phone = null,
         need = 'Removed'
   where r.contact_name <> 'Removed'
     and exists (
       select 1 from public.members m
        where m.id in (r.from_member_id, r.to_member_id)
          and m.deleted_at is not null
          and m.deleted_at < now() - interval '90 days'
     );
  get diagnostics n = row_count; what := 'referral contact details'; removed := n; return next;
end;
$$;

revoke execute on function public.run_retention() from public, anon, authenticated;
grant execute on function public.run_retention() to service_role;
