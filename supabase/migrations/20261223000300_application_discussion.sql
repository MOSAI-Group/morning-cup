-- Admin discussion on a waiting application: any admin can post a note asking
-- the others for input, and they reply, comment-feed style. Posting changes
-- nothing about the application; it stays in the queue until an admin
-- approves, sends it back or declines it. Only admins can read the notes, and
-- they stay with the member's record afterwards.
--
-- A note can tag specific admins. Tagged admins are emailed; with nobody
-- tagged, all the other admins are.

create table public.application_notes (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members (id) on delete cascade,
  author_id uuid references public.members (id) on delete set null,
  body text not null check (length(body) between 1 and 2000),
  tagged uuid[] not null default '{}' check (cardinality(tagged) <= 50),
  created_at timestamptz not null default now()
);

create index application_notes_member_idx on public.application_notes (member_id, created_at);

alter table public.application_notes enable row level security;
grant select on public.application_notes to authenticated;
create policy "Admins see application notes" on public.application_notes
  for select to authenticated using ((select private.is_admin()));

-- Post a note. Only while the application is waiting for a decision. Tags must
-- be current admins; tagging yourself is dropped.
create function public.add_application_note(p_member_id uuid, p_body text, p_tagged uuid[] default '{}')
returns bigint
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  b text := nullif(trim(coalesce(p_body, '')), '');
  new_id bigint;
  tags uuid[];
begin
  if b is null then
    raise exception 'Write something first' using errcode = 'check_violation';
  end if;
  if length(b) > 2000 then
    raise exception 'Keep it under 2,000 characters' using errcode = 'check_violation';
  end if;
  perform 1 from public.members where id = p_member_id and status = 'pending';
  if not found then
    raise exception 'This listing is no longer waiting for approval' using errcode = 'P0002';
  end if;
  select coalesce(array_agg(distinct t), '{}') into tags
    from unnest(coalesce(p_tagged, '{}')) t
   where t <> me;
  if exists (
    select 1 from unnest(tags) t
     where not exists (
       select 1 from public.members a
        where a.id = t and a.role in ('admin', 'super_admin') and a.status not in ('archived', 'declined', 'removed')
     )
  ) then
    raise exception 'You can only tag admins' using errcode = 'check_violation';
  end if;
  insert into public.application_notes (member_id, author_id, body, tagged)
    values (p_member_id, me, b, tags)
    returning id into new_id;
  return new_id;
end;
$$;

grant execute on function public.add_application_note(uuid, text, uuid[]) to authenticated;
