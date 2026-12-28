-- An admin can send a member's listing edit back with a note, so they can
-- fix it and send it again (as well as approve or reject it). Added on its
-- own, because a new enum value can't be used in the migration that adds it.
alter type public.change_status add value if not exists 'sent_back' after 'rejected';
