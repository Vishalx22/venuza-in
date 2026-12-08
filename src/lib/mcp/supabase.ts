import { createClient } from "@supabase/supabase-js";
import type { ToolContext } from "@lovable.dev/mcp-js";
import type { Database } from "@/integrations/supabase/types";

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}`);
  return v;
}

export function supabaseForUser(ctx: ToolContext) {
  const token = ctx.getToken();
  if (!token) throw new Error("supabaseForUser requires a verified OAuth token");
  const key = env("SUPABASE_PUBLISHABLE_KEY");
  return createClient<Database>(env("SUPABASE_URL"), key, {
    global: {
      headers: { Authorization: `Bearer ${token}`, apikey: key },
    },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
}
