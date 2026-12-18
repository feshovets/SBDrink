-- The dashboard is for signed-in Telegram users only. The app now reads it through /api/board (service role,
-- after verifying Telegram), so the public (anon) key must no longer read drinks or players.
-- The admin page signs in with Supabase auth (role "authenticated") and keeps its own policies.

drop policy if exists "read drinks" on drinks;

-- players_public was the anon-readable view of players; nothing reads it any more.
drop view if exists players_public;

-- drink_kinds ("read kinds") stays public: it is only the drinks menu (names, icons, serving sizes).
