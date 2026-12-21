-- Sample data for local development and preview deploys. Not real members.
-- Sign in locally with any of these emails; the link arrives in Mailpit
-- (http://127.0.0.1:54324).
--   drew@example.com        super admin
--   avery.admin@example.com admin
--   member@example.com      active member with two businesses
--   pending@example.com     listing waiting for approval

insert into public.industries (name, position) values
  ('Finance & Insurance', 1),
  ('Real Estate', 2),
  ('Marketing & Design', 3),
  ('Health & Wellness', 4),
  ('Home Services', 5),
  ('Legal', 6),
  ('Technology', 7),
  ('Food & Hospitality', 8);

insert into public.members
  (id, slug, first_name, last_name, pronouns, title, email, phone, city, service_area,
   status, role, layout, joined_at, approved_at)
values
  ('00000000-0000-4000-a000-000000000001', 'drew-sample', 'Drew', 'Sample', 'he/him', 'Founder',
   'drew@example.com', '(423) 555-0101', 'Chattanooga', 'Chattanooga and North Georgia',
   'active', 'super_admin', 'tabs', '2023-01-10', '2023-01-10'),
  ('00000000-0000-4000-a000-000000000002', 'avery-admin', 'Avery', 'Admin', 'she/her', 'Insurance Agent',
   'avery.admin@example.com', '(423) 555-0102', 'Chattanooga', 'Hamilton County',
   'active', 'admin', 'tabs', '2023-03-14', '2023-03-14'),
  ('00000000-0000-4000-a000-000000000003', 'blake-admin', 'Blake', 'Admin', null, 'Realtor',
   'blake.admin@example.com', '(423) 555-0103', 'Ooltewah', 'Southeast Tennessee',
   'active', 'admin', 'tabs', '2023-05-02', '2023-05-02'),
  ('00000000-0000-4000-a000-000000000004', 'casey-admin', 'Casey', 'Admin', 'they/them', 'Attorney',
   'casey.admin@example.com', '(423) 555-0104', 'Chattanooga', 'Tennessee',
   'active', 'admin', 'tabs', '2023-06-20', '2023-06-20'),
  ('00000000-0000-4000-a000-000000000005', 'morgan-member', 'Morgan', 'Member', 'she/her', 'Owner',
   'member@example.com', '(423) 555-0105', 'Signal Mountain', 'Chattanooga area',
   'active', 'member', 'stacked', '2024-02-06', '2024-02-06'),
  ('00000000-0000-4000-a000-000000000006', 'jordan-lee', 'Jordan', 'Lee', 'he/him', 'Personal Trainer',
   'jordan.lee@example.com', '(423) 555-0106', 'Chattanooga', 'Downtown Chattanooga',
   'active', 'member', 'tabs', '2024-08-13', '2024-08-13'),
  ('00000000-0000-4000-a000-000000000007', 'riley-park', 'Riley', 'Park', null, 'Web Developer',
   'riley.park@example.com', '(423) 555-0107', 'Cleveland', 'Remote',
   'active', 'member', 'tabs', '2025-01-21', '2025-01-21'),
  ('00000000-0000-4000-a000-000000000008', 'sam-pending', 'Sam', 'Pending', null, 'Caterer',
   'pending@example.com', '(423) 555-0108', 'Chattanooga', 'Chattanooga',
   'pending', 'member', 'tabs', '2026-12-18', null),
  ('00000000-0000-4000-a000-000000000009', 'taylor-paused', 'Taylor', 'Paused', null, 'Plumber',
   'paused@example.com', '(423) 555-0109', 'Hixson', 'North Chattanooga',
   'paused', 'member', 'tabs', '2023-09-05', '2023-09-05'),
  ('00000000-0000-4000-a000-00000000000a', 'quinn-draft', 'Quinn', 'Draft', null, null,
   'draft@example.com', null, null, null,
   'draft', 'member', 'tabs', '2026-12-20', null);

update public.members set submitted_at = '2026-12-18 14:00-05' where slug = 'sam-pending';

insert into public.businesses
  (member_id, position, slug, name, website, industry_id, services, about, ideal_referral, brand_color, socials)
select m.id, b.position, b.slug, b.name, b.website,
       (select id from public.industries where name = b.industry), b.services, b.about, b.ideal_referral,
       b.brand_color, b.socials::jsonb
from (values
  ('drew-sample', 1, 'mosai-group', 'MOSAI Group', 'https://example.com', 'Marketing & Design',
   array['Branding', 'Web design'], 'A small studio that builds websites and brands for local businesses.',
   'Owners who are unhappy with their website.', '#2D4B78', '{"linkedin": "https://linkedin.com"}'),
  ('drew-sample', 2, 'onepagerr', 'OnePagerr', 'https://example.com', 'Technology',
   array['Digital business cards'], 'An all-in-one digital card and link hub.',
   'Anyone who networks every week.', '#506ED0', '{}'),
  ('avery-admin', 1, 'avery-insurance', 'Avery Insurance', 'https://example.com', 'Finance & Insurance',
   array['Home', 'Auto', 'Life'], 'Independent agency serving families across Hamilton County.',
   'New homeowners and growing families.', null, '{}'),
  ('blake-admin', 1, 'blake-realty', 'Blake Realty', 'https://example.com', 'Real Estate',
   array['Buying', 'Selling'], 'Helping people buy and sell homes in Southeast Tennessee.',
   'People relocating to Chattanooga.', null, '{}'),
  ('casey-admin', 1, 'casey-law', 'Casey Law', 'https://example.com', 'Legal',
   array['Estate planning', 'Business formation'], 'Plain-English legal help for families and small businesses.',
   'Business owners starting or selling a company.', null, '{}'),
  ('morgan-member', 1, 'morgan-bakes', 'Morgan Bakes', 'https://example.com', 'Food & Hospitality',
   array['Wedding cakes', 'Office catering'], 'Small-batch baking for events and offices.',
   'Event planners and office managers.', '#B45309', '{"instagram": "https://instagram.com"}'),
  ('morgan-member', 2, 'morgan-events', 'Morgan Events', 'https://example.com', 'Food & Hospitality',
   array['Event planning'], 'Planning for weddings and corporate events.',
   'Couples newly engaged.', null, '{}'),
  ('jordan-lee', 1, 'lee-fitness', 'Lee Fitness', 'https://example.com', 'Health & Wellness',
   array['Personal training', 'Small groups'], 'One-on-one and small group training downtown.',
   'Busy professionals who want to get stronger.', null, '{}'),
  ('riley-park', 1, 'park-web', 'Park Web Studio', 'https://example.com', 'Technology',
   array['Websites', 'Hosting'], 'Fast, simple websites for service businesses.',
   'Trades businesses with no website.', null, '{}'),
  ('sam-pending', 1, 'sams-catering', 'Sam''s Catering', 'https://example.com', 'Food & Hospitality',
   array['Catering'], 'The BEST CATERING IN town!! Guaranteed.', 'Anyone hosting a party.', null, '{}'),
  ('taylor-paused', 1, 'taylor-plumbing', 'Taylor Plumbing', 'https://example.com', 'Home Services',
   array['Repairs', 'Water heaters'], 'Residential plumbing repairs.', 'Homeowners and property managers.', null, '{}')
) as b(member_slug, position, slug, name, website, industry, services, about, ideal_referral, brand_color, socials)
join public.members m on m.slug = b.member_slug;

update public.members
   set wording_flags = private.listing_wording_flags(id)
 where slug = 'sam-pending';

insert into public.referrals
  (from_member_id, to_member_id, to_business_id, contact_name, contact_company, contact_email,
   need, warm_intro, status, amount_cents, created_at)
select f.id, t.id, (select id from public.businesses where member_id = t.id order by position limit 1),
       r.contact_name, r.contact_company, r.contact_email, r.need, r.warm_intro,
       r.status::public.referral_status, r.amount_cents, r.created_at::timestamptz
from (values
  ('avery-admin', 'casey-admin', 'Pat Rivera', 'Rivera Co.', 'pat@example.com',
   'Needs a will before a big trip.', true, 'won', 250000, '2026-02-10'),
  ('morgan-member', 'blake-admin', 'Lee Chen', null, 'lee@example.com',
   'Relocating from Atlanta in the spring.', true, 'meeting', null, '2026-06-03'),
  ('jordan-lee', 'riley-park', 'Dana Fox', 'Fox HVAC', 'dana@example.com',
   'No website at all.', false, 'won', 480000, '2026-09-15'),
  ('riley-park', 'avery-admin', 'Chris Hall', null, 'chris@example.com',
   'Shopping for home insurance.', false, 'new', null, '2026-12-01'),
  ('drew-sample', 'morgan-member', 'Event Co.', 'Event Co.', 'events@example.com',
   'Office holiday party for 80 people.', true, 'won', 2500000, '2026-11-20')
) as r(from_slug, to_slug, contact_name, contact_company, contact_email, need, warm_intro,
       status, amount_cents, created_at)
join public.members f on f.slug = r.from_slug
join public.members t on t.slug = r.to_slug;

insert into public.guidelines (section, title, body, position) values
  ('1', 'Who we are', 'Placeholder text. The real Member Guidelines are added in Phase 2.', 1),
  ('2', 'Showing up', 'Placeholder text.', 2),
  ('3', 'Referrals', 'Placeholder text.', 3),
  ('4', 'Your listing', 'Keep it factual: no ALL CAPS, no "!!", no "#1", "best in" or "guaranteed".', 4);
