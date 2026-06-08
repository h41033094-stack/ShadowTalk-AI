import { supabase } from "@/integrations/supabase/client";
import { capture } from "@/lib/selfHealing/errorCapture";
import { invokeWithSelfHeal } from "@/lib/selfHealing/selfHealedFetch";

function isRlsError(message: string): boolean {
  return /\b42501\b|row-level security|permission denied/i.test(message);
}

/** supabase.functions.invoke with self-heal retry and error capture */
export async function healedInvoke<T = unknown>(
  name: string,
  options?: Parameters<typeof supabase.functions.invoke>[1],
): Promise<{ data: T; error: Error | null }> {
  const result = await invokeWithSelfHeal(() => supabase.functions.invoke<T>(name, options));

  if (result.error) {
    const msg = result.error.message ?? String(result.error);
    capture({
      kind: isRlsError(msg) ? "rls" : "edge",
      message: `[${name}] ${msg}`,
      context: { function: name },
      fingerprint: `edge_${name}_${msg.slice(0, 40)}`,
    });
  }

  return result;
}
