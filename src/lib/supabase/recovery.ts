import { createClient } from "@supabase/supabase-js";
import type { Database } from "@shared/database.types";

/** A throwaway client for password resets, apart from the signed-in one. See shared/passwordReset.ts. */
export const createRecoveryClient = () =>
  createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        flowType: "implicit",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "gym-tracker-recovery",
      },
    },
  );
