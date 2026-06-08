import { useEffect, useState } from "react";
import Navigation from "@/components/Navigation";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ShieldCheck, AlertTriangle, RefreshCw, CheckCircle2, XCircle, Bot, Database, Activity, Undo2 } from "lucide-react";
import { approveAndApplyProposal, revokeProposal } from "@/lib/selfHealing/proposalActions";
import { healedInvoke } from "@/lib/selfHealing/supabaseInvoke";

interface ErrorRow {
  id: string;
  kind: string;
  message: string;
  occurrences: number;
  status: string;
  last_seen_at: string;
  route: string | null;
  source_file: string | null;
}

interface ProposalRow {
  id: string;
  error_id: string;
  diagnosis: string;
  patch_strategy: string;
  confidence: number;
  status: string;
  target_files: string[];
  patch_diff: string | null;
  runtime_handler: Record<string, unknown> | null;
  github_pr_url: string | null;
  created_at: string;
}

interface IndexMeta {
  last_run_at: string | null;
  file_count: number;
  chunk_count: number;
  triggered_by: string | null;
}

interface HeartbeatSummary {
  active_clients: number;
  errors_last_hour: number;
  critical_routes: string[];
}

const SelfHealingPage = () => {
  const { toast } = useToast();
  const [errors, setErrors] = useState<ErrorRow[]>([]);
  const [proposals, setProposals] = useState<Record<string, ProposalRow[]>>({});
  const [loading, setLoading] = useState(true);
  const [indexMeta, setIndexMeta] = useState<IndexMeta | null>(null);
  const [heartbeat, setHeartbeat] = useState<HeartbeatSummary | null>(null);
  const [indexing, setIndexing] = useState(false);
  const [creatingPr, setCreatingPr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data: errs } = await supabase
      .from("shadowtalk_errors")
      .select("id, kind, message, occurrences, status, last_seen_at, route, source_file")
      .order("last_seen_at", { ascending: false })
      .limit(100);
    setErrors((errs ?? []) as ErrorRow[]);

    const { data: props } = await supabase
      .from("shadowtalk_fix_proposals")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    const map: Record<string, ProposalRow[]> = {};
    for (const p of (props ?? []) as ProposalRow[]) {
      (map[p.error_id] ??= []).push(p);
    }
    setProposals(map);

    const { data: meta } = await supabase
      .from("shadowtalk_heal_index_meta")
      .select("last_run_at, file_count, chunk_count, triggered_by")
      .order("last_run_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setIndexMeta((meta as IndexMeta | null) ?? null);

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const [{ count: errCount }, { data: recentHb }] = await Promise.all([
      supabase
        .from("shadowtalk_errors")
        .select("id", { count: "exact", head: true })
        .gte("last_seen_at", since),
      supabase
        .from("shadowtalk_heal_heartbeats")
        .select("client_id, route, traffic_level")
        .gte("created_at", fiveMinAgo)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    const clients = new Set((recentHb ?? []).map((h) => h.client_id));
    const criticalRoutes = [
      ...new Set(
        (recentHb ?? [])
          .filter((h) => h.traffic_level === "critical" && h.route)
          .map((h) => h.route as string),
      ),
    ];
    setHeartbeat({
      active_clients: clients.size,
      errors_last_hour: errCount ?? 0,
      critical_routes: criticalRoutes,
    });

    setLoading(false);
  };

  useEffect(() => {
    void load();
    const ch = supabase
      .channel("self-heal")
      .on("postgres_changes", { event: "*", schema: "public", table: "shadowtalk_errors" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "shadowtalk_fix_proposals" }, load)
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, []);

  const approve = async (id: string) => {
    const result = await approveAndApplyProposal(id);
    if (!result.ok) {
      toast({ title: "Failed", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Approved", description: "Fix applied immediately on this client." });
    }
    void load();
  };

  const reject = async (id: string) => {
    await supabase.from("shadowtalk_fix_proposals").update({ status: "rejected" }).eq("id", id);
    void load();
  };

  const revoke = async (id: string) => {
    const result = await revokeProposal(id);
    if (!result.ok) {
      toast({ title: "Revoke failed", description: result.error, variant: "destructive" });
    } else {
      toast({ title: "Revoked", description: "Runtime/config handler removed locally." });
    }
    void load();
  };

  const reindexCodebase = async () => {
    setIndexing(true);
    try {
      const { data, error } = await healedInvoke<{ ok?: boolean; indexed?: number; error?: string }>(
        "index-source",
        { body: { github_rescan: true, trigger: "admin_ui" } },
      );
      if (error || data?.ok === false) {
        toast({
          title: "Re-index failed",
          description: error?.message ?? data?.error ?? "Unknown error",
          variant: "destructive",
        });
      } else {
        toast({ title: "Re-index started", description: "Source chunks are being refreshed." });
      }
    } finally {
      setIndexing(false);
      void load();
    }
  };

  const createPr = async (proposalId: string) => {
    setCreatingPr(proposalId);
    try {
      const { data, error } = await healedInvoke<{ ok?: boolean; pr_url?: string; error?: string }>(
        "shadow-heal-pr-bot",
        { body: { proposal_id: proposalId } },
      );
      if (error || data?.ok === false) {
        toast({
          title: "PR creation failed",
          description: error?.message ?? data?.error ?? "Unknown error",
          variant: "destructive",
        });
      } else {
        toast({ title: "Draft PR created", description: data?.pr_url ?? "Check GitHub for the draft PR." });
      }
    } finally {
      setCreatingPr(null);
      void load();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Navigation />
      <div className="container mx-auto px-4 py-8 pt-24 max-w-6xl">
        <div className="flex items-center gap-3 mb-6">
          <ShieldCheck className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Self-Healing Engine</h1>
            <p className="text-sm text-muted-foreground">
              Autonomous error detection, AI diagnosis, and one-click runtime patching
            </p>
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void reindexCodebase()} disabled={indexing}>
              <Database className="h-3 w-3 mr-2" /> {indexing ? "Indexing…" : "Re-index codebase"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-3 w-3 mr-2" /> Refresh
            </Button>
          </div>
        </div>

        {heartbeat && (
          <Card className="mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4" /> Engine health (live)
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Active clients (5m):</span>{" "}
                <span className="font-semibold">{heartbeat.active_clients}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Errors (1h):</span>{" "}
                <span className="font-semibold">{heartbeat.errors_last_hour}</span>
              </div>
              {indexMeta?.last_run_at && (
                <div>
                  <span className="text-muted-foreground">Last index:</span>{" "}
                  {new Date(indexMeta.last_run_at).toLocaleString()} ({indexMeta.chunk_count} chunks)
                </div>
              )}
              {heartbeat.critical_routes.length > 0 && (
                <div className="text-destructive text-xs">
                  Critical traffic: {heartbeat.critical_routes.join(", ")}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && errors.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-emerald-500" />
              No errors captured. ShadowTalk is healthy.
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {errors.map((err) => {
            const proposalList = proposals[err.id] ?? [];
            return (
              <Card key={err.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                        <span className="truncate font-mono text-xs">{err.message}</span>
                      </CardTitle>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs">
                        <Badge variant="outline">{err.kind}</Badge>
                        <Badge variant="secondary">×{err.occurrences}</Badge>
                        {err.route && <Badge variant="outline">{err.route}</Badge>}
                        {err.source_file && (
                          <Badge variant="outline" className="font-mono">
                            {err.source_file.split("/").pop()}
                          </Badge>
                        )}
                        <span className="text-muted-foreground">
                          {new Date(err.last_seen_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <Badge variant={err.status === "proposed" ? "default" : "secondary"}>
                      {err.status}
                    </Badge>
                  </div>
                </CardHeader>
                {proposalList.length > 0 && (
                  <CardContent className="space-y-3 pt-0">
                    {proposalList.map((p) => (
                      <div key={p.id} className="rounded-lg border border-border/60 bg-muted/30 p-3 space-y-2">
                        <div className="flex items-center gap-2 text-xs">
                          <Bot className="h-3 w-3 text-primary" />
                          <span className="font-semibold">{p.patch_strategy}</span>
                          <Badge variant="outline" className="text-[10px]">
                            {Math.round(p.confidence * 100)}% confident
                          </Badge>
                          <Badge variant={p.status === "approved" || p.status === "applied" ? "default" : "secondary"} className="text-[10px]">
                            {p.status}
                          </Badge>
                        </div>
                        <p className="text-sm">{p.diagnosis}</p>
                        {p.target_files?.length > 0 && (
                          <div className="text-xs text-muted-foreground font-mono">
                            {p.target_files.join(", ")}
                          </div>
                        )}
                        {p.patch_diff && (
                          <pre className="text-[10px] bg-background/60 rounded p-2 overflow-x-auto max-h-48">
                            {p.patch_diff}
                          </pre>
                        )}
                        {p.runtime_handler && (
                          <pre className="text-[10px] bg-background/60 rounded p-2 overflow-x-auto">
                            {JSON.stringify(p.runtime_handler, null, 2)}
                          </pre>
                        )}
                        {p.github_pr_url && (
                          <a
                            href={p.github_pr_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary underline"
                          >
                            View draft PR
                          </a>
                        )}
                        {p.status === "pending" && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button size="sm" variant="default" onClick={() => void approve(p.id)}>
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => void reject(p.id)}>
                              <XCircle className="h-3 w-3 mr-1" /> Reject
                            </Button>
                            {p.patch_strategy === "source_patch" && p.patch_diff && (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={creatingPr === p.id}
                                onClick={() => void createPr(p.id)}
                              >
                                Create PR
                              </Button>
                            )}
                          </div>
                        )}
                        {(p.status === "approved" || p.status === "applied") &&
                          (p.patch_strategy === "runtime_recover" || p.patch_strategy === "config_change") && (
                            <Button size="sm" variant="outline" onClick={() => void revoke(p.id)}>
                              <Undo2 className="h-3 w-3 mr-1" /> Revoke
                            </Button>
                          )}
                        {p.status === "approved" && p.patch_strategy === "source_patch" && !p.github_pr_url && p.patch_diff && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={creatingPr === p.id}
                            onClick={() => void createPr(p.id)}
                          >
                            Create draft PR
                          </Button>
                        )}
                      </div>
                    ))}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SelfHealingPage;
