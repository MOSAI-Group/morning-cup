-- Every edit to a live (active or paused) listing now waits for an admin to
-- approve it, including a member's edits to their own listing and an admin's
-- to theirs. Only the super admin's edits go live straight away. Listings
-- still going through Approvals (draft, sent back, pending) stay directly
-- editable, since the whole application is reviewed there.

drop policy "Members edit their own listing; admins edit ones not yet live" on public.members;
create policy "Edit a listing not yet live; the super admin edits any" on public.members
  for update to authenticated
  using ((select private.is_super_admin())
         or ((user_id = (select auth.uid()) or (select private.is_admin()))
             and status not in ('active', 'paused')))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy "Add a business to your own listing" on public.businesses;
drop policy "Edit businesses on your own listing" on public.businesses;
drop policy "Remove a business from your own listing" on public.businesses;

create policy "Add a business to a listing not yet live" on public.businesses
  for insert to authenticated
  with check ((select private.is_super_admin())
              or ((private.owns_member(member_id) or (select private.is_admin()))
                  and not private.member_is_live(member_id)));
create policy "Edit businesses on a listing not yet live" on public.businesses
  for update to authenticated
  using ((select private.is_super_admin())
         or ((private.owns_member(member_id) or (select private.is_admin()))
             and not private.member_is_live(member_id)))
  with check ((select private.is_super_admin())
              or ((private.owns_member(member_id) or (select private.is_admin()))
                  and not private.member_is_live(member_id)));
create policy "Remove a business from a listing not yet live" on public.businesses
  for delete to authenticated
  using ((select private.is_super_admin())
         or ((private.owns_member(member_id) or (select private.is_admin()))
             and not private.member_is_live(member_id)));

-- Members see the edits they proposed to their own listing (to show
-- "waiting for approval", keep their changes in the form, and see why one
-- was rejected). Not an admin's edits, or the admins' notes on those.
create policy "Members see their own proposed edits" on public.listing_changes
  for select to authenticated
  using (private.owns_member(member_id) and proposed_by = private.current_member_id());

-- A member proposes an edit to their own live listing; an admin proposes one
-- to anyone's. A newer edit of the same kind by the same person replaces
-- their waiting one.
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
  update public.listing_changes
     set status = 'withdrawn', decided_by = me, decided_at = now(), note = 'Replaced by a newer edit'
   where member_id = m.id and kind = p_kind and proposed_by = me and status = 'pending';
  insert into public.listing_changes (member_id, proposed_by, kind, changes, before)
  values (m.id, me, p_kind, p_changes, before_value)
  returning id into new_id;
  return new_id;
end;
$$;
