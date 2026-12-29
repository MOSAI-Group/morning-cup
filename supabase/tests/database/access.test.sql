-- Proves the "Roles and access rules" table in docs/BUILD_PLAN.md: each role
-- can do what it should and nothing else. Runs against supabase/seed.sql.
-- Run with: npm run db:test

begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

------------------------------------------------------------------------------
-- Helpers to act as someone
------------------------------------------------------------------------------

create schema tests;
grant usage on schema tests to anon, authenticated;

create function tests.sign_up(p_email text) returns uuid
language sql security definer set search_path = '' as $$
  insert into auth.users (id, email, aud, role)
  values (gen_random_uuid(), p_email, 'authenticated', 'authenticated')
  returning id
$$;

create function tests.act_as(p_email text) returns void
language plpgsql set search_path = '' as $$
declare
  uid uuid;
begin
  perform set_config('role', 'postgres', true);
  select id into uid from auth.users where email = p_email;
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'email', p_email)::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

create function tests.act_as_visitor() returns void
language plpgsql set search_path = '' as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  perform set_config('role', 'anon', true);
end;
$$;

create function tests.reset() returns void
language plpgsql set search_path = '' as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated;

create function tests.member_id(p_slug text) returns uuid
language sql security definer set search_path = '' as $$
  select id from public.members where slug = p_slug
$$;
grant execute on function tests.member_id(text) to anon, authenticated;

-- Seeded members sign in for the first time.
select tests.sign_up('drew@example.com');
select tests.sign_up('avery.admin@example.com');
select tests.sign_up('member@example.com');
select tests.sign_up('jordan.lee@example.com');
select tests.sign_up('pending@example.com');
select tests.sign_up('draft@example.com');
select tests.sign_up('newcomer@example.com');

select is(
  (select count(*) from public.members where user_id is not null),
  6::bigint,
  'Signing in with a listed email claims that member row');

------------------------------------------------------------------------------
-- Visitor
------------------------------------------------------------------------------

select tests.act_as_visitor();

select throws_ok('select * from public.members', '42501', null,
  'Visitor: cannot read the members table');
select throws_ok('select * from public.businesses', '42501', null,
  'Visitor: cannot read the businesses table');
select is((select count(*) from public.public_directory), 7::bigint,
  'Visitor: directory shows only active listings');
select is(
  (select jsonb_array_length(businesses) from public.public_directory where slug = 'morgan-member'), 2,
  'Visitor: directory includes each listing''s businesses');
select is((select email from public.member_contact('morgan-member')), 'member@example.com',
  'Visitor: can see phone and email on an active profile');
select is_empty($$ select * from public.member_contact('sam-pending') $$,
  'Visitor: no contact details for a listing that is not active');
select is((select won_total_cents from public.homepage_stats()), 730000::bigint,
  'Visitor: homepage Won total leaves out flagged amounts');
select throws_ok('select * from public.referrals', '42501', null,
  'Visitor: cannot read referrals');
select throws_ok($$ update public.site_settings set venue = 'x' $$, '42501', null,
  'Visitor: cannot edit site settings');
select is((select count(*) from public.guidelines), 9::bigint,
  'Visitor: can read the guidelines');
select lives_ok($$ insert into public.contact_messages (name, email, topic, message)
                   values ('Pat Visitor', 'pat@example.com', 'visiting', 'Can I come on Tuesday?') $$,
  'Visitor: sends a contact message');
select throws_ok('select * from public.contact_messages', '42501', null,
  'Visitor: cannot read contact messages');
select throws_ok($$ insert into public.contact_messages (name, email, topic, message)
                    values ('Pat', 'pat@example.com', 'sales', 'Hi') $$, '23514', null,
  'Visitor: contact topic must be one of the form''s choices');
select throws_ok($$ insert into public.contact_messages (name, email, message)
                    select 'Pat', 'flood@example.com', 'Hi' from generate_series(1, 6) $$,
  'P0001', 'Too many messages. Please try again later.',
  'Visitor: more than 5 messages an hour from one address is refused');
select throws_ok($$ select public.approve_listing(tests.member_id('sam-pending')) $$, '42501', null,
  'Visitor: cannot approve listings');

select tests.reset();
select hasnt_column('public', 'public_directory', 'email', 'Directory view has no email column');
select hasnt_column('public', 'public_directory', 'phone', 'Directory view has no phone column');

------------------------------------------------------------------------------
-- Member (Morgan: active, two businesses)
------------------------------------------------------------------------------

select tests.act_as('member@example.com');

select is((select count(*) from public.members), 7::bigint,
  'Member: sees active listings');
select is((select email::text from public.members where slug = 'jordan-lee'), 'jordan.lee@example.com',
  'Member: sees other members'' email');
select is_empty($$ select 1 from public.members where slug in ('sam-pending', 'quinn-draft', 'taylor-paused') $$,
  'Member: does not see pending, draft or paused listings');

select is_empty($$ update public.members set title = 'Head Baker' where slug = 'morgan-member' returning id $$,
  'Member: cannot edit their live listing directly');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"title": "Baker"}'::jsonb) $$,
  'Member: proposes an edit to their own live listing');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"title": "Head Baker"}'::jsonb) $$,
  'Member: proposes again');
select is((select count(*)::int from public.listing_changes where status = 'pending'), 1,
  'Member: a newer edit replaces their waiting one');
select lives_ok($$ select public.withdraw_listing_change((select id from public.listing_changes where status = 'pending')) $$,
  'Member: withdraws their own waiting edit');
select is((select count(*)::int from public.listing_changes where status = 'pending'), 0,
  'Member: the withdrawn edit is no longer waiting');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"title": "Head Baker"}'::jsonb) $$,
  'Member: proposes it again');
select is((select changes ->> 'title' from public.listing_changes where status = 'pending'), 'Head Baker',
  'Member: sees their own waiting edit');
select throws_ok($$ select public.propose_listing_change(tests.member_id('jordan-lee'), 'profile', '{"title": "x"}'::jsonb) $$,
  '42501', null, 'Member: cannot propose edits to someone else''s listing');
select throws_ok($$ select public.approve_listing_change((select id from public.listing_changes where status = 'pending')) $$,
  '42501', null, 'Member: cannot approve their own edit');
select is((select title from public.members where slug = 'morgan-member'), 'Owner',
  'Member: the listing is unchanged until approved');
select tests.act_as('jordan.lee@example.com');
select is((select count(*)::int from public.listing_changes), 0, 'Member: cannot see others'' waiting edits');
select tests.act_as('avery.admin@example.com');
select lives_ok($$ select public.approve_listing_change((select id from public.listing_changes where status = 'pending')) $$,
  'Admin: approves a member''s own edit');
select tests.act_as('member@example.com');
select is((select title from public.members where slug = 'morgan-member'), 'Head Baker',
  'Member: the approved edit is live');
select throws_ok($$ update public.members set role = 'admin' where slug = 'morgan-member' $$, '42501', null,
  'Member: cannot change own role');
select throws_ok($$ update public.members set status = 'active' where slug = 'morgan-member' $$, '42501', null,
  'Member: cannot change own status');
select throws_ok($$ update public.members set slug = 'morgan' where slug = 'morgan-member' $$, '42501', null,
  'Member: cannot change own profile address');
select is_empty($$ update public.members set title = 'x' where slug = 'jordan-lee' returning id $$,
  'Member: cannot edit someone else''s listing');

select throws_ok($$ insert into public.businesses (member_id, name) values (tests.member_id('morgan-member'), 'Morgan Gifts') $$,
  '42501', null, 'Member: cannot add a business to their live listing directly');
select is_empty($$ update public.businesses set name = 'x' where member_id = tests.member_id('morgan-member') returning id $$,
  'Member: cannot rename a business on their live listing directly');
