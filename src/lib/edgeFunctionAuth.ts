import { supabase } from "@/integrations/supabase/client";
import { getSupabaseAnonKey } from "@/lib/supabaseEnv";

/** Session JWT preferred; anon key only as last-resort fallback for public edges. */
export async function getEdgeFunctionAuthHeaders(
  extra: Record<string, string> = {},
): Promise<Record<string, string>> {
  const anon = getSupabaseAnonKey();
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || anon;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extra,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (anon) {
    headers.apikey = anon;
  }
  return headers;
}
