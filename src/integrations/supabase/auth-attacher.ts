import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "./client";

// The session token is attached only in the browser; the server middleware
// validates it again before every private data operation.
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return next({ headers: token ? { Authorization: `Bearer ${token}` } : {} });
});
