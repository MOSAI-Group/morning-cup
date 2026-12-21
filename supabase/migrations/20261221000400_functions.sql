-- Morning Cup public read model and the actions members and admins take.
-- Every action checks the caller's role here, so the rules live in one place.

------------------------------------------------------------------------------
-- public_directory: active listings without phone or email
------------------------------------------------------------------------------

-- Runs with its owner's rights on purpose: visitors can't read members or
-- businesses directly, only these columns of active listings.
create view public.public_directory
with (security_invoker = false)
as
select
  m.id,
  m.slug,
  m.first_name,
  m.last_name,
  m.pronunciation,
  m.pronouns,
  m.title,
  m.headshot_path,
  m.city,
  m.service_area,
  m.layout,
  m.onepagerr_url,
  m.joined_at,
  coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', b.id,
      'slug', b.slug,
      'position', b.position,
      'name', b.name,
      'logo_path', b.logo_path,
      'brand_color', b.brand_color,
      'website', b.website,
      'industry_id', b.industry_id,
      'industry', i.name,
      'services', b.services,
      'about', b.about,
      'ideal_referral', b.ideal_referral,
      'socials', b.socials
    ) order by b.position, b.created_at)
    from public.businesses b
    left join public.industries i on i.id = b.industry_id
    where b.member_id = m.id
  ), '[]'::jsonb) as businesses
from public.members m
where m.status = 'active';

grant select on public.public_directory to anon, authenticated;

-- Phone and email for one active profile at a time (the profile page).
create function public.member_contact(p_slug text)
returns table (email text, phone text)
language sql stable security definer
set search_path = ''
as $$
  select m.email::text, m.phone
    from public.members m
   where m.slug = p_slug and m.status = 'active'
$$;

------------------------------------------------------------------------------
-- Homepage stats band
------------------------------------------------------------------------------

create function public.homepage_stats()
returns table (won_total_cents bigint, referral_count bigint, active_member_count bigint)
language sql stable security definer
set search_path = ''
as $$
  with bounds as (
    select date_trunc('year', now() at time zone s.timezone) at time zone s.timezone as year_start
      from public.site_settings s
  )
  select
    coalesce((select sum(r.amount_cents) from public.referrals r, bounds
               where r.status = 'won' and not r.amount_flagged
                 and r.amount_cents is not null
                 and r.created_at >= bounds.year_start), 0)::bigint,
    (select count(*) from public.referrals r, bounds where r.created_at >= bounds.year_start)::bigint,
    (select count(*) from public.members where status = 'active')::bigint
$$;

------------------------------------------------------------------------------
-- Member: submit a listing for approval
------------------------------------------------------------------------------

create function public.submit_listing()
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
  return 'pending';
end;
$$;

------------------------------------------------------------------------------
-- Admin: approvals
------------------------------------------------------------------------------

create function public.approve_listing(p_member_id uuid)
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
end;
$$;

