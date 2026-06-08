export type ShadowHealSwAction =
  | "skipWaiting"
  | "clearRuntimeCache"
  | "trimPrecache"
  | "bump_sw_version";

export interface ShadowHealSwMessage {
  type: "SHADOW_HEAL_APPLY";
  action: ShadowHealSwAction;
  cacheKey?: string;
}

/** Post heal instructions to the active service worker (no-op if unavailable). */
export function postShadowHealToServiceWorker(msg: Omit<ShadowHealSwMessage, "type">): void {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  const controller = navigator.serviceWorker.controller;
  if (!controller) return;
  controller.postMessage({ type: "SHADOW_HEAL_APPLY", ...msg } satisfies ShadowHealSwMessage);
}