select is_empty($$ delete from public.businesses where member_id = tests.member_id('morgan-member') returning id $$,
  'Member: cannot remove a business from their live listing directly');
select tests.act_as('drew@example.com');
select lives_ok($$ insert into public.businesses (member_id, name) values (tests.member_id('morgan-member'), 'Morgan Gifts') $$,
  'Super admin: adds a third business');
select is((select slug from public.businesses where name = 'Morgan Gifts'), 'morgan-gifts',
  'Business slug is made from its name');
select lives_ok($$ insert into public.businesses (member_id, name) values
  (tests.member_id('morgan-member'), 'Morgan Flowers') $$, 'Super admin: adds a fourth business');
select lives_ok($$ insert into public.businesses (member_id, name) values
  (tests.member_id('morgan-member'), 'Morgan Rentals') $$, 'Super admin: adds a fifth business');
select throws_ok($$ insert into public.businesses (member_id, name) values (tests.member_id('morgan-member'), 'One Too Many') $$,
  '23514', null,
  'No listing can have more than 5 businesses');
select tests.act_as('member@example.com');
select throws_ok($$ insert into public.businesses (member_id, name) values (tests.member_id('jordan-lee'), 'Sneaky') $$,
  '42501', null,
  'Member: cannot add a business to someone else''s listing');

select is_empty($$ select * from public.listing_edits $$,
  'Member: cannot see the edit log');
select tests.reset();
select is((select count(*) from public.listing_edits), 4::bigint,
  'Edit log: holds the member''s title change and added businesses, not seed data');
select tests.act_as('member@example.com');

select lives_ok($$
  insert into public.referrals (from_member_id, to_member_id, contact_name, need)
  values (tests.member_id('morgan-member'), tests.member_id('jordan-lee'), 'Kim Doe', 'Wants a trainer')
$$, 'Member: sends a referral');
select throws_ok($$
  insert into public.referrals (from_member_id, to_member_id, contact_name, need)
  values (tests.member_id('jordan-lee'), tests.member_id('riley-park'), 'Forged', 'x')
$$, '42501', null, 'Member: cannot send a referral as someone else');
select throws_ok($$
  insert into public.referrals (from_member_id, to_member_id, contact_name, need)
  values (tests.member_id('morgan-member'), tests.member_id('taylor-paused'), 'Kim Doe', 'x')
$$, '42501', null, 'Member: cannot refer to a paused listing');
select throws_ok($$
  insert into public.referrals (from_member_id, to_member_id, contact_name, need, status, amount_cents)
  values (tests.member_id('morgan-member'), tests.member_id('jordan-lee'), 'Kim Doe', 'x', 'won', 100)
$$, '42501', null, 'Member: cannot create a referral that is already Won');

select is((select count(*) from public.referrals), 3::bigint,
  'Member: sees only referrals they sent or received');
select is_empty($$ update public.referrals set status = 'won' where contact_name = 'Kim Doe' returning id $$,
  'Member: the sender cannot change a referral''s status');

-- Thanking the member who sent a referral that turned into business.
select tests.reset();
insert into public.referrals (from_member_id, to_member_id, contact_name, need)
values (tests.member_id('morgan-member'), tests.member_id('jordan-lee'), 'Thanks Test', 'x');
select tests.act_as('member@example.com');
select throws_ok($$ select * from public.thank_referrer((select id from public.referrals where contact_name = 'Thanks Test'), 'Thanks!') $$,
  '42501', null, 'Thanks: only the member who received the referral can thank its sender');
select throws_ok($$ select * from public.referral_week(now() - interval '7 days') $$, '42501', null,
  'Thanks: members can''t call the weekly numbers directly');
select tests.act_as('jordan.lee@example.com');
select throws_ok($$ select * from public.thank_referrer((select id from public.referrals where contact_name = 'Thanks Test'), 'Thanks!') $$,
  '23514', null, 'Thanks: only for referrals marked Won');
update public.referrals set status = 'won', amount_cents = 50000 where contact_name = 'Thanks Test';
select lives_ok($$ select * from public.thank_referrer((select id from public.referrals where contact_name = 'Thanks Test'), 'Thanks!') $$,
  'Thanks: the receiver thanks the sender of a Won referral');
select isnt((select thanked_at from public.referrals where contact_name = 'Thanks Test'), null, 'Thanks: recorded on the referral');
select is((select count(*) from public.messages where sender_id = tests.member_id('jordan-lee') and body = 'Thanks!'), 1::bigint,
  'Thanks: sent as a message to the member who referred them');
select throws_ok($$ select * from public.thank_referrer((select id from public.referrals where contact_name = 'Thanks Test'), 'Again') $$,
  'P0002', null, 'Thanks: only once per referral');
select tests.reset();
select ok((select won from public.referral_week(now() - interval '1 day')) >= 1, 'Weekly numbers: count the referral that just closed');
-- Leave no trace for the tests below.
delete from public.messages where body = 'Thanks!' and sender_id = tests.member_id('jordan-lee');
delete from public.conversations c where not exists (select 1 from public.messages m where m.conversation_id = c.id);
delete from public.referral_events where referral_id in (select id from public.referrals where contact_name = 'Thanks Test');
delete from public.referrals where contact_name = 'Thanks Test';
select tests.act_as('member@example.com');


select throws_ok($$ select public.approve_listing(tests.member_id('sam-pending')) $$, '42501', null,
  'Member: cannot approve listings');
select throws_ok($$ select public.pause_listings(array[tests.member_id('jordan-lee')]) $$, '42501', null,
  'Member: cannot pause listings');
select throws_ok($$ select public.confirm_amount(gen_random_uuid()) $$, '42501', null,
  'Member: cannot confirm amounts');
select throws_ok($$ select public.set_member_role(tests.member_id('morgan-member'), 'admin') $$, '42501', null,
  'Member: cannot make anyone an admin');
select is_empty($$ update public.site_settings set venue = 'Elsewhere' returning id $$,
  'Member: cannot edit meeting details');
select is_empty($$ update public.guidelines set body = 'x' returning id $$,
  'Member: cannot edit the guidelines');
select is((select count(*) from public.email_prefs), 1::bigint,
  'Member: sees only their own email settings');
select lives_ok($$ update public.email_prefs set monday_reminder = false $$,
  'Member: turns off the Monday reminder');

------------------------------------------------------------------------------
-- Receiver (Jordan) moves the referral along
------------------------------------------------------------------------------

select tests.act_as('jordan.lee@example.com');

select lives_ok($$ update public.referrals set status = 'contacted' where contact_name = 'Kim Doe' $$,
  'Receiver: marks a referral Contacted');
select lives_ok($$ update public.referrals set status = 'won', amount_cents = 120000 where contact_name = 'Kim Doe' $$,
  'Receiver: marks it Won with an amount');
select is((select amount_flagged from public.referrals where contact_name = 'Kim Doe'), false,
  'Receiver: an ordinary amount is not flagged');
select is((select count(*) from public.referral_events e join public.referrals r on r.id = e.referral_id
            where r.contact_name = 'Kim Doe'), 3::bigint,
  'Receiver: every status change is recorded');
select lives_ok($$ update public.referrals set amount_cents = 5000000 where contact_name = 'Kim Doe' $$,
  'Receiver: corrects the amount');
select is((select amount_flagged from public.referrals where contact_name = 'Kim Doe'), true,
  'Receiver: an amount over the threshold is flagged');
select throws_ok($$ update public.referrals set amount_flagged = false where contact_name = 'Kim Doe' $$, '42501', null,
  'Receiver: cannot clear the flag');

------------------------------------------------------------------------------
-- New person joining
------------------------------------------------------------------------------

