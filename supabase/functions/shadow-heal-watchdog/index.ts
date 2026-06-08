import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

const COOLDOWN_MS = 15 * 60 * 1000;
const MAX_ANALYZE = 5;

function env(name: string): string {
  return Deno.env.get(name) ?? "";
}

async function isAuthorized(req: Request): Promise<boolean> {
  const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");
  const cronSecret = env("CRON_SECRET");
  const auth = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const headerSecret = req.headers.get("x-cron-secret") ?? "";

  if (serviceRole && auth === serviceRole) return true;
  if (cronSecret && headerSecret === cronSecret) return true;

  const supabaseUrl = env("SUPABASE_URL");
  const anonKey = env("SUPABASE_ANON_KEY");
  if (!auth || !supabaseUrl || !anonKey) return false;

  const anon = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${auth}` } },
  });
  const { data: claimsData } = await anon.auth.getClaims(auth);
  const uid = claimsData?.claims?.sub;
  if (!uid) return false;

  const { data: roleRow } = await anon
    .from("user_roles")
    .select("role")
    .eq("user_id", uid)
    .eq("role", "admin")
    .maybeSingle();
  return Boolean(roleRow);
}

async function invokeSelfHeal(
  supabaseUrl: string,
  serviceRole: string,
  error: Record<string, unknown>,
): Promise<boolean> {
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/self-heal`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceRole}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        kind: error.kind,
        message: error.message,
        stack: error.stack,
        source_file: error.source_file,
        line_number: error.line_number,
        column_number: error.column_number,
        url: error.url,
        route: error.route,
        context: error.context ?? {},
        fingerprint: error.fingerprint,
        user_agent: error.user_agent,
      }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok && data?.ok !== false;
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  if (req.method === "GET") {
    return new Response(
      JSON.stringify({ ok: true, service: "shadow-heal-watchdog", version: 2 }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  try {
    const supabaseUrl = env("SUPABASE_URL");
    const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRole) {
      return new Response(JSON.stringify({ ok: false, warning: "storage not configured" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const cronSecret = env("CRON_SECRET");
    const headerSecret = req.headers.get("x-cron-secret") ?? "";
    const auth = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
    const isCronOrService =
      (cronSecret && headerSecret === cronSecret) || (serviceRole && auth === serviceRole);
    const isAdmin = await isAuthorized(req);

    // Client heartbeats (from ShadowHealEngine) — acknowledge without heavy analysis
    if (body.client_id && !isCronOrService && !isAdmin) {
      return new Response(
        JSON.stringify({ ok: true, heartbeat: true, ts: new Date().toISOString() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (!isCronOrService && !isAdmin) {
      return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceRole);
    const now = Date.now();
    const cooldownCutoff = new Date(now - COOLDOWN_MS).toISOString();

    const { data: heartbeats } = await admin
      .from("shadowtalk_heal_heartbeats")
      .select("route, traffic_level")
      .gte("created_at", new Date(now - 5 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(50);

    const hotRoutes = new Set(
      (heartbeats ?? [])
        .filter((h) => h.traffic_level === "critical" || h.traffic_level === "elevated")
        .map((h) => h.route)
        .filter(Boolean),
    );

    const { data: stale } = await admin
      .from("shadowtalk_errors")
      .select(
        "id, fingerprint, message, kind, stack, source_file, line_number, column_number, url, route, context, user_agent, last_seen_at, status",
      )
      .in("status", ["open", "failed", "analyzing"])
      .order("last_seen_at", { ascending: false })
      .limit(30);

    const seen = new Set<string>();
    let requeued = 0;
    let analyzed = 0;
    let skippedCooldown = 0;

    const prioritized = [...(stale ?? [])].sort((a, b) => {
      const aHot = a.route && hotRoutes.has(a.route) ? 1 : 0;
      const bHot = b.route && hotRoutes.has(b.route) ? 1 : 0;
      return bHot - aHot;
    });

    for (const err of prioritized) {
      if (analyzed >= MAX_ANALYZE) break;
      if (seen.has(err.fingerprint)) continue;
      seen.add(err.fingerprint);

      if (err.last_seen_at && err.last_seen_at > cooldownCutoff && err.status !== "failed") {
        skippedCooldown++;
        continue;
      }

      await admin
        .from("shadowtalk_errors")
        .update({ status: "open", updated_at: new Date().toISOString() })
        .eq("id", err.id);
      requeued += 1;

      const ok = await invokeSelfHeal(supabaseUrl, serviceRole, err);
      if (ok) analyzed += 1;
    }

    const prCutoff = new Date(now - 30 * 60 * 1000).toISOString();
    const { data: pendingPatches } = await admin
      .from("shadowtalk_fix_proposals")
      .select("id")
      .eq("patch_strategy", "source_patch")
      .eq("status", "approved")
      .is("github_pr_url", null)
      .lte("created_at", prCutoff)
      .limit(3);

    let queuedForPr = 0;
    for (const p of pendingPatches ?? []) {
      await admin
        .from("shadowtalk_fix_proposals")
        .update({ status: "queued_for_pr", updated_at: new Date().toISOString() })
        .eq("id", p.id);
      queuedForPr += 1;
    }

    return new Response(
      JSON.stringify({
        ok: true,
        received: body,
        requeued_errors: requeued,
        analyzed,
        skipped_cooldown: skippedCooldown,
        queued_for_pr: queuedForPr,
        hot_routes: [...hotRoutes],
        ts: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
