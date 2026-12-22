import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@shared/database.types";

/** Supabase client for Client Components ("use client"). */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        // Password reset links belong to the reset page; everything else as usual.
        detectSessionInUrl: (_url, params) =>
          params.type !== "recovery" && Boolean(params.access_token || params.error_description),
      },
    },
  );
}
