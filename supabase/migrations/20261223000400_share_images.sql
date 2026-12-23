-- Member share images, redesigned: name, title, businesses and photo, so a
-- member without a photo gets one too, and an image goes out of date when
-- any of those change. Each row is the stored image and a fingerprint (key)
-- of the details it shows; the site serves it only while the key still
-- matches the member's current details. Anyone may read it (the image is
-- public); only the server writes it.

create table public.share_images (
  member_id uuid primary key references public.members (id) on delete cascade,
  path text not null,
  key text not null,
  updated_at timestamptz not null default now()
);

alter table public.share_images enable row level security;
grant select on public.share_images to anon, authenticated;
create policy "Share images are public" on public.share_images for select to anon, authenticated using (true);

-- The old "photos without a share image" check is replaced.
drop function if exists public.super_share_images_missing();
