-- Phase 6: the member import from Framer.

------------------------------------------------------------------------------
-- The 24 directory groups (replacing the 8 sample ones)
------------------------------------------------------------------------------

insert into public.industries (name, position)
select name, ord
  from unnest(array[
    'Accounting & Tax', 'Automotive & Transportation', 'Banking & Lending',
    'Business Services & Consulting', 'Cleaning & Janitorial', 'Construction & Trades',
    'Events & Hospitality', 'Financial Planning', 'Fitness & Sports', 'Food & Beverage',
    'Health & Wellness', 'Healthcare', 'Home Services', 'Insurance',
    'Landscaping & Outdoor Living', 'Legal Services', 'Marketing & Advertising',
    'Nonprofit & Community', 'Pest & Wildlife Control', 'Photography & Video',
    'Real Estate', 'Senior Living & Care', 'Technology & IT', 'Web Design & Branding'
  ]) with ordinality as g(name, ord)
on conflict (name) do update set position = excluded.position;

-- Businesses in an old sample group move to the nearest new one.
update public.businesses b
   set industry_id = (select id from public.industries where name = m.new_name)
  from (values
    ('Finance & Insurance', 'Financial Planning'),
    ('Marketing & Design', 'Marketing & Advertising'),
    ('Legal', 'Legal Services'),
    ('Technology', 'Technology & IT'),
    ('Food & Hospitality', 'Food & Beverage')
  ) as m(old_name, new_name)
 where b.industry_id = (select id from public.industries where name = m.old_name);

delete from public.industries
 where name in ('Finance & Insurance', 'Marketing & Design', 'Legal', 'Technology', 'Food & Hospitality');

------------------------------------------------------------------------------
-- Private bucket for the import file and its problems report
------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('imports', 'imports', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;
-- No policies: only the secret key (the import workflow) can read or write it.

------------------------------------------------------------------------------
-- Removing the sample members once the real ones are in
------------------------------------------------------------------------------

-- Deletes the sample members from supabase/seed.sql, with their referrals,
-- messages and the like. The super admin's row is never deleted: whoever
-- took over the sample super admin keeps it (the import renames it to their
-- real listing when the emails match). Only the import workflow can run it.
create function public.remove_sample_members()
returns table (removed int, kept_super_admin boolean)
language plpgsql security definer
set search_path = ''
as $$
declare
  sample_slugs text[] := array['drew-sample', 'avery-admin', 'blake-admin', 'casey-admin', 'morgan-member',
                               'jordan-lee', 'riley-park', 'sam-pending', 'taylor-paused', 'quinn-draft'];
  ids uuid[];
  n int;
begin
  select coalesce(array_agg(id), '{}') into ids
    from public.members
   where slug = any (sample_slugs)
     and role <> 'super_admin';

  delete from public.referral_events e
   using public.referrals r
   where e.referral_id = r.id
     and (r.from_member_id = any (ids) or r.to_member_id = any (ids));
  delete from public.referrals where from_member_id = any (ids) or to_member_id = any (ids);
  delete from public.members where id = any (ids);
  get diagnostics n = row_count;

  -- Their sign-in accounts go too (the super admin's stays).
  delete from auth.users u
   where u.email ilike '%@example.com'
     and not exists (select 1 from public.members m where m.user_id = u.id);

  return query select n, exists (select 1 from public.members where slug = any (sample_slugs) and role = 'super_admin');
end;
$$;

revoke all on function public.remove_sample_members() from public, anon, authenticated;
grant execute on function public.remove_sample_members() to service_role;

------------------------------------------------------------------------------
-- A few members go by one name. The join form still asks for a last name.
------------------------------------------------------------------------------

alter table public.members drop constraint members_last_name_check;
alter table public.members add constraint members_last_name_check check (length(last_name) <= 60);
