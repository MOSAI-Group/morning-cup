-- The inbox shows each member's photo instead of their initials:
-- my_conversations() also returns the other member's headshot path.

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
  cleared_at timestamptz,
  other_photo text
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
         s.deleted_at,
         -- Their headshot, while they have a listing (not after deleting it).
         case when o.deleted_at is null then o.headshot_path end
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
