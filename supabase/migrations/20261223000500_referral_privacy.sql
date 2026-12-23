-- Referral details (who a referral was for, what it said, their contact
-- details, and its history) are for the super admin only. Regular admins see
-- numbers: totals, the share marked Won, and how many each member sent.
-- Members still see the referrals they sent or received.

drop policy "See referrals you sent or received; admins see all" on public.referrals;
create policy "See referrals you sent or received; the super admin sees all" on public.referrals
  for select to authenticated
  using ((select private.current_member_id()) in (from_member_id, to_member_id) or (select private.is_super_admin()));

create or replace function private.can_see_referral(p_referral_id uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select private.is_super_admin() or exists (
    select 1 from public.referrals r
    where r.id = p_referral_id
      and private.current_member_id() in (r.from_member_id, r.to_member_id))
$$;

-- Checking an unusual amount means reading the referral, so it's the super
-- admin's job too.
create or replace function public.confirm_amount(p_referral_id uuid, p_amount_cents bigint default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  admin_id uuid := private.require_super_admin();
  changed int;
begin
  perform set_config('app.confirming_amount', 'on', true);
  update public.referrals
     set amount_cents = coalesce(p_amount_cents, amount_cents),
         amount_flagged = false,
         amount_confirmed_by = admin_id
   where id = p_referral_id and status = 'won' and amount_cents is not null;
  get diagnostics changed = row_count;
  perform set_config('app.confirming_amount', '', true);
  if changed = 0 then
    raise exception 'Only a Won referral with an amount can be confirmed' using errcode = 'P0002';
  end if;
end;
$$;

-- The admins' numbers: this year's referrals, Won count, amounts waiting to
-- be checked, and each member's sent / Won counts. No referral details.
create function public.admin_referral_summary()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  year_start timestamptz;
  result jsonb;
begin
  perform private.require_admin();
  select date_trunc('year', now() at time zone s.timezone) at time zone s.timezone
    into year_start from public.site_settings s;
  with yr as (select * from public.referrals where created_at >= year_start)
  select jsonb_build_object(
    'sent', (select count(*) from yr),
    'won', (select count(*) from yr where status = 'won'),
    'flagged', (select count(*) from public.referrals where amount_flagged),
    'referrers', coalesce((
      select jsonb_agg(jsonb_build_object('name', p.name, 'sent', p.sent, 'won', p.won) order by p.sent desc, p.name)
        from (select m.first_name || ' ' || m.last_name as name,
                     count(*) as sent,
                     count(*) filter (where yr.status = 'won') as won
                from yr join public.members m on m.id = yr.from_member_id
               group by m.id, m.first_name, m.last_name) p), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke execute on function public.admin_referral_summary() from public, anon;
grant execute on function public.admin_referral_summary() to authenticated;

-- How many referrals each former member was part of (Former members page).
create function public.former_member_referral_counts()
returns table (member_id uuid, referrals bigint)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    select m.id, count(r.id)
      from public.members m
      left join public.referrals r on m.id in (r.from_member_id, r.to_member_id)
     where m.deleted_at is not null
     group by m.id;
end;
$$;

revoke execute on function public.former_member_referral_counts() from public, anon;
grant execute on function public.former_member_referral_counts() to authenticated;
