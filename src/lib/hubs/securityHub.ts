export type SecurityHubMode = "vault" | "score" | "audit" | "hsca" | "trust" | "cyber";

export const SECURITY_HUB_MODES: { id: SecurityHubMode; label: string; description: string }[] = [
  { id: "vault", label: "Vault", description: "Encrypted secrets" },
  { id: "score", label: "Privacy Score", description: "Live privacy rating" },
  { id: "audit", label: "Audit Board", description: "Transparency audit board" },
  { id: "hsca", label: "HSCA Auditor", description: "Code & project security scan" },
  { id: "trust", label: "Trust", description: "Cryptographic proofs" },
  { id: "cyber", label: "Cyber", description: "Threat intel & SOC" },
];

export function parseSecurityHubMode(value: string | null): SecurityHubMode {
  if (
    value === "score" ||
    value === "audit" ||
    value === "hsca" ||
    value === "trust" ||
    value === "cyber"
  ) {
    return value;
  }
  return "vault";
}
