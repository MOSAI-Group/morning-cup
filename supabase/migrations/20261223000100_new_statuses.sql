-- An admin can decline a join application, or remove a member (on its own so later migrations
-- can use the new value).
alter type public.member_status add value if not exists 'declined';
alter type public.member_status add value if not exists 'removed';
