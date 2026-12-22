-- Messages work like an email inbox: each member can archive, delete and
-- mark unread on their own side of a conversation, and archive or delete
-- what visitors sent from their profile.

create table public.conversation_states (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  -- Archived: out of the inbox until a newer message arrives.
  archived_at timestamptz,
  -- Deleted: gone from both boxes; a newer message brings the conversation
  -- back, showing only what came after.
  deleted_at timestamptz,
  marked_unread boolean not null default false,
  primary key (conversation_id, member_id)
);

alter table public.conversation_states enable row level security;
create policy "Members see their own mailbox state" on public.conversation_states
  for select to authenticated using (member_id = (select private.current_member_id()));
grant select on public.conversation_states to authenticated;

alter table public.inquiries add column archived_at timestamptz;

-- Which box a conversation is in for the signed-in member, or null if hidden.
create function private.conversation_box(p_last timestamptz, p_archived timestamptz, p_deleted timestamptz)
returns text
language sql immutable
set search_path = ''
as $$
  select case
    when p_deleted is not null and p_last <= p_deleted then null
    when p_archived is not null and p_last <= p_archived then 'archived'
    else 'inbox'
  end
$$;

drop function public.my_conversations();
create function public.my_conversations()
returns table (
  id uuid,
  other_id uuid,
  other_name text,
  other_slug text,
  other_active boolean,
  last_message_at timestamptz,
  last_body text,
  last_from_me boolean,
  unread bigint,
  marked_unread boolean,
  box text,
  cleared_at timestamptz
)
language sql stable security definer
set search_path = ''
as $$
  with me as (select private.current_member_id() as id)
  select c.id,
         o.id,
         trim(o.first_name || ' ' || o.last_name),
         o.slug,
         o.status = 'active',
         c.last_message_at,
         l.body,
         l.sender_id = me.id,
         (select count(*) from public.messages u
           where u.conversation_id = c.id and u.sender_id <> me.id and u.read_at is null
             and u.created_at > coalesce(s.deleted_at, '-infinity')),
         coalesce(s.marked_unread, false),
         private.conversation_box(c.last_message_at, s.archived_at, s.deleted_at),
         s.deleted_at
    from public.conversations c
    cross join me
    join public.members o on o.id = case when c.member_a = me.id then c.member_b else c.member_a end
    left join public.conversation_states s on s.conversation_id = c.id and s.member_id = me.id
    left join lateral (select m.body, m.sender_id from public.messages m
                        where m.conversation_id = c.id order by m.created_at desc, m.id desc limit 1) l on true
   where me.id in (c.member_a, c.member_b)
     and private.conversation_box(c.last_message_at, s.archived_at, s.deleted_at) is not null
   order by c.last_message_at desc
$$;

grant execute on function public.my_conversations() to authenticated;

-- Opening a conversation reads it.
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language sql security definer
set search_path = ''
as $$
  update public.messages set read_at = now()
   where conversation_id = p_conversation_id
     and read_at is null
     and sender_id <> private.current_member_id()
     and private.in_conversation(p_conversation_id);
  update public.conversation_states set marked_unread = false
   where conversation_id = p_conversation_id
     and member_id = private.current_member_id();
$$;

-- The bubble counts unread conversations (not lines) plus unread visitor
-- messages still in the inbox.
create or replace function public.unread_counts()
returns table (messages bigint, inquiries bigint)
language sql stable security definer
set search_path = ''
as $$
  select
    (select count(*) from public.my_conversations() c where c.unread > 0 or c.marked_unread),
    (select count(*) from public.inquiries i
      where i.member_id = private.current_member_id() and i.read_at is null and i.archived_at is null)
$$;

-- Bulk actions from the inbox. p_action: archive, unarchive, delete, read, unread.
create function public.update_mailbox(p_conversations uuid[], p_inquiries uuid[], p_action text)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  me uuid := private.current_member_id();
  ids uuid[];
begin
  if me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if p_action not in ('archive', 'unarchive', 'delete', 'read', 'unread') then
    raise exception 'Unknown action %', p_action using errcode = '22023';
  end if;

  select coalesce(array_agg(c.id), '{}') into ids
    from public.conversations c
   where c.id = any (coalesce(p_conversations, '{}')) and me in (c.member_a, c.member_b);

  insert into public.conversation_states (conversation_id, member_id)
  select unnest(ids), me
  on conflict do nothing;

  update public.conversation_states s
     set archived_at = case p_action when 'archive' then now() when 'unarchive' then null when 'delete' then null else s.archived_at end,
         deleted_at = case when p_action = 'delete' then now() else s.deleted_at end,
         marked_unread = case p_action when 'unread' then true when 'read' then false when 'delete' then false else s.marked_unread end
   where s.member_id = me and s.conversation_id = any (ids);

  if p_action = 'read' then
    update public.messages set read_at = now()
     where conversation_id = any (ids) and sender_id <> me and read_at is null;
  end if;

  if p_action = 'delete' then
    delete from public.inquiries where id = any (coalesce(p_inquiries, '{}')) and member_id = me;
  else
    update public.inquiries i
       set archived_at = case p_action when 'archive' then now() when 'unarchive' then null else i.archived_at end,
           read_at = case p_action when 'read' then coalesce(i.read_at, now()) when 'unread' then null else i.read_at end
     where i.id = any (coalesce(p_inquiries, '{}')) and i.member_id = me;
  end if;
end;
$$;

grant execute on function public.update_mailbox(uuid[], uuid[], text) to authenticated;
