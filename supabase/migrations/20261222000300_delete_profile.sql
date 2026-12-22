-- Deleting a profile, and removing a former member's name.
--
-- A member can delete their own profile. Their listing, businesses, photos,
-- contact details and sign-in go, but the members row stays as a "former
-- member" so referral history keeps both sides (and their name, unless an
-- admin removes it). Their real email and profile address are freed, so they
-- could join again later as someone new.

alter table public.members
  add column deleted_at timestamptz,
  add column name_removed_at timestamptz;

comment on column public.members.deleted_at is
  'When the member deleted their profile. The row stays so referral history keeps both sides.';
comment on column public.members.name_removed_at is
  'When an admin replaced a former member''s name with "Former Member".';

-- Returns what the app still has to clean up outside the database:
-- {"user_id": ..., "headshot_path": ..., "logo_paths": [...]}.
create function public.delete_own_profile()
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

-- Admin: show a former member as "Former Member" everywhere their name
-- appears, at the admins' discretion or because the person asked.
create function public.remove_former_member_name(p_member_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.members
     set first_name = 'Former', last_name = 'Member', name_removed_at = now()
   where id = p_member_id and deleted_at is not null and name_removed_at is null;
  if not found then
    raise exception 'Only a deleted profile''s name can be removed, once'
      using errcode = 'P0002';
  end if;
end;
$$;
