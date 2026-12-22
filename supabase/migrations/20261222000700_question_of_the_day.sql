-- Question of the Day: admins write it during the week, the Monday reminder
-- sends it (and locks it), and it clears once the meeting starts.
-- One row only. "Cleared" is worked out from sent_for and the meeting time
-- (lib/qotd.ts), so nothing has to run at the meeting's start.

create table public.question_of_the_day (
  id boolean primary key default true check (id),
  question text not null default '' check (length(question) <= 500),
  credit_member_id uuid references public.members (id) on delete set null,
  updated_by uuid references public.members (id) on delete set null,
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_for date
);

insert into public.question_of_the_day (id) values (true);

alter table public.question_of_the_day enable row level security;

grant select on public.question_of_the_day to authenticated;
grant update (question, credit_member_id, updated_by, updated_at, sent_at, sent_for)
  on public.question_of_the_day to authenticated;

create policy "Admins read the question of the day" on public.question_of_the_day
  for select to authenticated using ((select private.is_admin()));
create policy "Admins edit the question of the day" on public.question_of_the_day
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