select tests.act_as('newcomer@example.com');

select lives_ok($$ insert into public.members (first_name, last_name) values ('Jordan', 'Lee') $$,
  'Newcomer: starts a listing');
select tests.reset();
select results_eq(
  $$ select slug, status::text, role::text, email::text from public.members where email = 'newcomer@example.com' $$,
  $$ values ('jordan-lee-2', 'draft', 'member', 'newcomer@example.com') $$,
  'Newcomer: listing starts as a draft member with a unique address');

select tests.act_as('newcomer@example.com');
select throws_ok($$ insert into public.members (first_name, last_name) values ('Second', 'Try') $$, '23505', null,
  'Newcomer: only one listing per person');
select throws_ok($$ select public.submit_listing() $$, '23514', null,
  'Newcomer: cannot submit without a business');

select tests.act_as('draft@example.com');
select lives_ok($$ insert into public.businesses (member_id, name) values (tests.member_id('quinn-draft'), 'Quinn Co') $$,
  'Draft member: adds a business');
select throws_ok($$
  insert into public.referrals (from_member_id, to_member_id, contact_name, need)
  values (tests.member_id('quinn-draft'), tests.member_id('jordan-lee'), 'Kim', 'x')
$$, '42501', null, 'Draft member: cannot send referrals before approval');
select is(public.submit_listing(), 'pending'::public.member_status,
  'Draft member: submits for approval');

------------------------------------------------------------------------------
-- Admin (Avery)
------------------------------------------------------------------------------

select tests.act_as('avery.admin@example.com');

select is((select count(*) from public.members), 11::bigint,
  'Admin: sees every listing');
select is((select count(*) from public.referrals
            where tests.member_id('avery-admin') not in (from_member_id, to_member_id)), 0::bigint,
  'Admin: cannot read referral details (who, what, contact) of other members');
select is((select count(*) from public.referral_events e join public.referrals r on r.id = e.referral_id
            where tests.member_id('avery-admin') not in (r.from_member_id, r.to_member_id)), 0::bigint,
  'Admin: cannot read other members'' referral history');
select is((select (public.admin_referral_summary()->>'sent')::int), 6,
  'Admin: sees the number of referrals sent this year');
select is((select jsonb_array_length(public.admin_referral_summary()->'referrers')), 5,
  'Admin: sees each referrer''s name and count');
select ok((select not (public.admin_referral_summary()::text ilike '%Kim Doe%')),
  'Admin: the numbers don''t include who the referral was for');
select lives_ok($$ select public.approve_listing(tests.member_id('sam-pending')) $$,
  'Admin: approves a listing');
select is((select status::text from public.members where slug = 'sam-pending'), 'active',
  'Admin: approved listing is active');
select throws_ok($$ select public.approve_listing(tests.member_id('sam-pending')) $$, 'P0002', null,
  'Admin: a listing someone already handled is gone from the queue');
select throws_ok($$ select public.send_back_listing(tests.member_id('quinn-draft'), '  ') $$, '23514', null,
  'Admin: sending back needs a note');
select lives_ok($$ select public.send_back_listing(tests.member_id('quinn-draft'), 'Please add a headshot.') $$,
  'Admin: sends a listing back with a note');
select is((select admin_note from public.members where slug = 'quinn-draft'), 'Please add a headshot.',
  'Admin: the note is saved for the member');

select lives_ok($$ update public.members set city = 'Chattanooga' where slug = 'riley-park' $$,
  'Admin: edits someone''s listing');

select throws_ok($$ select public.confirm_amount(
    (select r.id from public.referrals r join public.members m on m.id = r.to_member_id where m.slug = 'jordan-lee' and r.amount_flagged limit 1), 500000) $$,
  '42501', null, 'Admin: cannot confirm amounts (that''s the super admin''s)');

select lives_ok($$ update public.site_settings set venue = 'New Venue', no_meeting_dates = array['2026-12-29'::date] $$,
  'Admin: edits meeting details');
select throws_ok($$ update public.site_settings set ad_enabled = true $$, '42501', null,
  'Admin: cannot switch on ad space');
select isnt_empty($$ update public.guidelines set body = 'Updated' where section = '1' returning id $$,
  'Admin: edits the guidelines');
select results_eq($$ select name from public.contact_messages $$, $$ values ('Pat Visitor'::text) $$,
  'Admin: reads contact messages');
select isnt_empty($$ update public.contact_messages set handled_at = now() returning id $$,
  'Admin: marks contact messages handled');
select is_empty($$ select * from public.listing_edits $$,
  'Admin: cannot see the edit log');
select throws_ok($$ select public.undo_listing_edit(1) $$, '42501', null,
  'Admin: cannot undo edits');
select throws_ok($$ select public.set_member_role(tests.member_id('jordan-lee'), 'admin') $$, '42501', null,
  'Admin: cannot add admins');

select lives_ok($$ insert into public.reviews (quarter, member_id, admin_id, seen)
                   values ('2027-Q1', tests.member_id('jordan-lee'), tests.member_id('avery-admin'), false) $$,
  'Admin: records a review answer');
select throws_ok($$ insert into public.reviews (quarter, member_id, admin_id, seen)
                    values ('2027-Q1', tests.member_id('riley-park'), tests.member_id('blake-admin'), true) $$,
  '42501', null, 'Admin: cannot answer for another admin');

select results_eq($$ select * from public.pause_listings(array[tests.member_id('jordan-lee')]) $$,
  $$ values (tests.member_id('jordan-lee')) $$,
  'Admin: pauses a listing');
select tests.act_as_visitor();
select is_empty($$ select 1 from public.public_directory where slug = 'jordan-lee' $$,
  'Paused listing disappears from the directory');
select tests.act_as('avery.admin@example.com');
select lives_ok($$ select public.restore_listing(tests.member_id('jordan-lee')) $$,
  'Admin: restores a paused listing');

------------------------------------------------------------------------------
-- Super admin (Drew)
------------------------------------------------------------------------------

select tests.act_as('drew@example.com');

select is((select count(*) from public.referrals), 6::bigint,
  'Super admin: sees every referral in full');
select lives_ok($$ select public.confirm_amount((select id from public.referrals where contact_name = 'Kim Doe'), 500000) $$,
  'Super admin: confirms and corrects a flagged amount');
select results_eq(
  $$ select amount_cents, amount_flagged from public.referrals where contact_name = 'Kim Doe' $$,
  $$ values (500000::bigint, false) $$,
  'Super admin: corrected amount is trusted');

select isnt_empty($$ select * from public.listing_edits where field = 'title' $$,
  'Super admin: sees the edit log');
select lives_ok($$ select public.undo_listing_edit(
                     (select id from public.listing_edits where field = 'title' order by id limit 1)) $$,
  'Super admin: undoes an edit');
select is((select title from public.members where slug = 'morgan-member'), 'Owner',
  'Super admin: undo restores the old value');
select lives_ok($$ select public.undo_listing_edit(
                     (select id from public.listing_edits where field = 'business_added' order by id limit 1)) $$,
  'Super admin: undoes an added business');
select is((select count(*) from public.businesses where name = 'Morgan Gifts'), 0::bigint,
  'Super admin: the added business is removed');

select lives_ok($$ update public.site_settings set ad_enabled = true $$,
  'Super admin: switches on ad space');
select lives_ok($$ select public.set_member_role(tests.member_id('riley-park'), 'admin') $$,
  'Super admin: makes a member an admin');
select throws_ok($$ select public.set_member_role(tests.member_id('drew-sample'), 'member') $$, '23514', null,
  'Super admin: cannot demote the super admin');
select throws_ok($$ select public.set_member_role(tests.member_id('avery-admin'), 'super_admin') $$, '23514', null,
  'Super admin: a second super admin is not allowed');
