-- A debate is a session of several experts: its persona_id is "debate:<ids>", so it cannot point at one persona row.
-- Removal is soft in this app, so the cascade of this key was never used.
alter table public.momchim_chat_sessions drop constraint if exists momchim_chat_sessions_persona_id_fkey;
