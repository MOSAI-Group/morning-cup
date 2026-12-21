-- Morning Cup access rules: table and column privileges plus row-level
-- security. See "Roles and access rules" in docs/BUILD_PLAN.md.
--
-- Column privileges decide WHAT a signed-in person may write (members can't
-- touch role, status, slug or approval fields). Row-level security decides
-- WHICH rows. Approvals, pauses, role changes and the like go through the
-- functions in the next migration.

grant usage on schema private to anon, authenticated;
grant execute on all functions in schema private to anon, authenticated;

-- Start from nothing, then grant only what each role needs.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

------------------------------------------------------------------------------
-- Turn on row-level security everywhere
------------------------------------------------------------------------------

alter table public.industries enable row level security;
alter table public.members enable row level security;
alter table public.slug_redirects enable row level security;
alter table public.businesses enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_events enable row level security;
alter table public.reviews enable row level security;
alter table public.listing_edits enable row level security;
alter table public.site_settings enable row level security;
alter table public.guidelines enable row level security;
alter table public.email_prefs enable row level security;
alter table public.email_log enable row level security;

------------------------------------------------------------------------------
-- industries: public list, admins maintain it
------------------------------------------------------------------------------

grant select on public.industries to anon, authenticated;
grant insert (name, position), update (name, position), delete on public.industries to authenticated;

create policy "Anyone can read industries" on public.industries
  for select to anon, authenticated using (true);
create policy "Admins add industries" on public.industries
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins edit industries" on public.industries
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins remove industries" on public.industries
  for delete to authenticated using ((select private.is_admin()));

------------------------------------------------------------------------------
-- members: visitors use public_directory; signed-in people see active
-- listings (with phone and email), their own row, and admins see all.
------------------------------------------------------------------------------

grant select on public.members to authenticated;
grant insert (first_name, last_name, pronunciation, pronouns, title, headshot_path,
              phone, city, service_area, layout, onepagerr_url)
  on public.members to authenticated;
grant update (first_name, last_name, pronunciation, pronouns, title, headshot_path,
              phone, city, service_area, layout, onepagerr_url)
  on public.members to authenticated;

create policy "Members see active listings, their own and (admins) all" on public.members
  for select to authenticated
  using (user_id = (select auth.uid()) or status = 'active' or (select private.is_admin()));

create policy "People create their own listing" on public.members
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Members edit their own listing; admins edit any" on public.members
  for update to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()))
  with check (user_id = (select auth.uid()) or (select private.is_admin()));

------------------------------------------------------------------------------
-- slug_redirects: public, so old addresses can be redirected
------------------------------------------------------------------------------

grant select on public.slug_redirects to anon, authenticated;

create policy "Anyone can read redirects" on public.slug_redirects
  for select to anon, authenticated using (true);

------------------------------------------------------------------------------
-- businesses
------------------------------------------------------------------------------

grant select on public.businesses to authenticated;
grant insert (member_id, name, logo_path, brand_color, website, industry_id,
              services, about, ideal_referral, socials)
  on public.businesses to authenticated;
grant update (position, name, logo_path, brand_color, website, industry_id,
              services, about, ideal_referral, socials)
  on public.businesses to authenticated;
grant delete on public.businesses to authenticated;

create policy "See businesses of active, own or (admins) any listing" on public.businesses
  for select to authenticated
  using (private.member_is_active(member_id) or private.owns_member(member_id) or (select private.is_admin()));

create policy "Add a business to your own listing" on public.businesses
  for insert to authenticated
  with check (private.owns_member(member_id) or (select private.is_admin()));

create policy "Edit businesses on your own listing" on public.businesses
  for update to authenticated
  using (private.owns_member(member_id) or (select private.is_admin()))
  with check (private.owns_member(member_id) or (select private.is_admin()));

create policy "Remove a business from your own listing" on public.businesses
  for delete to authenticated
  using (private.owns_member(member_id) or (select private.is_admin()));

------------------------------------------------------------------------------
-- referrals: senders and receivers see their own; receivers update status
-- and amount; admins see everything.
------------------------------------------------------------------------------

