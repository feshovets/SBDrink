-- Telegram profile photos are fetched through the bot for players without an avatar.
-- avatar_hidden: the player removed their photo on purpose, so it is not fetched again.
-- photo_checked_at: when the last fetch was tried, so players without a photo are not re-checked on every request.
alter table players add column if not exists avatar_hidden boolean not null default false;
alter table players add column if not exists photo_checked_at timestamptz;
