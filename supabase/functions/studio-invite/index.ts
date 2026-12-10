import { createClient } from "npm:@supabase/supabase-js@2.110.0";
import { issueInvite } from "./handler.ts";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);
Deno.serve((request) => issueInvite(request, db));
