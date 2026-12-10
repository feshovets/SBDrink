create extension if not exists pgcrypto;

create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  avatar_url text,
  token text not null unique default encode(gen_random_bytes(16), 'hex'),
  telegram_id bigint unique,
  username text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table drink_kinds (
  kind text primary key,
  label text not null,
  icon text not null default 'highball',
  color text not null default '#e45a1f',
  volume_ml int not null,
  abv numeric not null,
  is_alcohol boolean not null,
  active boolean not null default true,
  sort int not null default 0
);

-- Defaults; editable later from /admin (retired kinds are kept, active=false).
insert into drink_kinds (kind, label, icon, color, volume_ml, abv, is_alcohol, sort) values
  ('beer',   'Пиво',  'beer', '#e8a21a', 500, 5, true, 0),
  ('whisky', 'Віскі', 'whisky', '#b8641c',  50, 40, true, 1),
  ('jager',  'Єгер',  'jager', '#2f7d4f',  40, 35, true, 2),
  ('wine',   'Вино',  'wine', '#b3264f', 150, 12, true, 3),
  ('gin',       'Джин',       'highball',  '#3fa7a3',  50, 40, true, 4),
  ('champagne', 'Шампанське', 'champagne', '#e7c458', 125, 12, true, 5),
  ('nalyvka',   'Наливка',    'bottle',    '#a8203a',  50, 25, true, 6);

create table drinks (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  kind text not null references drink_kinds(kind),
  voided boolean not null default false,
  created_at timestamptz not null default now()
);
create index drinks_player_idx on drinks(player_id);
create index drinks_created_idx on drinks(created_at desc);

-- Public read; all writes go through server routes (service role) or the admin.
alter table players enable row level security;
alter table drink_kinds enable row level security;
alter table drinks enable row level security;

-- Tokens and telegram_id must never be exposed to anon readers: expose a view without them.
create view players_public as
  select id, name, avatar_url, active, created_at from players;
grant select on players_public to anon, authenticated;

create policy "read kinds" on drink_kinds for select using (true);
create policy "read drinks" on drinks for select using (true);

create policy "admin all players" on players for all to authenticated using (true) with check (true);
create policy "admin all drinks" on drinks for all to authenticated using (true) with check (true);
create policy "admin all kinds" on drink_kinds for all to authenticated using (true) with check (true);

alter publication supabase_realtime add table drinks;
alter publication supabase_realtime add table players;

-- Avatars bucket (public read).
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict do nothing;

-- Admin (authenticated) may upload/replace avatars from the browser.
create policy "admin upload avatars" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars');
create policy "admin update avatars" on storage.objects for update to authenticated
  using (bucket_id = 'avatars');

-- Migration for a database created before Telegram support (run once):
--   alter table players add column if not exists telegram_id bigint unique;
--   alter table players add column if not exists username text;
-- players_public already omits token/telegram_id/username, so it needs no change.

-- Migration for a database created before alcohol-unit scoring (run once):
--   alter table drink_kinds drop column if exists points;
-- The score is computed, in "чарки" (shots): units = volume_ml * abv / 100 / 20 (1 unit = 20 ml pure alcohol = 50 ml of 40%).
