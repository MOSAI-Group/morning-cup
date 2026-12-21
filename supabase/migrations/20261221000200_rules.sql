-- Morning Cup business rules enforced in the database: who is who, listing
-- defaults, the edit log, referral history and amount flags.

------------------------------------------------------------------------------
-- Who is calling
------------------------------------------------------------------------------

create function private.current_member_id() returns uuid
language sql stable security definer
set search_path = ''
as $$
  select id from public.members where user_id = auth.uid()
$$;

create function private.my_role() returns public.member_role
language sql stable security definer
set search_path = ''
as $$
  select role from public.members where user_id = auth.uid()
$$;

create function private.is_admin() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (select role in ('admin', 'super_admin') and status <> 'archived'
       from public.members where user_id = auth.uid()),
    false)
$$;

create function private.is_super_admin() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (select role = 'super_admin' from public.members where user_id = auth.uid()),
    false)
$$;

create function private.owns_member(p_member_id uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where id = p_member_id and user_id = auth.uid())
$$;

create function private.member_is_active(p_member_id uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where id = p_member_id and status = 'active')
$$;

create function private.can_see_referral(p_referral_id uuid) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select private.is_admin() or exists (
    select 1 from public.referrals r
    where r.id = p_referral_id
      and private.current_member_id() in (r.from_member_id, r.to_member_id))
$$;

-- Raise unless the caller is an admin (or super admin).
create function private.require_admin() returns uuid
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Only an admin can do this' using errcode = '42501';
  end if;
  return private.current_member_id();
end;
$$;

create function private.require_super_admin() returns uuid
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not private.is_super_admin() then
    raise exception 'Only the super admin can do this' using errcode = '42501';
  end if;
  return private.current_member_id();
end;
$$;

-- True when the statement comes from a visitor or member through the API, as
-- opposed to the service role, migrations or seed scripts. Reads the role the
-- API switched to, which security definer functions don't change.
create function private.is_api_user() returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce(current_setting('role', true), 'none') in ('authenticated', 'anon')
$$;

------------------------------------------------------------------------------
-- Slugs
------------------------------------------------------------------------------

create function private.slugify(p_text text) returns text
language sql immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(lower(coalesce(p_text, '')), '[^a-z0-9]+', '-', 'g'))
$$;

create function private.unique_member_slug(p_first text, p_last text) returns text
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  base text := private.slugify(p_first || ' ' || p_last);
  candidate text;
  n int := 1;
