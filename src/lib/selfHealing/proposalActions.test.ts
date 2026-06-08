import { beforeEach, describe, expect, it, vi } from "vitest";
import { APPLIED_KEY } from "./autoRecover";

const mockSingle = vi.fn();
const mockSelect = vi.fn(() => ({ eq: vi.fn(() => ({ single: mockSingle })) }));
const mockUpdate = vi.fn(() => ({ eq: vi.fn(async () => ({ error: null })) }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: mockSelect,
      update: mockUpdate,
    })),
  },
}));

describe("approveAndApplyProposal", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("applies runtime_recover immediately after approve", async () => {
    mockSingle.mockResolvedValue({
      data: {
        id: "prop-1",
        patch_strategy: "runtime_recover",
        status: "pending",
        runtime_handler: { action: "retry", pattern: "edge 502" },
      },
      error: null,
    });

    const { approveAndApplyProposal } = await import("./proposalActions");
    const result = await approveAndApplyProposal("prop-1");

    expect(result.ok).toBe(true);
    const applied = JSON.parse(localStorage.getItem(APPLIED_KEY) ?? "{}");
    expect(applied["prop-1"]?.action).toBe("retry");
  });
});