select lives_ok($$ select public.change_member_slug(tests.member_id('riley-park'), 'riley-park-web') $$,
  'Super admin: changes a profile address');
select is((select member_id from public.slug_redirects where old_slug = 'riley-park'), tests.member_id('riley-park-web'),
  'Super admin: the old address redirects');

select lives_ok($$ select public.transfer_super_admin(tests.member_id('avery-admin')) $$,
  'Super admin: hands super admin to Avery');
select tests.reset();
select results_eq(
  $$ select slug from public.members where role = 'super_admin' $$,
  $$ values ('avery-admin') $$,
  'There is exactly one super admin after a transfer');
select tests.act_as('drew@example.com');
select throws_ok($$ update public.site_settings set ad_enabled = false $$, '42501', null,
  'Former super admin: no longer controls ad space');

------------------------------------------------------------------------------
-- Deleting a profile, and removing a former member's name
------------------------------------------------------------------------------

select tests.act_as('jordan.lee@example.com');
select lives_ok($$ select public.delete_own_profile() $$,
  'Member: deletes their own profile');
select tests.reset();
select is((select count(*) from public.businesses where member_id = '00000000-0000-4000-a000-000000000006'),
  0::bigint, 'Deleted profile: businesses are gone');
select results_eq(
  $$ select status::text, user_id is null, deleted_at is not null, email::text like 'former-%@deleted.invalid',
            slug like 'former-%', title is null and phone is null, first_name || ' ' || last_name
       from public.members where id = '00000000-0000-4000-a000-000000000006' $$,
  $$ values ('archived', true, true, true, true, true, 'Jordan Lee') $$,
  'Deleted profile: sign-in, email, address and details are cleared; the name stays');
select isnt_empty($$ select 1 from public.referrals where from_member_id = '00000000-0000-4000-a000-000000000006' $$,
  'Deleted profile: referral history is kept');
select is_empty($$ select 1 from public.public_directory where id = '00000000-0000-4000-a000-000000000006' $$,
  'Deleted profile: gone from the directory');
select is_empty($$ select 1 from public.listing_edits where member_id = '00000000-0000-4000-a000-000000000006' $$,
  'Deleted profile: removing its businesses is not logged as listing edits');

select tests.act_as('avery.admin@example.com');
select throws_ok($$ select public.delete_own_profile() $$, '23514', null,
  'Super admin: must hand over super admin before deleting their profile');

select tests.act_as('member@example.com');
select throws_ok($$ select public.remove_former_member_name('00000000-0000-4000-a000-000000000006') $$,
  '42501', null, 'Member: cannot remove a former member''s name');

select tests.act_as('drew@example.com');
select lives_ok($$ select public.remove_former_member_name('00000000-0000-4000-a000-000000000006') $$,
  'Admin: removes a former member''s name');
select tests.reset();
select is((select first_name || ' ' || last_name from public.members where id = '00000000-0000-4000-a000-000000000006'),
  'Former Member', 'Former member: shows as "Former Member"');
select tests.act_as('drew@example.com');
select throws_ok($$ select public.remove_former_member_name(tests.member_id('morgan-member')) $$,
  'P0002', null, 'Admin: cannot remove a current member''s name');

------------------------------------------------------------------------------
-- Visitor messages to a member (inquiries)
------------------------------------------------------------------------------

select tests.act_as_visitor();
select lives_ok($$ select * from public.send_inquiry('morgan-member', 'Pat Visitor', 'pat@visitor.test', null, 'Do you cater?') $$,
  'Visitor: messages a member from their profile');
select throws_ok($$ insert into public.inquiries (member_id, name, email, message)
                   values (tests.member_id('morgan-member'), 'x', 'x@y.test', 'x') $$,
  '42501', null, 'Visitor: cannot write inquiries directly');
select throws_ok($$ select * from public.send_inquiry('quinn-draft', 'Pat', 'pat@visitor.test', null, 'Hi') $$,
  'P0002', null, 'Visitor: cannot message a listing that isn''t live');
select throws_ok($$ select count(*) from public.inquiries $$, '42501', null, 'Visitor: cannot read inquiries');

select tests.act_as('drew@example.com');
select is((select count(*)::int from public.inquiries), 0, 'Admin: cannot read other members'' inquiries');

select tests.act_as('member@example.com');
select is((select count(*)::int from public.inquiries), 1, 'Member: reads inquiries sent to them');
select is((select inquiries::int from public.unread_counts()), 1, 'Member: unread count includes the inquiry');
select lives_ok($$ select public.mark_inquiry_read((select id from public.inquiries limit 1)) $$,
  'Member: marks an inquiry read');
select is((select inquiries::int from public.unread_counts()), 0, 'Member: unread count clears once read');

------------------------------------------------------------------------------
-- Member-to-member messages
------------------------------------------------------------------------------

select tests.act_as('member@example.com');
select is((select notify from public.send_message(tests.member_id('drew-sample'), 'Coffee Tuesday?')), true,
  'Member: messages another member; the first unread one emails them');
select is((select notify from public.send_message(tests.member_id('drew-sample'), 'Or Wednesday')), false,
  'Member: a second unread message doesn''t email again');
select throws_ok($$ select * from public.send_message(tests.member_id('morgan-member'), 'Note to self') $$,
  'P0002', null, 'Member: cannot message themselves');
select throws_ok($$ select * from public.send_message(tests.member_id('quinn-draft'), 'Hi') $$,
  'P0002', null, 'Member: cannot message a listing that isn''t live');
select throws_ok($$ insert into public.messages (conversation_id, sender_id, body)
                   values ((select id from public.conversations limit 1), tests.member_id('morgan-member'), 'x') $$,
  '42501', null, 'Member: cannot write messages directly');

select tests.act_as('newcomer@example.com');
select throws_ok($$ select * from public.send_message(tests.member_id('drew-sample'), 'Hello') $$,
  '42501', null, 'Signed in without a live listing: cannot send messages');

select tests.act_as('avery.admin@example.com');
select is((select count(*)::int from public.messages), 0, 'Admin: cannot read other people''s messages');

select tests.act_as('drew@example.com');
select is((select count(*)::int from public.messages), 2, 'Member: reads messages sent to them');
select is((select messages::int from public.unread_counts()), 1, 'Member: unread count shows the unread conversation');
select lives_ok($$ select public.mark_conversation_read((select id from public.conversations limit 1)) $$,
  'Member: opening a conversation marks it read');
select is((select messages::int from public.unread_counts()), 0, 'Member: unread count clears once read');
select is((select notify from public.send_message(tests.member_id('morgan-member'), 'Tuesday works')), true,
  'Member: replies in the same conversation, which emails the other member');
select is((select count(*)::int from public.conversations), 1, 'Messages: one conversation per pair');

