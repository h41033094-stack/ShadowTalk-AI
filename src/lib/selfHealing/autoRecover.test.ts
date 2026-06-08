import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  APPLIED_KEY,
  applyConfigProposal,
  applyRuntimeProposal,
  findHandlerFor,
  revokeRuntimeProposal,
  withSelfHeal,
} from "./autoRecover";

describe("autoRecover / self-heal closure", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("finds pattern-matched retry handlers", () => {
    localStorage.setItem(
      APPLIED_KEY,
      JSON.stringify({
        fix1: { action: "retry", pattern: "chat edge 502" },
      }),
    );
    const handler = findHandlerFor("chat edge 502 on /functions/v1/chat");
    expect(handler?.action).toBe("retry");
  });

  it("matches generic network errors to approved retry handlers", () => {
    localStorage.setItem(
      APPLIED_KEY,
      JSON.stringify({
        fix2: { action: "retry", pattern: "unrelated" },
      }),
    );
    const handler = findHandlerFor("Failed to fetch");
    expect(handler?.action).toBe("retry");
  });

  it("retries failed calls when retry handler is approved", async () => {
    localStorage.setItem(
      APPLIED_KEY,
      JSON.stringify({
        fix3: { action: "retry", pattern: "503" },
      }),
    );

    let attempts = 0;
    const fn = vi.fn(async () => {
      attempts += 1;
      if (attempts < 2) throw new Error("503 service unavailable");
      return "ok";
    });

    const result = await withSelfHeal(fn, { label: "chat" });
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("applyRuntimeProposal writes approved handler to localStorage", () => {
    applyRuntimeProposal({
      id: "rt-1",
      status: "approved",
      patch_strategy: "runtime_recover",
      runtime_handler: { action: "retry", pattern: "chat timeout" },
    });
    const applied = JSON.parse(localStorage.getItem(APPLIED_KEY) ?? "{}");
    expect(applied["rt-1"]?.pattern).toBe("chat timeout");
  });

  it("applyConfigProposal sets localStorage key", () => {
    applyConfigProposal({
      id: "cfg-1",
      status: "approved",
      patch_strategy: "config_change",
      runtime_handler: { action: "set_local_storage", key: "heal_flag", value: "1" },
    });
    expect(localStorage.getItem("heal_flag")).toBe("1");
  });

  it("revokeRuntimeProposal removes handler", () => {
    applyRuntimeProposal({
      id: "rt-2",
      status: "approved",
      patch_strategy: "runtime_recover",
      runtime_handler: { action: "silence", pattern: "noise" },
    });
    revokeRuntimeProposal("rt-2");
    const applied = JSON.parse(localStorage.getItem(APPLIED_KEY) ?? "{}");
    expect(applied["rt-2"]).toBeUndefined();
  });

  it("uses fallback when retry handler fails and fallback provided", async () => {
    localStorage.setItem(
      APPLIED_KEY,
      JSON.stringify({
        fix4: { action: "fallback", pattern: "timeout" },
      }),
    );

    const result = await withSelfHeal(
      async () => {
        throw new Error("request timeout exceeded");
      },
      { fallback: async () => "cached-response" },
    );
    expect(result).toBe("cached-response");
  });
});
