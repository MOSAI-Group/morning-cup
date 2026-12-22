-- Keeps the Privacy Policy's "How long we keep information" true. Run by the
-- Worker's daily schedule with the secret key; nobody else can call it.

create function public.run_retention()
returns table (what text, removed bigint)
language plpgsql security definer
set search_path = ''
as $$
declare
  n bigint;
begin
  -- Messages sent through profile contact forms, including ones a member
  -- deleted from their inbox: 12 months.
  delete from public.inquiries where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'profile contact messages'; removed := n; return next;

  -- Messages sent through the Contact page: 12 months.
  delete from public.contact_messages where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'contact page messages'; removed := n; return next;

  -- Member-to-member messages, including ones a member deleted: 24 months.
  -- A conversation with nothing left in it goes too.
  delete from public.messages where created_at < now() - interval '24 months';
  get diagnostics n = row_count; what := 'member messages'; removed := n; return next;
  delete from public.conversations c
   where not exists (select 1 from public.messages m where m.conversation_id = c.id)
     and c.created_at < now() - interval '1 day';

  -- Email delivery records and sign-in records: 12 months.
  delete from public.email_log where created_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'email delivery records'; removed := n; return next;
  delete from public.access_sessions where last_seen_at < now() - interval '12 months';
  get diagnostics n = row_count; what := 'sign-in records'; removed := n; return next;

  -- Referrals: 90 days after either member closed their account, the
  -- referred person's details go. The amount stays for the yearly totals.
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
