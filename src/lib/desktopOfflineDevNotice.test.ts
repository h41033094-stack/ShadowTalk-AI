import { beforeEach, describe, expect, it } from "vitest";
import {
  DESKTOP_OFFLINE_DEV_NOTICE,
  DESKTOP_OFFLINE_DEV_NOTICE_KEY,
  hasSeenDesktopOfflineDevNotice,
  markDesktopOfflineDevNoticeSeen,
} from "./desktopOfflineDevNotice";

describe("desktopOfflineDevNotice", () => {
  beforeEach(() => {
    localStorage.removeItem(DESKTOP_OFFLINE_DEV_NOTICE_KEY);
  });

  it("exposes clear under-development copy", () => {
    expect(DESKTOP_OFFLINE_DEV_NOTICE.title.toLowerCase()).toContain("desktop");
    expect(DESKTOP_OFFLINE_DEV_NOTICE.message.toLowerCase()).toContain("under development");
    expect(DESKTOP_OFFLINE_DEV_NOTICE.message.toLowerCase()).toContain("offline");
  });

  it("is unseen by default then marked seen once", () => {
    expect(hasSeenDesktopOfflineDevNotice()).toBe(false);
    markDesktopOfflineDevNoticeSeen();
    expect(hasSeenDesktopOfflineDevNotice()).toBe(true);
    expect(localStorage.getItem(DESKTOP_OFFLINE_DEV_NOTICE_KEY)).toBe("1");
  });
});
