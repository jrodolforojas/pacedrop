import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export function supabaseAdmin() {
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    secretKey,
    { auth: { persistSession: false } },
  );
}