-- Inbox actions (Drew's side only)
select tests.act_as('drew@example.com');
select lives_ok($$ select public.update_mailbox(array[(select id from public.conversations limit 1)], '{}', 'unread') $$,
  'Inbox: marks a conversation unread');
select is((select messages::int from public.unread_counts()), 1, 'Inbox: marked-unread counts in the bubble');
select lives_ok($$ select public.update_mailbox(array[(select id from public.conversations limit 1)], '{}', 'archive') $$,
  'Inbox: archives a conversation');
select is((select box from public.my_conversations()), 'archived', 'Inbox: archived conversation moves to Archived');
select tests.act_as('member@example.com');
select is((select box from public.my_conversations()), 'inbox', 'Inbox: archiving is only on your own side');
select tests.reset();
update public.conversation_states set archived_at = archived_at - interval '1 minute'; -- tests share one clock
select tests.act_as('member@example.com');
select lives_ok($$ select public.send_message(tests.member_id('drew-sample'), 'One more thing') $$, 'Member: sends another message');
select tests.act_as('drew@example.com');
select is((select box from public.my_conversations()), 'inbox', 'Inbox: a new message brings an archived conversation back');
select lives_ok($$ select public.update_mailbox(array[(select id from public.conversations limit 1)], '{}', 'delete') $$,
  'Inbox: deletes a conversation');
select tests.reset();
update public.conversations set last_message_at = last_message_at - interval '2 minutes';
select tests.act_as('drew@example.com');
select is((select count(*)::int from public.my_conversations()), 0, 'Inbox: deleted conversation is hidden');
select tests.act_as('member@example.com');
select is((select count(*)::int from public.my_conversations()), 1, 'Inbox: deleting is only on your own side');
select tests.act_as('avery.admin@example.com');
select lives_ok($$ select public.update_mailbox(array[(select id from public.conversations limit 1)], '{}', 'archive') $$,
  'Inbox: someone outside the conversation changes nothing');
select is((select count(*)::int from public.conversation_states where member_id = tests.member_id('avery-admin')), 0,
  'Inbox: no state saved for outsiders');

------------------------------------------------------------------------------
-- Another admin approves an admin's edits to someone else's live listing
------------------------------------------------------------------------------

select tests.act_as('drew@example.com');
select is_empty($$ update public.members set title = 'Changed by admin'
                   where id = tests.member_id('morgan-member') returning id $$,
  'Admin: cannot change someone else''s live listing directly');
select is_empty($$ update public.businesses set name = 'Changed by admin'
                   where member_id = tests.member_id('morgan-member') returning id $$,
  'Admin: cannot change businesses on someone else''s live listing directly');
select set_config('app.skip_edit_log', '', true);
select isnt_empty($$ update public.members set title = 'Organizer' where user_id = auth.uid() and status = 'active' returning id $$,
  'Admin: edits their own live listing directly');
select isnt_empty($$ select 1 from public.admin_edit_history() where self_edit and outcome = 'direct' $$,
  'Admin: their own edit shows in the history as self-edited');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile',
                     '{"title": "Head Baker"}'::jsonb) $$,
  'Admin: proposes a change to a live listing');
select throws_ok($$ select public.approve_listing_change((select id from public.listing_changes where status = 'pending')) $$,
  '42501', null, 'Admin: cannot approve their own change');

select tests.act_as('member@example.com');
select is((select count(*)::int from public.listing_changes c join public.members m on m.id = c.member_id
            where c.proposed_by <> m.id or m.slug <> 'morgan-member'), 0,
  'Member: sees only edits they proposed to their own listing, not admins'' edits');
select throws_ok($$ select public.approve_listing_change(gen_random_uuid()) $$,
  '42501', null, 'Member: cannot approve changes');

select tests.act_as('avery.admin@example.com');
select lives_ok($$ select public.approve_listing_change((select id from public.listing_changes where status = 'pending')) $$,
  'Second admin: approves the change');
select tests.reset();
select is((select title from public.members where slug = 'morgan-member'), 'Head Baker',
  'Approved change: goes live');
select tests.act_as('avery.admin@example.com');
select throws_ok($$ select public.approve_listing_change((select id from public.listing_changes limit 1)) $$,
  'P0002', null, 'Approved change: cannot be approved twice');

select tests.act_as('drew@example.com');
select lives_ok(format($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'businesses', %L::jsonb) $$,
  jsonb_build_object(
    'member', jsonb_build_object('phone', '(423) 555-0000'),
    'businesses', jsonb_build_array(
      jsonb_build_object('name', 'Morgan Catering', 'services', '{}'::text[]),
      (select to_jsonb(b) || '{"name": "Morgan Bakes & Co"}' from public.businesses b
        where b.member_id = tests.member_id('morgan-member') order by position limit 1)))),
  'Admin: proposes new businesses for a live listing');
select tests.act_as('avery.admin@example.com');
select lives_ok($$ select public.approve_listing_change((select id from public.listing_changes where status = 'pending')) $$,
  'Second admin: approves the business change');
select tests.reset();
select is((select array_agg(name order by position) from public.businesses where member_id = tests.member_id('morgan-member')),
  array['Morgan Catering', 'Morgan Bakes & Co'], 'Approved business change: adds, renames, reorders and removes');
select is((select phone from public.members where slug = 'morgan-member'), '(423) 555-0000',
  'Approved business change: updates contact details');

select tests.act_as('drew@example.com');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"title": "Nope"}'::jsonb) $$,
  'Admin: proposes another change');
select tests.act_as('avery.admin@example.com');
select is((select (public.reject_listing_change((select id from public.listing_changes where status = 'pending'), 'Not needed')).status::text),
  'rejected', 'Second admin: rejects a change');
select tests.reset();
select isnt((select title from public.members where slug = 'morgan-member'), 'Nope', 'Rejected change: never goes live');

-- The super admin (Avery, after the transfer above) edits live listings directly.
-- (An earlier profile deletion turned edit logging off for this transaction.)
select set_config('app.skip_edit_log', '', true);
select tests.act_as('avery.admin@example.com');
update public.members set title = 'Pastry Chef' where slug = 'morgan-member';
update public.businesses set name = 'Morgan Catering Co' where member_id = tests.member_id('morgan-member') and name = 'Morgan Catering';
select tests.reset();
select is((select title from public.members where slug = 'morgan-member'), 'Pastry Chef',
  'Super admin: edits a live listing directly');
select is((select count(*)::int from public.businesses where name = 'Morgan Catering Co'), 1,
  'Super admin: edits a live business directly');
select ok(exists (select 1 from public.listing_edits where field = 'title' and after = '"Pastry Chef"'::jsonb),
  'Super admin: the direct edit is logged for Undo');

------------------------------------------------------------------------------
-- Storage
------------------------------------------------------------------------------

select tests.act_as('member@example.com');
select lives_ok(format($$ insert into storage.objects (bucket_id, name) values ('headshots', '%s/me.jpg') $$,
                       tests.member_id('morgan-member')),
  'Member: uploads a headshot to their own folder');
select throws_ok(format($$ insert into storage.objects (bucket_id, name) values ('headshots', '%s/me.jpg') $$,
                        tests.member_id('jordan-lee')),
  '42501', null, 'Member: cannot upload into someone else''s folder');

-- Question of the Day: admins only
select tests.act_as('member@example.com');
select is((select count(*)::int from public.question_of_the_day), 0, 'Member: cannot read the Question of the Day');
update public.question_of_the_day set question = 'Hacked?';
select tests.act_as('avery.admin@example.com');
select is((select question from public.question_of_the_day), '', 'Member: cannot change the Question of the Day');
select lives_ok($$ update public.question_of_the_day set question = 'Best advice this year?' where id $$,
  'Admin: writes the Question of the Day');
select is((select question from public.question_of_the_day), 'Best advice this year?', 'Admin: reads it back');
select tests.act_as_visitor();
select throws_ok($$ select question from public.question_of_the_day $$, '42501', null,
  'Visitor: cannot read the Question of the Day');

-- All activity: deleted visitor messages are kept for the super admin only
select tests.reset();
insert into public.inquiries (member_id, name, email, message)
  values (tests.member_id('morgan-member'), 'Vi Visitor', 'vi@example.org', 'Hello from the website');
select tests.act_as('member@example.com');
select lives_ok($$ select public.update_mailbox('{}', array(select id from public.inquiries where name = 'Vi Visitor'), 'delete') $$,
  'Member: deletes a visitor message');
select is((select count(*)::int from public.inquiries where name = 'Vi Visitor'), 0,
  'Member: a deleted visitor message leaves their inbox');
