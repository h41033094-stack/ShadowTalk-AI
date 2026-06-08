/**
 * Auto-recovery primitives applied at runtime based on AI-approved fix proposals.
 * Listens to proposed `runtime_handler` shapes from the self-heal edge function.
 */
import { supabase } from "@/integrations/supabase/client";
import { isSelfHealRemoteEnabled } from "@/lib/selfHealing/selfHealConfig";
import { postShadowHealToServiceWorker } from "@/lib/selfHealing/serviceWorkerHeal";

interface RuntimeHandler {
  action: "retry" | "fallback" | "silence" | "reload";
  details?: string;
  pattern?: string;
}

export interface ConfigHandler {
  action: "set_local_storage" | "clear_cache_key" | "disable_feature_flag" | "bump_sw_version";
  key?: string;
  value?: string;
  flag?: string;
}

export const APPLIED_KEY = "shadowtalk_self_heal_applied";
const CONFIG_KEY = "shadowtalk_self_heal_config";

function loadApplied(): Record<string, RuntimeHandler> {
  try {
    return JSON.parse(localStorage.getItem(APPLIED_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveApplied(map: Record<string, RuntimeHandler>) {
  localStorage.setItem(APPLIED_KEY, JSON.stringify(map));
}

function loadConfig(): Record<string, ConfigHandler> {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveConfig(map: Record<string, ConfigHandler>) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(map));
}

function executeConfigHandler(handler: ConfigHandler): void {
  switch (handler.action) {
    case "set_local_storage":
      if (handler.key) localStorage.setItem(handler.key, handler.value ?? "");
      break;
    case "clear_cache_key":
      if (handler.key) localStorage.removeItem(handler.key);
      break;
    case "disable_feature_flag":
      if (handler.flag) localStorage.setItem(`feature_disabled_${handler.flag}`, "1");
      break;
    case "bump_sw_version":
      postShadowHealToServiceWorker({ action: "skipWaiting" });
      postShadowHealToServiceWorker({ action: "clearRuntimeCache" });
      break;
    default:
      break;
  }
}

export function applyRuntimeProposal(proposal: {
  id?: string;
  runtime_handler?: unknown;
  patch_strategy?: string;
  status?: string;
}) {
  if (!proposal?.runtime_handler) return;
  if (proposal.patch_strategy && proposal.patch_strategy !== "runtime_recover") return;
  if (proposal.status && proposal.status !== "approved") return;

  const map = loadApplied();
  const id = proposal.id ?? `proposal_${Date.now()}`;
  map[id] = proposal.runtime_handler as RuntimeHandler;
  saveApplied(map);
}

export function applyConfigProposal(proposal: {
  id?: string;
  runtime_handler?: unknown;
  patch_strategy?: string;
  status?: string;
}) {
  if (proposal.patch_strategy && proposal.patch_strategy !== "config_change") return;
  if (proposal.status && proposal.status !== "approved") return;

  const handler = proposal.runtime_handler as ConfigHandler | undefined;
  if (!handler?.action) return;

  const map = loadConfig();
  const id = proposal.id ?? `config_${Date.now()}`;
  map[id] = handler;
  saveConfig(map);
  executeConfigHandler(handler);
}

export function revokeRuntimeProposal(id: string): void {
  const map = loadApplied();
  delete map[id];
  saveApplied(map);
}

export function revokeConfigProposal(id: string): void {
  const map = loadConfig();
  const handler = map[id];
  if (handler?.action === "set_local_storage" && handler.key) {
    localStorage.removeItem(handler.key);
  }
  if (handler?.action === "disable_feature_flag" && handler.flag) {
    localStorage.removeItem(`feature_disabled_${handler.flag}`);
  }
  delete map[id];
  saveConfig(map);
}

function applyApprovedProposal(row: {
  id?: string;
  runtime_handler?: unknown;
  patch_strategy?: string;
  status?: string;
}) {
  if (row.status !== "approved") return;
  if (row.patch_strategy === "runtime_recover") {
    applyRuntimeProposal(row);
  } else if (row.patch_strategy === "config_change") {
    applyConfigProposal(row);
  }
}

/** Realtime listener for approved proposals (auto-approve + admin approve) */
export function startRealtimeRecoverySync(): () => void {
  if (typeof window === "undefined" || !isSelfHealRemoteEnabled()) return () => {};

  const channel = supabase
    .channel("self-heal-runtime-apply")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "shadowtalk_fix_proposals" },
      (payload) => {
        applyApprovedProposal(payload.new as Parameters<typeof applyApprovedProposal>[0]);
      },
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "shadowtalk_fix_proposals" },
      (payload) => {
        applyApprovedProposal(payload.new as Parameters<typeof applyApprovedProposal>[0]);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

/** Subscribes to approved runtime fixes and applies them locally */
export function startAutoRecoverySync() {
  if (typeof window === "undefined") return;
  let stopped = false;

  const pull = async () => {
    if (stopped || !isSelfHealRemoteEnabled()) return;
    try {
      const { data, error } = await supabase
        .from("shadowtalk_fix_proposals")
        .select("id, runtime_handler, error_id, status, patch_strategy")
        .eq("status", "approved")
        .in("patch_strategy", ["runtime_recover", "config_change"])
        .limit(50);
      if (error || !data) return;

      const runtimeMap = loadApplied();
      const configMap = loadConfig();
      for (const p of data) {
        if (p.patch_strategy === "runtime_recover" && p.runtime_handler) {
          runtimeMap[p.id] = p.runtime_handler as unknown as RuntimeHandler;
        }
        if (p.patch_strategy === "config_change") {
          const handler = p.runtime_handler as ConfigHandler | undefined;
          if (handler?.action) configMap[p.id] = handler;
        }
      }
      saveApplied(runtimeMap);
      saveConfig(configMap);
    } catch {
      /* offline ok */
    }
  };

  void pull();
  const t = setInterval(pull, 60_000);
  return () => {
    stopped = true;
    clearInterval(t);
  };
}

/** Check whether a given error message matches any applied auto-recovery handler */
export function findHandlerFor(message: string): RuntimeHandler | null {
  const map = loadApplied();
  const lower = message.toLowerCase();
  for (const h of Object.values(map)) {
    if (h.pattern && lower.includes(h.pattern.toLowerCase())) return h;
  }
  // Generic transient network / 5xx recovery when any retry handler was approved
  if (/\b(failed to fetch|network|502|503|504|timeout)\b/i.test(message)) {
    const retry = Object.values(map).find((h) => h.action === "retry");
    if (retry) return retry;
  }
  return null;
}

/** Wraps an async call with auto-retry + fallback if a handler exists */
export async function withSelfHeal<T>(
  fn: () => Promise<T>,
  opts: { fallback?: () => Promise<T>; label?: string } = {},
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const handler = findHandlerFor(msg);
    if (handler?.action === "retry") {
      await new Promise((r) => setTimeout(r, 800));
      try {
        return await fn();
      } catch {
        await new Promise((r) => setTimeout(r, 1600));
        return fn();
      }
    }
    if (handler?.action === "fallback" && opts.fallback) {
      return opts.fallback();
    }
    if (handler?.action === "silence") {
      return undefined as unknown as T;
    }
    if (handler?.action === "reload" && typeof window !== "undefined") {
      window.setTimeout(() => window.location.reload(), 400);
      return undefined as unknown as T;
    }
    throw err;
  }
}