create function public.send_back_listing(p_member_id uuid, p_note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if coalesce(trim(p_note), '') = '' then
    raise exception 'Add a note saying what to change' using errcode = 'check_violation';
  end if;
  update public.members
     set status = 'sent_back', admin_note = trim(p_note)
   where id = p_member_id and status = 'pending';
  if not found then
    raise exception 'This listing is no longer waiting for approval' using errcode = 'P0002';
  end if;
end;
$$;

------------------------------------------------------------------------------
-- Admin: quarterly review pauses
------------------------------------------------------------------------------

-- Pauses the given active listings. Returns the ones actually paused, so the
-- caller can send each one the courtesy email.
create function public.pause_listings(p_member_ids uuid[])
returns setof uuid
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
    update public.members
       set status = 'paused'
     where id = any (p_member_ids) and status = 'active'
     returning id;
end;
$$;

create function public.restore_listing(p_member_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.members set status = 'active' where id = p_member_id and status = 'paused';
  if not found then
    raise exception 'This listing isn''t paused' using errcode = 'P0002';
  end if;
end;
$$;

------------------------------------------------------------------------------
-- Admin: confirm or correct a flagged amount
------------------------------------------------------------------------------

create function public.confirm_amount(p_referral_id uuid, p_amount_cents bigint default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  admin_id uuid := private.require_admin();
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

------------------------------------------------------------------------------
-- Super admin: undo a listing edit
------------------------------------------------------------------------------

create function public.undo_listing_edit(p_edit_id bigint)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_super_admin();
  e public.listing_edits;
  restored public.businesses;
begin
  select * into e from public.listing_edits where id = p_edit_id for update;
  if e.id is null then
    raise exception 'That edit doesn''t exist' using errcode = 'P0002';
  end if;
  if e.undone_at is not null then
    raise exception 'That edit was already undone' using errcode = 'check_violation';
  end if;

  perform set_config('app.skip_edit_log', 'on', true);

  if e.field = 'business_added' then
    delete from public.businesses where id = (e.after ->> 'id')::uuid;
  elsif e.field = 'business_removed' then
    restored := jsonb_populate_record(null::public.businesses, e.before);
    insert into public.businesses select restored.*;
  elsif e.business_id is null and e.field = any (private.member_logged_fields()) then
    execute format(
      'update public.members set %1$I = (jsonb_populate_record(null::public.members, $1)).%1$I where id = $2',
      e.field)
    using jsonb_build_object(e.field, e.before), e.member_id;
  elsif e.business_id is not null and e.field = any (private.business_logged_fields()) then
    execute format(
      'update public.businesses set %1$I = (jsonb_populate_record(null::public.businesses, $1)).%1$I where id = $2',
      e.field)
    using jsonb_build_object(e.field, e.before), e.business_id;
  else
    raise exception 'This edit can''t be undone' using errcode = 'check_violation';
  end if;

  perform set_config('app.skip_edit_log', '', true);

  update public.listing_edits set undone_at = now(), undone_by = me where id = e.id;
end;
$$;

------------------------------------------------------------------------------
-- Super admin: roles and slugs
------------------------------------------------------------------------------

-- Make a member an admin, or an admin a member again.
create function public.set_member_role(p_member_id uuid, p_role public.member_role)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_role public.member_role;
begin
  perform private.require_super_admin();
  if p_role = 'super_admin' then
    raise exception 'Use transfer_super_admin to hand over super admin' using errcode = 'check_violation';
  end if;
  select role into v_role from public.members where id = p_member_id for update;
  if v_role is null then
    raise exception 'No such member' using errcode = 'P0002';
  end if;
  if v_role = 'super_admin' then
    raise exception 'The super admin''s role changes only by transferring it' using errcode = 'check_violation';
  end if;
  update public.members set role = p_role where id = p_member_id;
end;
$$;

-- Hand super admin to another active member; the caller becomes an admin.
create function public.transfer_super_admin(p_member_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_super_admin();
begin
  if p_member_id = me then
    return;
  end if;
  if not exists (select 1 from public.members
                  where id = p_member_id and status = 'active' and user_id is not null) then
    raise exception 'Super admin can only go to an active member who has signed in'
      using errcode = 'check_violation';
  end if;
  update public.members set role = 'admin' where id = me;
  update public.members set role = 'super_admin' where id = p_member_id;
end;
$$;

-- Change a profile address. The old address keeps working as a redirect.
create function public.change_member_slug(p_member_id uuid, p_new_slug text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  v_old_slug text;
begin
  perform private.require_super_admin();
  select slug into v_old_slug from public.members where id = p_member_id for update;
  if v_old_slug is null then
    raise exception 'No such member' using errcode = 'P0002';
  end if;
  if v_old_slug = p_new_slug then
    return;
  end if;
  if exists (select 1 from public.slug_redirects
              where old_slug = p_new_slug and member_id <> p_member_id) then
    raise exception 'That address used to belong to another member' using errcode = 'unique_violation';
  end if;
  delete from public.slug_redirects where old_slug = p_new_slug;
  update public.members set slug = p_new_slug where id = p_member_id;
  insert into public.slug_redirects (old_slug, member_id) values (v_old_slug, p_member_id)
    on conflict (old_slug) do update set member_id = excluded.member_id;
end;
$$;

------------------------------------------------------------------------------
-- Who may call what
------------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.member_contact(text) to anon, authenticated;
grant execute on function public.homepage_stats() to anon, authenticated;
grant execute on function public.submit_listing() to authenticated;
grant execute on function public.approve_listing(uuid) to authenticated;
grant execute on function public.send_back_listing(uuid, text) to authenticated;
grant execute on function public.pause_listings(uuid[]) to authenticated;
grant execute on function public.restore_listing(uuid) to authenticated;
grant execute on function public.confirm_amount(uuid, bigint) to authenticated;
grant execute on function public.undo_listing_edit(bigint) to authenticated;
grant execute on function public.set_member_role(uuid, public.member_role) to authenticated;
grant execute on function public.transfer_super_admin(uuid) to authenticated;
grant execute on function public.change_member_slug(uuid, text) to authenticated;

alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