grant select on public.referrals to authenticated;
grant insert (from_member_id, to_member_id, to_business_id, contact_name, contact_company,
              contact_email, contact_phone, need, warm_intro)
  on public.referrals to authenticated;
grant update (status, amount_cents) on public.referrals to authenticated;

create policy "See referrals you sent or received; admins see all" on public.referrals
  for select to authenticated
  using ((select private.current_member_id()) in (from_member_id, to_member_id) or (select private.is_admin()));

create policy "Active members send referrals to active members" on public.referrals
  for insert to authenticated
  with check (
    from_member_id = (select private.current_member_id())
    and private.member_is_active(from_member_id)
    and private.member_is_active(to_member_id)
  );

create policy "The receiver updates a referral" on public.referrals
  for update to authenticated
  using (to_member_id = (select private.current_member_id()))
  with check (to_member_id = (select private.current_member_id()));

grant select on public.referral_events to authenticated;

create policy "See the history of referrals you can see" on public.referral_events
  for select to authenticated
  using (private.can_see_referral(referral_id));

------------------------------------------------------------------------------
-- reviews: admins only; each admin writes their own answers
------------------------------------------------------------------------------

grant select on public.reviews to authenticated;
grant insert (quarter, member_id, admin_id, seen), update (seen), delete
  on public.reviews to authenticated;

create policy "Admins see all review answers" on public.reviews
  for select to authenticated using ((select private.is_admin()));
create policy "Admins record their own answers" on public.reviews
  for insert to authenticated
  with check ((select private.is_admin()) and admin_id = (select private.current_member_id()));
create policy "Admins change their own answers" on public.reviews
  for update to authenticated
  using ((select private.is_admin()) and admin_id = (select private.current_member_id()))
  with check ((select private.is_admin()) and admin_id = (select private.current_member_id()));
create policy "Admins remove their own answers" on public.reviews
  for delete to authenticated
  using ((select private.is_admin()) and admin_id = (select private.current_member_id()));

------------------------------------------------------------------------------
-- listing_edits: super admin only (writes come from triggers and Undo)
------------------------------------------------------------------------------

grant select on public.listing_edits to authenticated;

create policy "Only the super admin sees the edit log" on public.listing_edits
  for select to authenticated using ((select private.is_super_admin()));

------------------------------------------------------------------------------
-- site_settings: public; admins edit (ad space guarded by trigger)
------------------------------------------------------------------------------

grant select on public.site_settings to anon, authenticated;
grant update (meeting_day, meeting_start, meeting_end, timezone, venue, address,
              no_meeting_dates, review_due_date, amount_flag_threshold_cents, max_businesses,
              ad_enabled, ad_price_cents, ad_min_run_weeks, ad_spots)
  on public.site_settings to authenticated;

create policy "Anyone can read site settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins edit site settings" on public.site_settings
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

------------------------------------------------------------------------------
-- guidelines: public; admins edit
------------------------------------------------------------------------------

grant select on public.guidelines to anon, authenticated;
grant insert (section, title, body, position), update (section, title, body, position), delete
  on public.guidelines to authenticated;

create policy "Anyone can read the guidelines" on public.guidelines
  for select to anon, authenticated using (true);
create policy "Admins add guideline sections" on public.guidelines
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins edit guidelines" on public.guidelines
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins remove guideline sections" on public.guidelines
  for delete to authenticated using ((select private.is_admin()));

------------------------------------------------------------------------------
-- email_prefs: each member their own
------------------------------------------------------------------------------

grant select on public.email_prefs to authenticated;
grant update (monday_reminder, referral_updates, new_referral) on public.email_prefs to authenticated;

create policy "Members see their own email settings" on public.email_prefs
  for select to authenticated using (member_id = (select private.current_member_id()));
create policy "Members change their own email settings" on public.email_prefs
  for update to authenticated
  using (member_id = (select private.current_member_id()))
  with check (member_id = (select private.current_member_id()));

------------------------------------------------------------------------------
-- email_log: written by server code with the secret key; admins can read
------------------------------------------------------------------------------

grant select on public.email_log to authenticated;

create policy "Admins read the email log" on public.email_log
  for select to authenticated using ((select private.is_admin()));
