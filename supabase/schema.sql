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
  -- serving sizes people can pick, e.g. [{"label":"½ чарки","ml":25},{"label":"1 чарка","ml":50}]
  measures jsonb not null,
  abv numeric not null,
  is_alcohol boolean not null,
  active boolean not null default true,
  sort int not null default 0
);

-- Defaults; editable later from /admin (retired kinds are kept, active=false).
-- Canonical unit: 1 чарка = 50 ml of 40% = 20 ml pure alcohol; each serving is rounded to the nearest 1/4.
insert into drink_kinds (kind, label, icon, color, measures, abv, is_alcohol, sort) values
  ('beer',      'Пиво',       'beer',      '#e8a21a', '[{"label":"0.33 л","ml":330},{"label":"0.5 л","ml":500}]', 5,  true, 0),
  ('whisky',    'Віскі',      'whisky',    '#b8641c', '[{"label":"½ чарки","ml":25},{"label":"1 чарка","ml":50}]', 40, true, 1),
  ('tequila',   'Текіла',     'shot',      '#9fb83a', '[{"label":"½ чарки","ml":25},{"label":"1 чарка","ml":50}]', 40, true, 2),
  ('jager',     'Єгер',       'jager',     '#2f7d4f', '[{"label":"½ чарки","ml":25},{"label":"1 чарка","ml":50}]', 35, true, 3),
  ('wine',      'Вино',       'wine',      '#b3264f', '[{"label":"150 мл","ml":150},{"label":"250 мл","ml":250}]', 12, true, 4),
  ('gin',       'Джин',       'highball',  '#3fa7a3', '[{"label":"½ чарки","ml":25},{"label":"1 чарка","ml":50}]', 40, true, 5),
  ('champagne', 'Шампанське', 'champagne', '#e7c458', '[{"label":"150 мл","ml":150},{"label":"250 мл","ml":250}]', 12, true, 6),
  ('nalyvka',   'Наливка',    'bottle',    '#a8203a', '[{"label":"½ чарки","ml":25},{"label":"1 чарка","ml":50}]', 25, true, 7);

create table drinks (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  kind text not null references drink_kinds(kind),
  volume_ml int, -- what was actually poured; null = the drink's largest serving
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

-- Migration for a database created before serving sizes (run once):
--   alter table drink_kinds add column if not exists measures jsonb;
--   update drink_kinds set measures = jsonb_build_array(jsonb_build_object('label', volume_ml || ' мл', 'ml', volume_ml)) where measures is null;
--   alter table drink_kinds alter column measures set not null;
--   alter table drink_kinds drop column if exists volume_ml;
--   alter table drinks add column if not exists volume_ml int;
