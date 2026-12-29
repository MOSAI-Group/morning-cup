-- Problems log: errors members or visitors ran into (a save that failed, a
-- page that wouldn't show), so the super admin hears about them and can see
-- what went wrong. Written only by server code with the secret key; read
-- only by the super admin. Kept 90 days (run_retention).

create table public.error_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  -- 'server': caught on the site's server. 'browser': the person's browser
  -- showed the error screen (e.g. a save refused before it reached us).
  source text not null check (source in ('server', 'browser')),
  what text not null check (length(what) <= 200),
  message text not null check (length(message) <= 2000),
  page text check (length(page) <= 500),
  member_id uuid references public.members (id) on delete set null,
  detail jsonb not null default '{}'::jsonb,
  digest text check (length(digest) <= 100),
  emailed boolean not null default false,
  looked_at timestamptz
);

create index error_log_created_at on public.error_log (created_at desc);
create index error_log_digest on public.error_log (digest) where digest is not null;

alter table public.error_log enable row level security;

create policy "Super admin reads the problems log" on public.error_log
  for select to authenticated using ((select private.is_super_admin()));
create policy "Super admin marks problems as looked at" on public.error_log
  for update to authenticated
  using ((select private.is_super_admin()))
  with check ((select private.is_super_admin()));

revoke all on public.error_log from anon, authenticated;
grant select on public.error_log to authenticated;
grant update (looked_at) on public.error_log to authenticated;

-- Retention: as before, plus problems older than 90 days.
create or replace function public.run_retention()
returns table (what text, removed bigint)
language plpgsql security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  delete from public.inquiries where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'profile contact messages'; removed := n; return next;

  delete from public.contact_messages where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'contact page messages'; removed := n; return next;

  delete from public.messages where created_at < now() - interval '24 months';
  get diagnostics n = row_count; what := 'member messages'; removed := n; return next;
  delete from public.conversations c
   where not exists (select 1 from public.messages m where m.conversation_id = c.id)
     and c.created_at < now() - interval '1 day';

  delete from public.email_log where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'email delivery records'; removed := n; return next;
  delete from public.email_contents c
   where c.created_at < now() - interval '1 day'
     and not exists (select 1 from public.email_log l where l.content_id = c.id);
  get diagnostics n = row_count; what := 'email copies'; removed := n; return next;

  delete from public.access_sessions where last_seen_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'sign-in records'; removed := n; return next;

  delete from public.error_log where created_at < now() - interval '90 days';
  get diagnostics n = row_count; what := 'problem reports'; removed := n; return next;

  update public.referrals r
     set contact_name = 'Removed',
         contact_company = null,
         contact_email = null,
         contact_phone = null,
         need = 'Removed'
   where r.contact_name <> 'Removed'
     and exists (
       select 1 from public.members m
        where m.id in (r.from_member_id, r.to_member_id)
          and m.deleted_at is not null
          and m.deleted_at < now() - interval '90 days'
     );
  get diagnostics n = row_count; what := 'referral contact details'; removed := n; return next;
end;
$$;

revoke execute on function public.run_retention() from public, anon, authenticated;
grant execute on function public.run_retention() to service_role;