select throws_ok($$ select * from public.super_inquiries() $$, '42501', null, 'Member: cannot open All activity');
-- (Avery is the super admin by now, after the transfer test above.)
select tests.act_as('drew@example.com');
select throws_ok($$ select * from public.super_conversations() $$, '42501', null, 'Admin: cannot open All activity');
select tests.act_as('avery.admin@example.com');
select is((select count(*)::int from public.super_inquiries('Vi Visitor') where deleted_at is not null), 1,
  'Super admin: still sees a visitor message the member deleted');
select is((select count(*)::int from public.inquiries where name = 'Vi Visitor'), 0,
  'Super admin: their own inbox doesn''t fill with other members'' messages');
select ok((select count(*) from public.super_conversations()) > 0, 'Super admin: sees every conversation');
select throws_ok($$ insert into public.share_images (member_id, path, key) values (tests.member_id('morgan-member'), 'x', 'k') $$,
  '42501', null, 'Share images: not even the super admin writes them directly (the server does)');
select tests.act_as('member@example.com');
select throws_ok($$ insert into public.share_images (member_id, path, key) values (tests.member_id('morgan-member'), 'x', 'k') $$,
  '42501', null, 'Share images: a member cannot write one');
select tests.act_as_visitor();
select lives_ok($$ select * from public.share_images $$, 'Share images: visitors can look them up (the images are public)');
select tests.act_as('member@example.com');

-- Sign-in log: members add to their own record; only the super admin reads it
select tests.act_as('member@example.com');
select lives_ok($$ select public.record_activity('iPhone · Safari', true) $$, 'Member: a sign-in is recorded');
select lives_ok($$ select public.record_activity('iPhone · Safari') $$, 'Member: later activity is recorded');
select throws_ok($$ select * from public.access_sessions $$, '42501', null, 'Member: cannot read the sign-in log table');
select throws_ok($$ select * from public.super_access_log() $$, '42501', null, 'Member: cannot open the sign-in log');
select tests.act_as('drew@example.com');
select throws_ok($$ select * from public.super_access_people() $$, '42501', null, 'Admin: cannot open the sign-in log');
select tests.act_as('avery.admin@example.com');
select is((select count(*)::int from public.super_access_log(tests.member_id('morgan-member'))), 1,
  'Super admin: a sign-in and the activity right after it are one record');
select is((select visits_30d::int from public.super_access_people() where member_slug = 'morgan-member'), 1,
  'Super admin: sees how many times each person was active');
select tests.act_as_visitor();
select lives_ok($$ select 1 $$, 'Visitor: nothing to record');
select throws_ok($$ select public.record_activity('x') $$, '42501', null, 'Visitor: cannot record activity');

-- Retention: old records go, recent ones stay; only the server can run it
select tests.reset();
insert into public.inquiries (member_id, name, email, message, created_at)
  values (tests.member_id('morgan-member'), 'Old Visitor', 'old@example.org', 'Old message', now() - interval '13 months');
insert into public.contact_messages (name, email, message, created_at)
  values ('Old Guest', 'old@example.org', 'Old message', now() - interval '13 months');
select tests.act_as('member@example.com');
select throws_ok($$ select * from public.run_retention() $$, '42501', null, 'Member: cannot run the clean-up');
select tests.reset();
set local role service_role;
select lives_ok($$ select * from public.run_retention() $$, 'Server: runs the clean-up');
reset role;
select is((select count(*)::int from public.inquiries where name = 'Old Visitor'), 0, 'Clean-up: a 13-month-old contact-form message is gone');
select is((select count(*)::int from public.contact_messages where name = 'Old Guest'), 0, 'Clean-up: a 13-month-old Contact page message is gone');
select is((select count(*)::int from public.inquiries where name = 'Vi Visitor'), 1, 'Clean-up: a recent message stays');

-- Chain of custody: decline, remove, reinstate, histories, email log
select tests.reset();
insert into public.members (slug, first_name, last_name, email, status, role, approved_at)
values ('cc-applicant', 'Cc', 'Applicant', 'cc.applicant@example.com', 'pending', 'member', null),
       ('cc-member', 'Cc', 'Member', 'cc.member@example.com', 'active', 'member', now()),
       ('cc-admin', 'Cc', 'Admin', 'cc.admin@example.com', 'active', 'admin', now()),
       ('cc-admin-two', 'Cc', 'Admintwo', 'cc.admin2@example.com', 'active', 'admin', now());
select tests.sign_up(e) from unnest(array['cc.applicant@example.com', 'cc.member@example.com', 'cc.admin@example.com']) e;
create temporary table cc_super as select id from public.members where role = 'super_admin';
grant select on cc_super to authenticated;
create temporary table cc_super_email as select email::text as email from public.members where role = 'super_admin';

select tests.act_as('member@example.com');
select throws_ok($$ select public.decline_listing(tests.member_id('cc-applicant'), 'no') $$, '42501', null, 'Member: cannot decline');
select is((select count(*)::int from public.member_events), 0, 'Member: cannot read member history');
select throws_ok($$ select public.remove_member(tests.member_id('cc-member'), 'x') $$, '42501', null, 'Member: cannot remove anyone');
select throws_ok($$ select * from public.admin_edit_history() $$, '42501', null, 'Member: cannot read edit history');

select tests.act_as('cc.admin@example.com');
select lives_ok($$ select public.decline_listing(tests.member_id('cc-applicant'), 'Not a fit for the group') $$, 'Admin: declines a waiting listing');
select is((select status::text from public.members where slug = 'cc-applicant'), 'declined', 'Declined: status recorded');
select is((select note from public.member_events where member_id = tests.member_id('cc-applicant') and action = 'declined'),
  'Not a fit for the group', 'Declined: note kept in the history');
select is((select actor_id from public.member_events where member_id = tests.member_id('cc-applicant') and action = 'declined'),
  tests.member_id('cc-admin'), 'Declined: who did it is recorded');
select throws_ok($$ select public.remove_member(tests.member_id('cc-member'), '  ') $$, '23514', null, 'Remove: needs a reason');
select throws_ok($$ select public.remove_member(tests.member_id('cc-admin-two'), 'x') $$, '42501', null, 'Remove: an admin cannot remove another admin');
select throws_ok($$ select public.remove_member(tests.member_id('cc-admin'), 'x') $$, '42501', null, 'Remove: nobody removes themselves');
select throws_ok($$ select public.remove_member((select id from cc_super), 'x') $$, '42501', null, 'Remove: nobody removes the super admin');
select lives_ok($$ select public.remove_member(tests.member_id('cc-member'), 'Repeated spam to members') $$, 'Admin: removes a member with a reason');
select is((select status::text from public.members where slug = 'cc-member'), 'removed', 'Removed: status recorded');
select is((select note from public.member_events where member_id = tests.member_id('cc-member') and action = 'removed'),
  'Repeated spam to members', 'Removed: reason kept in the history');
select lives_ok($$ select * from public.admin_edit_history() $$, 'Admin: reads the edit history');
select throws_ok($$ select * from public.super_email_log() $$, '42501', null, 'Admin: cannot read the email log');

select tests.act_as_visitor();
select is_empty($$ select 1 from public.public_directory where slug = 'cc-member' $$, 'Visitor: a removed member is out of the directory');

select tests.act_as('cc.member@example.com');
select throws_ok($$ select public.delete_own_profile() $$, '23514', null, 'Removed member: cannot delete the record to rejoin');
select throws_ok($$ select public.send_message(tests.member_id('morgan-member'), 'hi') $$, null, null, 'Removed member: cannot message');

select tests.act_as('cc.admin@example.com');
select lives_ok($$ select public.reinstate_member(tests.member_id('cc-member'), 'Spoke with them; resolved') $$, 'Admin: reinstates with a reason');
select is((select status::text from public.members where slug = 'cc-member'), 'active', 'Reinstated: approved listing is live again');

