-- Weekly Asks stay private to their author until the Monday email sends
-- them. Then the week's Asks are visible to members until the next email.
-- The author can take theirs down at any time, before or after it goes out.

drop policy "Members read Asks" on public.asks;
create policy "Members read Asks" on public.asks for select to authenticated
  using (
    member_id = (select private.current_member_id())
    or (
      sent_on is not null
      and removed_at is null
      and (
        (select private.is_admin())
        or (
          exists (select 1 from public.members m where m.id = (select private.current_member_id()) and m.status in ('active', 'paused'))
          and exists (select 1 from public.members m where m.id = asks.member_id and m.status = 'active' and m.deleted_at is null)
        )
      )
    )
  );

drop function public.delete_my_ask();
create function public.delete_my_ask(p_id uuid default null) returns void
language sql security definer
set search_path = ''
as $$
  delete from public.asks
   where member_id = private.current_member_id()
     and (case when p_id is null then sent_on is null and removed_at is null else id = p_id end);
$$;
revoke execute on function public.delete_my_ask(uuid) from public, anon;
grant execute on function public.delete_my_ask(uuid) to authenticated;
