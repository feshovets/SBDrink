-- Admins are Telegram players flagged here (or listed in TELEGRAM_ADMIN_IDS); /admin no longer uses Supabase Auth.
alter table players add column if not exists is_admin boolean not null default false;
update players set is_admin = true where username = 'feshovets';

-- Menu: gin retired (kept, so old drinks still count), non-alcoholic juice added.
update drink_kinds set active = false where kind = 'gin';
insert into drink_kinds (kind, label, icon, color, measures, abv, is_alcohol, sort) values
  ('juice', 'Сік', 'highball', '#f28b30', '[{"label":"200 мл","ml":200},{"label":"300 мл","ml":300}]', 0, false, 8)
on conflict (kind) do update set active = true;