select tests.reset();
select tests.act_as((select email from cc_super_email));
select lives_ok($$ select * from public.super_email_log() $$, 'Super admin: reads the email log');
select tests.act_as('member@example.com');
select throws_ok($$ select * from public.email_contents $$, '42501', null, 'Member: cannot read email copies');


-- Admin discussion on a waiting application
select tests.reset();
insert into public.members (slug, first_name, last_name, email, status, role)
values ('cc-disc', 'Cc', 'Discussed', 'cc.disc@example.com', 'pending', 'member');
select tests.sign_up('cc.admin2@example.com');
select tests.act_as('cc.admin@example.com');
select lives_ok($$ select public.add_application_note(tests.member_id('cc-disc'), 'Do we know this person?') $$,
  'Discussion: an admin asks the other admins about a waiting application');
select throws_ok($$ select public.add_application_note(tests.member_id('cc-disc'), '   ') $$,
  '23514', null, 'Discussion: an empty note is refused');
select tests.act_as('cc.admin2@example.com');
select is((select count(*)::int from public.application_notes where member_id = tests.member_id('cc-disc')), 1,
  'Discussion: other admins see the note');
select lives_ok($$ select public.add_application_note(tests.member_id('cc-disc'), 'Yes, came twice in November.') $$,
  'Discussion: another admin replies');
select lives_ok($$ select public.add_application_note(tests.member_id('cc-disc'), 'Cc, can you check?', array[tests.member_id('cc-admin'), tests.member_id('cc-admin-two')]) $$,
  'Discussion: an admin tags another admin');
select is((select tagged from public.application_notes where body = 'Cc, can you check?'), array[tests.member_id('cc-admin')],
  'Discussion: tagging yourself is dropped');
select throws_ok($$ select public.add_application_note(tests.member_id('cc-disc'), 'hey', array[tests.member_id('cc-member')]) $$,
  '23514', null, 'Discussion: only admins can be tagged');
select tests.act_as('cc.member@example.com');
select is((select count(*)::int from public.application_notes), 0, 'Discussion: members can''t read admin notes');
select throws_ok($$ select public.add_application_note(tests.member_id('cc-disc'), 'hi') $$,
  '42501', null, 'Discussion: members can''t post');
select throws_ok($$ insert into public.application_notes (member_id, body) values (tests.member_id('cc-disc'), 'x') $$,
  '42501', null, 'Discussion: nobody writes notes directly');
select tests.reset();
select is((select status::text from public.members where slug = 'cc-disc'), 'pending', 'Discussion: the application stays in the queue');
select tests.act_as('cc.admin@example.com');
select lives_ok($$ select public.approve_listing(tests.member_id('cc-disc')) $$, 'Discussion: an admin then approves it');
select throws_ok($$ select public.add_application_note(tests.member_id('cc-disc'), 'late') $$,
  'P0002', null, 'Discussion: no new notes once it''s decided');
select is((select count(*)::int from public.application_notes where member_id = tests.member_id('cc-disc')), 3,
  'Discussion: the notes stay on record after the decision');

------------------------------------------------------------------------------
-- Notifications from Morning Cup (admins to members)
------------------------------------------------------------------------------

select tests.act_as('cc.member@example.com');
select throws_ok($$ select * from public.admin_send_notification(array[tests.member_id('cc-member')], 'Hello', false) $$,
  '42501', null, 'Notifications: members can''t send them');
select tests.act_as('cc.admin@example.com');
select is((select count(*)::int from public.admin_send_notification(array[tests.member_id('cc-member'), gen_random_uuid()], 'Dues are due Friday.', false)),
  1, 'Notifications: an admin sends one, only to real current members');
select is((select count(*)::int from public.admin_send_notification(array[tests.member_id('quinn-draft')], 'x', false)),
  0, 'Notifications: nothing goes to a listing that isn''t live or paused');
select is((select count(*)::int from public.admin_send_notification(array[tests.member_id('cc-member')], E'Check-in\nHow are things?', true)),
  1, 'Notifications: an admin sends one with replies on');

select tests.act_as('cc.member@example.com');
select is((select mine::int from public.admin_thread_unread()), 2, 'Notifications: the member has 2 unread');
select is((select count(*)::int from public.admin_threads), 2, 'Notifications: the member sees their own');
select is((select subject from public.admin_threads where subject like 'Check%'), 'Check-in',
  'Notifications: the list shows the first line of the message');
select throws_ok($$ select * from public.reply_admin_thread((select id from public.admin_threads where subject = 'Dues are due Friday.'), 'ok') $$,
  '42501', null, 'Notifications: no reply while replies are off');
select throws_ok($$ select public.set_admin_thread_replies((select id from public.admin_threads where subject = 'Dues are due Friday.'), true) $$,
  '42501', null, 'Notifications: members can''t turn replies on');
select lives_ok($$ select * from public.reply_admin_thread((select id from public.admin_threads where subject = 'Check-in'), 'All good!') $$,
  'Notifications: the member replies when replies are on');
select lives_ok($$ select public.read_admin_thread((select id from public.admin_threads where subject = 'Dues are due Friday.')) $$,
  'Notifications: opening one marks it read');
select is((select mine::int from public.admin_thread_unread()), 0, 'Notifications: replying and opening leave none unread');
select is((select for_admins::int from public.admin_thread_unread()), 0, 'Notifications: members see no admin count');
select throws_ok($$ insert into public.admin_posts (thread_id, from_admin, body) values ((select id from public.admin_threads limit 1), true, 'x') $$,
  '42501', null, 'Notifications: nobody writes posts directly');

select tests.act_as('cc.admin@example.com');
select lives_ok($$ select public.set_admin_thread_replies((select id from public.admin_threads where subject = 'Dues are due Friday.'), true) $$,
  'Notifications: an admin turns replies on for one already sent');
select tests.act_as('cc.member@example.com');
select lives_ok($$ select * from public.reply_admin_thread((select id from public.admin_threads where subject = 'Dues are due Friday.'), 'Paid!') $$,
  'Notifications: then the member can reply');
select tests.act_as('cc.admin@example.com');
select lives_ok($$ select public.set_admin_thread_replies((select id from public.admin_threads where subject = 'Check-in'), false) $$,
  'Notifications: an admin turns replies off');
select tests.act_as('cc.member@example.com');
select throws_ok($$ select * from public.reply_admin_thread((select id from public.admin_threads where subject = 'Check-in'), 'More') $$,
  '42501', null, 'Notifications: then the member can''t reply');

select tests.act_as('member@example.com');
select is((select count(*)::int from public.admin_threads), 0, 'Notifications: other members see none of them');
select is((select count(*)::int from public.admin_posts), 0, 'Notifications: or their posts');
select throws_ok($$ select * from public.reply_admin_thread((select id from public.admin_threads limit 1), 'hi') $$,
  'P0002', null, 'Notifications: and can''t reply to them');

select tests.act_as('cc.admin2@example.com');
select is((select for_admins::int from public.admin_thread_unread()), 2, 'Notifications: every admin sees the new replies');
select lives_ok($$ select * from public.reply_admin_thread((select id from public.admin_threads where subject = 'Check-in'), 'Glad to hear it.') $$,
  'Notifications: another admin replies, even with member replies off');
select is((select for_admins::int from public.admin_thread_unread()), 1, 'Notifications: replying marks that one read for admins');

select tests.act_as_visitor();
select throws_ok($$ select count(*) from public.admin_threads $$, '42501', null, 'Notifications: visitors can''t read them');

