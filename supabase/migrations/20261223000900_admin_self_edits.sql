-- An admin's edits to their own listing go live at once, like the super
-- admin's. Members' edits to their own live listing, and an admin's edits to
-- someone else's, still wait for an admin to approve them.

drop policy "Edit a listing not yet live; the super admin edits any" on public.members;
create policy "Edit a listing not yet live; admins edit their own; the super admin edits any" on public.members
  for update to authenticated
  using ((select private.is_super_admin())
         or (user_id = (select auth.uid()) and (select private.is_admin()))
         or ((user_id = (select auth.uid()) or (select private.is_admin()))
             and status not in ('active', 'paused')))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

drop policy "Add a business to a listing not yet live" on public.businesses;
drop policy "Edit businesses on a listing not yet live" on public.businesses;
drop policy "Remove a business from a listing not yet live" on public.businesses;

create policy "Add a business to a listing not yet live, or an admin's own" on public.businesses
  for insert to authenticated
  with check ((select private.is_super_admin())
              or (private.owns_member(member_id) and (select private.is_admin()))
              or ((private.owns_member(member_id) or (select private.is_admin()))
                  and not private.member_is_live(member_id)));
create policy "Edit businesses on a listing not yet live, or an admin's own" on public.businesses
  for update to authenticated
  using ((select private.is_super_admin())
         or (private.owns_member(member_id) and (select private.is_admin()))
         or ((private.owns_member(member_id) or (select private.is_admin()))
             and not private.member_is_live(member_id)))
  with check ((select private.is_super_admin())
              or (private.owns_member(member_id) and (select private.is_admin()))
              or ((private.owns_member(member_id) or (select private.is_admin()))
                  and not private.member_is_live(member_id)));
create policy "Remove a business from a listing not yet live, or an admin's own" on public.businesses
  for delete to authenticated
  using ((select private.is_super_admin())
         or (private.owns_member(member_id) and (select private.is_admin()))
         or ((private.owns_member(member_id) or (select private.is_admin()))
             and not private.member_is_live(member_id)));

-- Edit history: also says whether an edit was the person's own ("self-edited"),
-- and includes admins' own edits now that those go live at once.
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

-- A member withdraws an edit they proposed that's still waiting (when they
-- save their listing back to how it is live).
create function public.withdraw_listing_change(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
begin
  update public.listing_changes
     set status = 'withdrawn', decided_by = me, decided_at = now(), note = 'Changed back before approval'
   where id = p_id and proposed_by = me and status = 'pending';
  if not found then
    raise exception 'That change was already handled' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.withdraw_listing_change(uuid) from public, anon;
grant execute on function public.withdraw_listing_change(uuid) to authenticated;
