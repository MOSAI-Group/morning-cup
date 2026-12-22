-- One member belongs to five organizations, so allow up to five businesses
-- per listing (was three). Admins can still change it in site settings.
alter table public.site_settings alter column max_businesses set default 5;
update public.site_settings set max_businesses = 5 where max_businesses < 5;