-- Weekly Asks.
select tests.act_as('member@example.com');
select lives_ok($$ select public.save_my_ask('Looking for a landlord intro') $$, 'Asks: a member posts an Ask');
select lives_ok($$ select public.save_my_ask('Looking for a landlord intro downtown') $$, 'Asks: posting again changes the open Ask');
select is((select count(*) from public.asks where member_id = tests.member_id('morgan-member')), 1::bigint, 'Asks: one open Ask per member');
select throws_ok($$ select public.save_my_ask(repeat('x', 281)) $$, '23514', null, 'Asks: 280 characters at most');
select throws_ok($$ update public.asks set body = 'x' $$, '42501', null, 'Asks: members change Asks only through the site');
select throws_ok($$ select public.remove_ask((select id from public.asks limit 1), 'x') $$, '42501', null, 'Asks: members can''t remove Asks');
select throws_ok($$ select * from public.send_week_asks(current_date) $$, '42501', null, 'Asks: members can''t send the week''s Asks');
select tests.act_as('cc.member@example.com');
select is((select count(*) from public.asks), 0::bigint, 'Asks: other members can''t see an Ask before the email goes out');
select tests.act_as('avery.admin@example.com');
select is((select count(*) from public.asks), 0::bigint, 'Asks: nor can admins');
select tests.act_as_visitor();
select throws_ok($$ select count(*) from public.asks $$, '42501', null, 'Asks: visitors can''t read them');
select tests.reset();
select is((select count(*) from public.send_week_asks(current_date, 8) where featured), 1::bigint, 'Asks: the Monday email features the open Ask');
select is((select count(*) from public.asks where sent_on is null), 0::bigint, 'Asks: and closes it');
select tests.act_as('cc.member@example.com');
select tests.act_as('cc.member@example.com');
select is((select count(*) from public.asks), 1::bigint, 'Asks: once sent, members see it');
select tests.act_as('member@example.com');
select lives_ok($$ select public.save_my_ask('Next week''s Ask') $$, 'Asks: a new Ask for next week');
select lives_ok($$ select public.delete_my_ask((select id from public.asks where sent_on is not null)) $$, 'Asks: the author takes down a sent Ask');
select is((select count(*) from public.asks), 1::bigint, 'Asks: leaving next week''s');
select tests.reset();
insert into public.asks (member_id, body, sent_on) values (tests.member_id('morgan-member'), 'Sent one', current_date);
select tests.act_as('avery.admin@example.com');
select lives_ok($$ select public.remove_ask((select id from public.asks limit 1), 'Off topic') $$, 'Asks: an admin removes an Ask');
select tests.reset();
delete from public.asks;

-- One request per member: profile and business edits decided together.
select tests.reset();
delete from public.listing_changes;
select tests.act_as('member@example.com');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"city": "Dalton, GA"}'::jsonb) $$,
  'Request: a member proposes a profile edit');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'businesses',
  jsonb_build_object('member', jsonb_build_object('phone', '423-555-0100'),
    'businesses', (select jsonb_agg(to_jsonb(b) order by b.position) from public.businesses b
                    where b.member_id = tests.member_id('morgan-member')))) $$,
  'Request: then a business edit');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"city": "Dalton, Georgia"}'::jsonb) $$,
  'Request: then changes the profile again');
select is((select count(*)::int from public.listing_changes where status = 'pending'), 2,
  'Request: saving again updates the waiting edit instead of adding one');
select is((select count(*)::int from public.listing_changes where status = 'withdrawn'), 0,
  'Request: and nothing is withdrawn along the way');
select throws_ok($$ select public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'approve') $$,
  '42501', null, 'Request: a member cannot decide their own request');
select tests.act_as('avery.admin@example.com');
select throws_ok($$ select public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'approve', null, now() - interval '1 hour') $$,
  'MC001', null, 'Request: an admin who saw an older version decides nothing');
select throws_ok($$ select public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'send_back', '  ') $$,
  '23514', null, 'Request: sending back needs a note');
select is(public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'send_back', 'Please spell out the state'),
  'sent_back', 'Request: an admin sends it back with a note');
select is((select count(*)::int from public.listing_changes where status = 'sent_back'), 2,
  'Request: both parts are sent back together');
select throws_ok($$ select public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'approve') $$,
  'P0002', null, 'Request: a decided request can''t be decided again');
select tests.act_as('member@example.com');
select is((select note from public.listing_changes where status = 'sent_back' limit 1), 'Please spell out the state',
  'Request: the member sees the admin''s note');
select isnt((select city from public.members where slug = 'morgan-member'), 'Dalton, GA',
  'Request: the listing stays as it was');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'profile', '{"city": "Dalton, Georgia"}'::jsonb) $$,
  'Request: the member sends it again');
select is((select count(*)::int from public.listing_changes where status = 'sent_back' and dismissed_at is null), 0,
  'Request: sending again settles what was sent back');
select tests.act_as('avery.admin@example.com');
select is(public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'approve', null, now()),
  'approved', 'Request: an admin approves it');
select tests.act_as('member@example.com');
select is((select city from public.members where slug = 'morgan-member'), 'Dalton, Georgia',
  'Request: the approved edit is live');
select tests.reset();
delete from public.listing_changes;

-- Photos: up to 5 per business, set through an approved edit.
select throws_ok($$ update public.businesses set photos = array['a','b','c','d','e','f']
  where id = (select id from public.businesses where member_id = tests.member_id('morgan-member') limit 1) $$,
  '23514', null, 'Photos: at most 5 per business');
select tests.act_as('member@example.com');
select lives_ok($$ select public.propose_listing_change(tests.member_id('morgan-member'), 'businesses',
  jsonb_build_object('member', '{}'::jsonb,
    'businesses', (select jsonb_agg(case when b.position = 1
                                         then to_jsonb(b) || jsonb_build_object('photos', array[tests.member_id('morgan-member') || '/p.webp'])
                                         else to_jsonb(b) end order by b.position)
                     from public.businesses b where b.member_id = tests.member_id('morgan-member')))) $$,
  'Photos: a member proposes adding one');
select tests.act_as('avery.admin@example.com');
select is(public.decide_listing_changes(tests.member_id('morgan-member'), tests.member_id('morgan-member'), 'approve'),
  'approved', 'Photos: an admin approves it');
select tests.act_as_visitor();
select is((select businesses -> 0 -> 'photos' ->> 0 from public.public_directory where slug = 'morgan-member'),
  tests.member_id('morgan-member') || '/p.webp', 'Photos: shown in the public directory');
select tests.reset();
delete from public.listing_changes;

------------------------------------------------------------------------------
-- Problems log: written only with the secret key, read only by the super
-- admin (Avery, after the transfer above).
------------------------------------------------------------------------------
select tests.reset();
insert into public.error_log (source, what, message) values ('server', 'Test', 'Body exceeded 1 MB limit.');

select tests.act_as('member@example.com');
select is((select count(*) from public.error_log), 0::bigint, 'Member: cannot read the Problems log');
select throws_ok($$ insert into public.error_log (source, what, message) values ('browser', 'x', 'y') $$,
  '42501', null, 'Member: cannot write to the Problems log');

select tests.act_as('blake.admin@example.com');
select is((select count(*) from public.error_log), 0::bigint, 'Admin: cannot read the Problems log');

select tests.act_as('avery.admin@example.com');
select is((select count(*) from public.error_log), 1::bigint, 'Super admin: reads the Problems log');
update public.error_log set looked_at = now();
select isnt((select looked_at from public.error_log limit 1), null, 'Super admin: marks a problem as looked at');
select throws_ok($$ update public.error_log set message = 'changed' $$,
  '42501', null, 'Super admin: cannot rewrite what a problem said');

select tests.reset();
delete from public.error_log;

select tests.reset();
select * from finish();
rollback;
