"use client";

import Script from "next/script";
import { hasSupabase } from "@/lib/supabase";

export function TelegramScript() {
  if (!hasSupabase) return null;
  return <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" />;
}