begin
  if base = '' then
    base := 'member';
  end if;
  candidate := base;
  while exists (select 1 from public.members where slug = candidate)
     or exists (select 1 from public.slug_redirects where old_slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  return candidate;
end;
$$;

create function private.unique_business_slug(p_member_id uuid, p_name text) returns text
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  base text := private.slugify(p_name);
  candidate text;
  n int := 1;
begin
  if base = '' then
    base := 'business';
  end if;
  candidate := base;
  while exists (select 1 from public.businesses where member_id = p_member_id and slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  return candidate;
end;
$$;

------------------------------------------------------------------------------
-- Members: defaults on insert, link to sign-ins
------------------------------------------------------------------------------

create function private.members_before_insert() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if private.is_api_user() then
    -- A signed-in person can only create their own draft listing.
    new.user_id := auth.uid();
    new.email := coalesce(auth.jwt() ->> 'email', new.email);
    new.status := 'draft';
    new.role := 'member';
    new.admin_note := null;
    new.approved_at := null;
    new.approved_by := null;
    new.submitted_at := null;
    new.wording_flags := '{}';
    new.slug := null;
  end if;

  if new.slug is null then
    new.slug := private.unique_member_slug(new.first_name, new.last_name);
  end if;

  -- Imported members claim their row by signing in with the same email.
  if new.user_id is null then
    select id into new.user_id from auth.users where lower(email) = lower(new.email::text);
  end if;

  return new;
end;
$$;

create trigger members_before_insert before insert on public.members
  for each row execute function private.members_before_insert();

create function private.members_after_insert() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.email_prefs (member_id) values (new.id) on conflict do nothing;
  return null;
end;
$$;

create trigger members_after_insert after insert on public.members
  for each row execute function private.members_after_insert();

-- When someone signs in for the first time, connect them to their member row.
create function private.link_auth_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.email is not null then
    update public.members
       set user_id = new.id
     where lower(email::text) = lower(new.email)
       and user_id is null;
  end if;
  return null;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.link_auth_user();

------------------------------------------------------------------------------
-- Businesses: slug, position and the per-member limit
------------------------------------------------------------------------------

create function private.businesses_before_insert() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  existing int;
  max_allowed int;
begin
  -- Serialise inserts for one member so the limit can't be raced.
  perform 1 from public.members where id = new.member_id for update;

  select count(*) into existing from public.businesses where member_id = new.member_id;
  select max_businesses into max_allowed from public.site_settings;
  if existing >= coalesce(max_allowed, 3) then
    raise exception 'A member can list at most % businesses', coalesce(max_allowed, 3)
      using errcode = 'check_violation';
  end if;

  -- Undo re-inserts a removed business exactly as it was.
  if private.is_api_user() and not private.edit_log_skipped() then
    new.slug := private.unique_business_slug(new.member_id, new.name);
    new.position := existing + 1;
  elsif new.slug is null then
    new.slug := private.unique_business_slug(new.member_id, new.name);
  end if;
  return new;
end;
$$;

create trigger businesses_before_insert before insert on public.businesses
  for each row execute function private.businesses_before_insert();

------------------------------------------------------------------------------
-- Listing edit log: every change to a live listing
------------------------------------------------------------------------------

create function private.member_logged_fields() returns text[]
language sql immutable
set search_path = ''
as $$
  select array['first_name', 'last_name', 'pronunciation', 'pronouns', 'title', 'headshot_path',
               'phone', 'city', 'service_area', 'layout', 'onepagerr_url']
$$;

create function private.business_logged_fields() returns text[]
language sql immutable
set search_path = ''
as $$
  select array['position', 'name', 'logo_path', 'brand_color', 'website', 'industry_id',
               'services', 'about', 'ideal_referral', 'socials']
$$;

create function private.edit_log_skipped() returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce(current_setting('app.skip_edit_log', true), '') = 'on'
$$;

create function private.log_member_edits() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  f text;
  o jsonb := to_jsonb(old);
  n jsonb := to_jsonb(new);
begin
  -- Only changes people make through the app; imports and seed data aren't edits.
  if not private.is_api_user() or old.status <> 'active' or new.status <> 'active'
     or private.edit_log_skipped() then
    return null;
  end if;
  foreach f in array private.member_logged_fields() loop
    if o -> f is distinct from n -> f then
      insert into public.listing_edits (member_id, actor_id, field, before, after)
      values (new.id, private.current_member_id(), f, o -> f, n -> f);
    end if;
  end loop;
  return null;
end;
$$;

create trigger members_log_edits after update on public.members
  for each row execute function private.log_member_edits();

create function private.log_business_edits() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  f text;
  o jsonb;
  n jsonb;
  mid uuid := coalesce(new.member_id, old.member_id);
begin
  if not private.is_api_user() or private.edit_log_skipped() or not private.member_is_active(mid) then
    return null;
  end if;

  if tg_op = 'INSERT' then
    insert into public.listing_edits (member_id, business_id, actor_id, field, before, after)
    values (mid, new.id, private.current_member_id(), 'business_added', null, to_jsonb(new));
  elsif tg_op = 'DELETE' then
    insert into public.listing_edits (member_id, business_id, actor_id, field, before, after)
    values (mid, null, private.current_member_id(), 'business_removed', to_jsonb(old), null);
  else
    o := to_jsonb(old);
    n := to_jsonb(new);
    foreach f in array private.business_logged_fields() loop
      if o -> f is distinct from n -> f then
        insert into public.listing_edits (member_id, business_id, actor_id, field, before, after)
        values (mid, new.id, private.current_member_id(), f, o -> f, n -> f);
      end if;
    end loop;
  end if;
  return null;
end;
$$;

create trigger businesses_log_edits after insert or update or delete on public.businesses
  for each row execute function private.log_business_edits();

------------------------------------------------------------------------------
-- Listing wording check (Guidelines §4). Warnings only.
------------------------------------------------------------------------------

create function private.wording_flags(p_text text) returns text[]
language sql immutable
set search_path = ''
as $$
  select array_remove(array[
    case when p_text ~ '\m[A-Z]{2,}\M([^a-zA-Z0-9]+\m[A-Z]{2,}\M){2,}' then 'Three or more words in capitals' end,
    case when p_text ~ '!!' then '"!!"' end,
    case when p_text ~ '#1\M' then '"#1"' end,
    case when p_text ~* '\mbest in\M' then '"best in"' end,
    case when p_text ~* '\mguaranteed\M' then '"guaranteed"' end
  ], null)
$$;

create function private.listing_wording_flags(p_member_id uuid) returns text[]
language sql stable security definer
set search_path = ''
as $$
  select coalesce(array_agg(distinct flag order by flag), '{}')
  from (
    select unnest(private.wording_flags(concat_ws(' ', m.title, m.service_area))) as flag
      from public.members m where m.id = p_member_id
    union all
    select unnest(private.wording_flags(concat_ws(' ', b.name, b.about, b.ideal_referral,
                                                  array_to_string(b.services, ' '))))
      from public.businesses b where b.member_id = p_member_id
  ) s
$$;

------------------------------------------------------------------------------
-- Referrals: defaults, history and the unusual-amount flag
------------------------------------------------------------------------------

-- The amount above which a Won amount is flagged: the setting, or three times
-- this year's median once there are 10 Won referrals with an amount.
create function private.amount_flag_threshold() returns bigint
language plpgsql stable security definer
set search_path = ''
as $$
declare
  tz text;
  year_start timestamptz;
  n int;
  median numeric;
  setting bigint;
begin
  select timezone, amount_flag_threshold_cents into tz, setting from public.site_settings;
  year_start := date_trunc('year', now() at time zone tz) at time zone tz;
  select count(*), percentile_cont(0.5) within group (order by amount_cents)
    into n, median
    from public.referrals
   where status = 'won' and amount_cents is not null and created_at >= year_start;
  if n >= 10 then
    return (3 * median)::bigint;
  end if;
  return setting;
end;
$$;

create function private.referrals_before_write() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.to_business_id is not null and not exists (
      select 1 from public.businesses where id = new.to_business_id and member_id = new.to_member_id
    ) then
      raise exception 'That business does not belong to the member being referred'
        using errcode = 'check_violation';
    end if;
    if private.is_api_user() then
      new.status := 'new';
      new.amount_cents := null;
      new.amount_flagged := false;
      new.amount_confirmed_by := null;
      new.created_at := now();
    end if;
    new.status_changed_at := new.created_at;
  else
    if new.status is distinct from old.status then
      new.status_changed_at := now();
    end if;
  end if;

  if new.status <> 'won' then
    new.amount_cents := null;
  end if;

  if coalesce(current_setting('app.confirming_amount', true), '') <> 'on'
     and (tg_op = 'INSERT' or new.amount_cents is distinct from old.amount_cents) then
    new.amount_confirmed_by := null;
    new.amount_flagged := new.amount_cents is not null
                          and new.amount_cents > private.amount_flag_threshold();
  end if;
  return new;
end;
$$;

create trigger referrals_before_write before insert or update on public.referrals
  for each row execute function private.referrals_before_write();

create function private.referrals_after_write() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.referral_events (referral_id, actor_id, from_status, to_status, amount_cents)
    values (new.id, private.current_member_id(), null, new.status, new.amount_cents);
  elsif new.status is distinct from old.status or new.amount_cents is distinct from old.amount_cents then
    insert into public.referral_events (referral_id, actor_id, from_status, to_status, amount_cents)
    values (new.id, private.current_member_id(), old.status, new.status, new.amount_cents);
  end if;
  return null;
end;
$$;

create trigger referrals_after_write after insert or update on public.referrals
  for each row execute function private.referrals_after_write();

------------------------------------------------------------------------------
-- Site settings: ad space and the amount threshold are super admin only
------------------------------------------------------------------------------

create function private.site_settings_guard() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if private.is_api_user() then
    if (new.ad_enabled, new.ad_price_cents, new.ad_min_run_weeks, new.ad_spots,
        new.amount_flag_threshold_cents, new.max_businesses)
       is distinct from
       (old.ad_enabled, old.ad_price_cents, old.ad_min_run_weeks, old.ad_spots,
        old.amount_flag_threshold_cents, old.max_businesses)
       and not private.is_super_admin() then
      raise exception 'Only the super admin can change these settings' using errcode = '42501';
    end if;
    new.updated_by := private.current_member_id();
  end if;
  return new;
end;
$$;

create trigger site_settings_guard before update on public.site_settings
  for each row execute function private.site_settings_guard();

create function private.guidelines_stamp() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if private.is_api_user() then
    new.updated_by := private.current_member_id();
  end if;
  return new;
end;
$$;

create trigger guidelines_stamp before insert or update on public.guidelines
  for each row execute function private.guidelines_stamp();
