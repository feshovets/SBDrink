import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Set NEXT_PUBLIC_USE_MOCKS=1 to run on built-in mock data even when Supabase vars are present.
export const useMocks = process.env.NEXT_PUBLIC_USE_MOCKS === "1";
export const hasSupabase = !useMocks && Boolean(SUPABASE_URL && SUPABASE_ANON);

let browser: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_ANON) throw new Error("Supabase env not set");
  browser ??= createClient(SUPABASE_URL, SUPABASE_ANON);
  return browser;
}

export function getServiceClient(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) throw new Error("Supabase service env not set");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
}
