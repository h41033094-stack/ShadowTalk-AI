import { supabase } from "@/integrations/supabase/client";
import { applyConfigProposal, applyRuntimeProposal } from "@/lib/selfHealing/autoRecover";

export type FixProposalRow = {
  id: string;
  runtime_handler?: unknown;
  patch_strategy: string;
  status: string;
};

export async function approveAndApplyProposal(
  id: string,
): Promise<{ ok: boolean; error?: string; proposal?: FixProposalRow }> {
  const { data, error } = await supabase
    .from("shadowtalk_fix_proposals")
    .select("id, runtime_handler, patch_strategy, status")
    .eq("id", id)
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Proposal not found" };
  }

  const { error: updateError } = await supabase
    .from("shadowtalk_fix_proposals")
    .update({ status: "approved", applied_at: new Date().toISOString() })
    .eq("id", id);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  const proposal = { ...data, status: "approved" } as FixProposalRow;
  if (proposal.patch_strategy === "runtime_recover") {
    applyRuntimeProposal(proposal);
  } else if (proposal.patch_strategy === "config_change") {
    applyConfigProposal(proposal);
  }

  return { ok: true, proposal };
}

export async function revokeProposal(id: string): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase
    .from("shadowtalk_fix_proposals")
    .select("id, patch_strategy")
    .eq("id", id)
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Proposal not found" };
  }

  const { revokeConfigProposal, revokeRuntimeProposal } = await import(
    "@/lib/selfHealing/autoRecover"
  );
  if (data.patch_strategy === "runtime_recover") {
    revokeRuntimeProposal(id);
  } else if (data.patch_strategy === "config_change") {
    revokeConfigProposal(id);
  }

  const { error: updateError } = await supabase
    .from("shadowtalk_fix_proposals")
    .update({ status: "rolled_back", rolled_back_at: new Date().toISOString() })
    .eq("id", id);

  if (updateError) {
    return { ok: false, error: updateError.message };
  }

  return { ok: true };
}
