-- Celebrating referrals that close: when a member marks a referral Won,
-- they're invited to thank the member who sent it, with a message through
-- the site. thanked_at records that they did, so the prompt goes away.

alter table public.referrals add column thanked_at timestamptz;

-- The receiver of a Won referral thanks its sender. Sends an ordinary
-- member-to-member message (so it lands in their Messages and, if they
-- haven't an unread one already, their email) and records the thank-you.
create function public.thank_referrer(p_referral_id uuid, p_body text)
returns table (conversation_id uuid, notify boolean, recipient_email text, recipient_first_name text)
language plpgsql security definer
set search_path = ''
as $$
declare
  r public.referrals;
begin
  select * into r from public.referrals where id = p_referral_id for update;
  if r.id is null or r.to_member_id is distinct from private.current_member_id() then
    raise exception 'Only the member who received this referral can thank its sender' using errcode = '42501';
  end if;
  if r.status <> 'won' then
    raise exception 'Thank-yous are for referrals marked Won' using errcode = 'check_violation';
  end if;
  if r.thanked_at is not null then
    raise exception 'You already thanked them for this one' using errcode = 'P0002';
  end if;
  update public.referrals set thanked_at = now() where id = r.id;
  return query select * from public.send_message(r.from_member_id, p_body);
end;
$$;

revoke execute on function public.thank_referrer(uuid, text) from public, anon;
grant execute on function public.thank_referrer(uuid, text) to authenticated;

-- Last week's numbers for the Monday email: referrals passed between members,
-- how many turned into business, and the business they brought in. Totals
-- only: no names. Called by the scheduled job with the secret key.
create function public.referral_week(p_since timestamptz)
returns table (passed bigint, won bigint, amount_cents bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    (select count(*) from public.referrals where created_at >= p_since),
    (select count(distinct e.referral_id) from public.referral_events e
       join public.referrals r on r.id = e.referral_id
      where e.created_at >= p_since and e.to_status = 'won'
        and e.from_status is distinct from 'won' and r.status = 'won'),
    (select coalesce(sum(r.amount_cents), 0) from public.referrals r
      where r.status = 'won' and exists (
        select 1 from public.referral_events e
         where e.referral_id = r.id and e.created_at >= p_since
           and e.to_status = 'won' and e.from_status is distinct from 'won'));
$$;

revoke execute on function public.referral_week(timestamptz) from public, anon, authenticated;
grant execute on function public.referral_week(timestamptz) to service_role;
