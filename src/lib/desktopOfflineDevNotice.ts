/** Shown once per browser for every new visitor (guest or signed-in). */
export const DESKTOP_OFFLINE_DEV_NOTICE_KEY = "shadowtalk-desktop-offline-dev-notice-v1";

export const DESKTOP_OFFLINE_DEV_NOTICE = {
  title: "Desktop app & offline mode",
  message:
    "The desktop app and offline mode are still under development. You can use the full web experience now — we'll notify you when desktop and offline are production-ready.",
} as const;

export function hasSeenDesktopOfflineDevNotice(): boolean {
  try {
    return localStorage.getItem(DESKTOP_OFFLINE_DEV_NOTICE_KEY) === "1";
  } catch {
    return true;
  }
}

export function markDesktopOfflineDevNoticeSeen(): void {
  try {
    localStorage.setItem(DESKTOP_OFFLINE_DEV_NOTICE_KEY, "1");
  } catch {
    /* private mode / blocked storage */
  }
}
