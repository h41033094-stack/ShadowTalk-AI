import { useCallback, useState } from "react";
import AdvancedSecurityAuditPanel from "@/components/chat/AdvancedSecurityAuditPanel";
import { getEdgeFunctionAuthHeaders } from "@/lib/edgeFunctionAuth";
import { getSupabaseUrl } from "@/lib/supabaseEnv";
import { stringifyChatBody } from "@/lib/chatRequest";

type AnalyzeResult = {
  vulnerabilities: Array<{
    id: string;
    severity: "critical" | "high" | "medium" | "low" | "info";
    title: string;
    description: string;
    location: string;
    remediation: string;
    category: string;
  }>;
  summary: string;
  riskScore: number;
};

/**
 * HSCA auditor mounted for Security Hub / Cyber Command.
 * Uses local SAST inside the panel + optional AI assist via chat edge.
 */
export function HscaAuditorMount() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const onAnalyze = useCallback(async (code: string): Promise<AnalyzeResult> => {
    setIsAnalyzing(true);
    try {
      const url = getSupabaseUrl();
      if (!url || !code.trim()) {
        return {
          vulnerabilities: [],
          summary: "Local SAST complete. Sign in and paste code for AI-assisted findings.",
          riskScore: 40,
        };
      }

      const headers = await getEdgeFunctionAuthHeaders();
      const resp = await fetch(`${url}/functions/v1/chat`, {
        method: "POST",
        headers,
        body: stringifyChatBody({
          messages: [
            {
              role: "system",
              content:
                'You are HSCA (Hyper-Security Contextual Auditor). Return ONLY JSON: {"vulnerabilities":[{"id":"string","severity":"critical|high|medium|low|info","title":"string","description":"string","location":"string","remediation":"string","category":"string"}],"summary":"string","riskScore":0-100}. Max 12 findings.',
            },
            {
              role: "user",
              content: `Audit this code for security vulnerabilities:\n\n${code.slice(0, 24000)}`,
            },
          ],
          stream: false,
        }),
      });

      if (!resp.ok) {
        return {
          vulnerabilities: [],
          summary: `AI assist unavailable (${resp.status}). Review local SAST findings below.`,
          riskScore: 55,
        };
      }

      const data = await resp.json();
      const text =
        data?.choices?.[0]?.message?.content ||
        data?.message ||
        data?.content ||
        (typeof data === "string" ? data : "");

      const jsonMatch = String(text).match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as AnalyzeResult;
        return {
          vulnerabilities: Array.isArray(parsed.vulnerabilities) ? parsed.vulnerabilities : [],
          summary: parsed.summary || "HSCA AI assist complete.",
          riskScore: typeof parsed.riskScore === "number" ? parsed.riskScore : 50,
        };
      }

      return {
        vulnerabilities: [],
        summary: "AI response could not be parsed. Local SAST findings still apply.",
        riskScore: 50,
      };
    } catch (err) {
      console.error("HSCA analyze failed:", err);
      return {
        vulnerabilities: [],
        summary: "AI assist failed. Local pattern scan results are shown below.",
        riskScore: 50,
      };
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  return (
    <div className="h-full overflow-y-auto p-4 md:p-6">
      <AdvancedSecurityAuditPanel onAnalyze={onAnalyze} isAnalyzing={isAnalyzing} />
    </div>
  );
}

export default HscaAuditorMount;
