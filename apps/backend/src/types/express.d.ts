import type { SupabaseClient, User } from "@supabase/supabase-js";

declare global {
  namespace Express {
    interface Request {
      auth?: { user: User; supabase: SupabaseClient };
    }
  }
}

export {};
