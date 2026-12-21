-- Headshots and logos: anyone can view, members upload into their own folder.
-- Files live at <member id>/<file name>. The app resizes images to 800 px
-- before upload; the 5 MB limit is a backstop.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('headshots', 'headshots', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('logos', 'logos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Members upload images to their own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('headshots', 'logos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

create policy "Members replace images in their own folder" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('headshots', 'logos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

create policy "Members delete images in their own folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('headshots', 'logos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );

-- Public URLs need no policy; this lets members list and overwrite their own files.
create policy "Members see files in their own folder" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('headshots', 'logos')
    and ((storage.foldername(name))[1] = (select private.current_member_id())::text
         or (select private.is_admin()))
  );
