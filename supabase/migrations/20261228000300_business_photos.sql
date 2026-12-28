-- Photos on a business: up to 5 per business (portfolio work, the
-- storefront, whatever they want to show), stored at <member id>/<file> in
-- the public "photos" bucket. The app shrinks them to 2048 px WebP (or JPEG)
-- in the browser before upload; the 5 MB limit is a backstop. On a live
-- listing, new photos wait for approval like any other edit.

alter table public.businesses
  add column photos text[] not null default '{}'
  constraint businesses_photos_max check (cardinality(photos) <= 5);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy "Members upload images to their own folder" on storage.objects;
drop policy "Members replace images in their own folder" on storage.objects;
drop policy "Members delete images in their own folder" on storage.objects;
drop policy "Members see files in their own folder" on storage.objects;

create policy "Members upload images to their own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('headshots', 'logos', 'photos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

create policy "Members replace images in their own folder" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('headshots', 'logos', 'photos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

create policy "Members delete images in their own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('headshots', 'logos', 'photos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

create policy "Members see files in their own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('headshots', 'logos', 'photos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

-- Approving an edit also sets the photos.
create or replace function public.approve_listing_change(p_id uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.require_admin();
  c public.listing_changes;
  m public.members;
  r public.members;
  b jsonb;
  br public.businesses;
  keep uuid[] := '{}';
  pos smallint := 0;
  bid uuid;
begin
  select * into c from public.listing_changes where id = p_id for update;
  if c.id is null or c.status <> 'pending' then
    raise exception 'That change was already handled' using errcode = 'P0002';
  end if;
  if c.proposed_by = me then
    raise exception 'Another admin has to approve your edit' using errcode = '42501';
  end if;
  select * into m from public.members where id = c.member_id for update;

  if c.kind = 'profile' then
    r := jsonb_populate_record(m, c.changes);
    update public.members
       set first_name = r.first_name, last_name = r.last_name, pronunciation = r.pronunciation,
           pronouns = r.pronouns, title = r.title, city = r.city, service_area = r.service_area,
           headshot_path = r.headshot_path
     where id = m.id;
  else
    r := jsonb_populate_record(m, coalesce(c.changes -> 'member', '{}'::jsonb));
    update public.members
       set phone = r.phone, onepagerr_url = r.onepagerr_url, layout = r.layout
     where id = m.id;

    for b in select * from jsonb_array_elements(coalesce(c.changes -> 'businesses', '[]'::jsonb)) loop
      bid := nullif(b ->> 'id', '')::uuid;
      if bid is not null and exists (select 1 from public.businesses where id = bid and member_id = m.id) then
        keep := keep || bid;
      end if;
    end loop;
    delete from public.businesses where member_id = m.id and not (id = any (keep));

    for b in select * from jsonb_array_elements(coalesce(c.changes -> 'businesses', '[]'::jsonb)) loop
      pos := pos + 1;
      bid := nullif(b ->> 'id', '')::uuid;
      if bid is not null and bid = any (keep) then
        select * into br from public.businesses where id = bid;
        br := jsonb_populate_record(br, b - 'id' - 'member_id' - 'position');
        update public.businesses
           set name = br.name, about = br.about, ideal_referral = br.ideal_referral, services = br.services,
               industry_id = br.industry_id, website = br.website, brand_color = br.brand_color,
               socials = br.socials, logo_path = br.logo_path, photos = coalesce(br.photos, '{}'),
               position = pos
         where id = bid;
      else
        br := jsonb_populate_record(null::public.businesses, b - 'id' - 'position');
        insert into public.businesses
          (member_id, position, name, about, ideal_referral, services, industry_id, website,
           brand_color, socials, logo_path, photos)
        values (m.id, pos, br.name, br.about, br.ideal_referral, coalesce(br.services, '{}'),
                br.industry_id, br.website, br.brand_color, coalesce(br.socials, '{}'::jsonb), br.logo_path,
                coalesce(br.photos, '{}'))
        returning id into bid;
        -- The insert rule numbers a new business last; put it where it was placed.
        update public.businesses set position = pos where id = bid and position <> pos;
      end if;
    end loop;
  end if;

  update public.listing_changes set status = 'approved', decided_by = me, decided_at = now() where id = c.id;
end;
$$;

-- The public directory includes each business's photos.
create or replace view public.public_directory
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
      'socials', b.socials,
      'photos', b.photos
    ) order by b.position, b.created_at)
    from public.businesses b
    left join public.industries i on i.id = b.industry_id
    where b.member_id = m.id
  ), '[]'::jsonb) as businesses
from public.members m
where m.status = 'active';
