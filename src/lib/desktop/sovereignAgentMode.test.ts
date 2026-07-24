import { beforeEach, describe, expect, it, vi } from "vitest";
import { setAnonymousAutonomousEnabled } from "@/lib/anonymousAutonomousMode";
import {
  hasPersistedAuthSession,
  isSovereignAgentsEnabled,
  setSovereignAgentsEnabled,
  shouldUseLocalAgent,
  shouldUseLocalMissionStore,
} from "./sovereignAgentMode";

vi.mock("@/lib/desktopBridge", () => ({
  isShadowTalkDesktop: vi.fn(() => true),
}));

vi.mock("@/lib/desktop/sovereignMode", () => ({
  getSovereignRoutingMode: vi.fn(() => "sovereign"),
  isOllamaInferenceReady: vi.fn(() => true),
  isSovereignModeEnabled: vi.fn(() => true),
}));

vi.mock("@/lib/offline/localChat", () => ({
  isAnyLocalModelReady: vi.fn(() => false),
}));

describe("sovereignAgentMode", () => {
  beforeEach(() => {
    localStorage.clear();
    setAnonymousAutonomousEnabled(false);
    setSovereignAgentsEnabled(true);
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  });

  it("enables local agents on desktop when Ollama is ready", () => {
    expect(isSovereignAgentsEnabled()).toBe(true);
    expect(shouldUseLocalAgent()).toBe(true);
  });

  it("disables local agents when toggled off", () => {
    setSovereignAgentsEnabled(false);
    expect(shouldUseLocalAgent()).toBe(false);
  });

  it("prefers cloud mission store when signed-in and online even if anonymous autonomous is on", () => {
    setAnonymousAutonomousEnabled(true);
    localStorage.setItem(
      "shadowtalk-auth",
      JSON.stringify({
        access_token: "test-jwt",
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: { id: "u1" },
      }),
    );
    expect(hasPersistedAuthSession()).toBe(true);
    expect(shouldUseLocalMissionStore()).toBe(false);
  });

  it("uses local mission store when anonymous autonomous and offline", () => {
    setAnonymousAutonomousEnabled(true);
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    expect(shouldUseLocalMissionStore()).toBe(true);
  });

  it("uses local mission store for guests when anonymous autonomous is on", () => {
    setAnonymousAutonomousEnabled(true);
    expect(hasPersistedAuthSession()).toBe(false);
    expect(shouldUseLocalMissionStore()).toBe(true);
  });
});
