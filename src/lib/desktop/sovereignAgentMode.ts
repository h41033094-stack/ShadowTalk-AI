/**
 * Sovereign agent mode — route missions, tools, and forge pipelines on-device.
 */

import { isAnonymousAutonomousEnabled } from "@/lib/anonymousAutonomousMode";
import { isShadowTalkDesktop } from "@/lib/desktopBridge";
import {
  getSovereignRoutingMode,
  isOllamaInferenceReady,
  isSovereignModeEnabled,
} from "@/lib/desktop/sovereignMode";
import { isAnyLocalModelReady } from "@/lib/offline/localChat";

const AGENT_KEY = "shadowtalk_sovereign_agents";
/** Must match `storageKey` in integrations/supabase/client.ts */
const AUTH_STORAGE_KEY = "shadowtalk-auth";

function isBrowserOnline(): boolean {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

/** Sync check for a persisted signed-in session (no async getSession). */
export function hasPersistedAuthSession(): boolean {
  if (typeof localStorage === "undefined") return false;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const session =
      (parsed.currentSession as Record<string, unknown> | undefined) ??
      (parsed.session as Record<string, unknown> | undefined) ??
      parsed;
    const token = session?.access_token;
    if (typeof token !== "string" || !token) return false;
    const expiresAt = session?.expires_at;
    if (typeof expiresAt === "number" && expiresAt * 1000 < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export function isSovereignAgentsEnabled(): boolean {
  if (localStorage.getItem(AGENT_KEY) === "0") return false;
  if (isAnonymousAutonomousEnabled()) return true;
  if (!isShadowTalkDesktop()) return false;
  return true;
}

export function setSovereignAgentsEnabled(enabled: boolean): void {
  localStorage.setItem(AGENT_KEY, enabled ? "1" : "0");
}

export function shouldUseLocalAgent(): boolean {
  if (!isSovereignAgentsEnabled()) return false;
  const mode = getSovereignRoutingMode();
  if (mode === "cloud-only") return false;
  const localReady = isOllamaInferenceReady() || isAnyLocalModelReady();
  if (isAnonymousAutonomousEnabled() && localReady) return true;
  if (!isShadowTalkDesktop()) return localReady;
  if (mode === "sovereign") return localReady;
  return isOllamaInferenceReady();
}

/**
 * Prefer cloud mission store when signed-in AND online.
 * Anonymous autonomous still uses local store for guests / offline.
 */
export function shouldUseLocalMissionStore(): boolean {
  if (isAnonymousAutonomousEnabled()) {
    if (isBrowserOnline() && hasPersistedAuthSession()) return false;
    return true;
  }
  return shouldUseLocalAgent() && (isSovereignModeEnabled() || !isBrowserOnline());
}
