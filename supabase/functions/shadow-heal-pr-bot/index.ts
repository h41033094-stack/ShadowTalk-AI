import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BLOCKED_PREFIXES = [
  ".github/",
  "supabase/migrations/",
  ".env",
  "package-lock.json",
  "bun.lock",
];

function env(name: string): string {
  return Deno.env.get(name) ?? "";
}

function isSafePath(path: string): boolean {
  return !BLOCKED_PREFIXES.some((p) => path.startsWith(p) || path === p.replace(/\/$/, ""));
}

function parseDiffFiles(diff: string): string[] {
  const files: string[] = [];
  for (const line of diff.split("\n")) {
    const m = line.match(/^\+\+\+ b\/(.+)$/);
    if (m) files.push(m[1]);
  }
  return files;
}

async function isAdmin(req: Request): Promise<boolean> {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace("Bearer ", "");
  const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceRole && token === serviceRole) return true;

  const supabaseUrl = env("SUPABASE_URL");
  const anonKey = env("SUPABASE_ANON_KEY");
  if (!token || !supabaseUrl || !anonKey) return false;

  const anon = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: auth } },
  });
  const { data: claimsData } = await anon.auth.getClaims(token);
  const uid = claimsData?.claims?.sub;
  if (!uid) return false;

  const { data: roleRow } = await anon
    .from("user_roles")
    .select("role")
    .eq("user_id", uid)
    .eq("role", "admin")
    .maybeSingle();
  return Boolean(roleRow);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  if (!(await isAdmin(req))) {
    return new Response(JSON.stringify({ ok: false, error: "admin only" }), {
      status: 403,
      headers: corsHeaders,
    });
  }

  try {
    const { proposal_id } = await req.json();
    if (!proposal_id) {
      return new Response(JSON.stringify({ ok: false, error: "proposal_id required" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const githubToken = env("GITHUB_TOKEN");
    const githubRepo = env("GITHUB_REPO");
    const supabaseUrl = env("SUPABASE_URL");
    const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");

    if (!githubToken || !githubRepo) {
      return new Response(JSON.stringify({ ok: false, error: "GitHub not configured" }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    const admin = createClient(supabaseUrl, serviceRole);
    const { data: proposal, error } = await admin
      .from("shadowtalk_fix_proposals")
      .select("id, patch_strategy, patch_diff, target_files, status, github_pr_url, error_id")
      .eq("id", proposal_id)
      .single();

    if (error || !proposal) {
      return new Response(JSON.stringify({ ok: false, error: "proposal not found" }), {
        status: 404,
        headers: corsHeaders,
      });
    }

    if (proposal.github_pr_url) {
      return new Response(
        JSON.stringify({ ok: true, pr_url: proposal.github_pr_url, existing: true }),
        { headers: corsHeaders },
      );
    }

    if (proposal.patch_strategy !== "source_patch") {
      return new Response(JSON.stringify({ ok: false, error: "not a source_patch proposal" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (!["approved", "queued_for_pr", "pending"].includes(proposal.status)) {
      return new Response(JSON.stringify({ ok: false, error: "invalid proposal status" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (!proposal.patch_diff?.includes("+++")) {
      return new Response(JSON.stringify({ ok: false, error: "invalid or empty patch_diff" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const diffFiles = parseDiffFiles(proposal.patch_diff);
    const targetFiles = (proposal.target_files as string[] | null) ?? diffFiles;
    for (const f of targetFiles) {
      if (!isSafePath(f)) {
        return new Response(JSON.stringify({ ok: false, error: `blocked path: ${f}` }), {
          status: 400,
          headers: corsHeaders,
        });
      }
    }

    const { data: errRow } = await admin
      .from("shadowtalk_errors")
      .select("fingerprint")
      .eq("id", proposal.error_id)
      .maybeSingle();
    const fp = (errRow?.fingerprint ?? proposal_id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);
    const branch = `cursor/self-heal-${fp}-7adb`;
    const [owner, repo] = githubRepo.split("/");

    const baseRefRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/ref/heads/main`, {
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
      },
    });
    if (!baseRefRes.ok) {
      return new Response(JSON.stringify({ ok: false, error: "could not read main branch" }), {
        status: 200,
        headers: corsHeaders,
      });
    }
    const baseRef = await baseRefRes.json();
    const baseSha = baseRef.object?.sha;

    await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
    }).catch(() => null);

    const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: `[Self-Heal] Fix for ${fp}`,
        head: branch,
        base: "main",
        body: `Autonomous self-heal draft PR.\n\nProposal: ${proposal_id}\n\n\`\`\`diff\n${proposal.patch_diff.slice(0, 6000)}\n\`\`\`\n\n> Apply the patch manually or via CI — this bot opens a draft for review only.`,
        draft: true,
      }),
    });

    const prData = await prRes.json();
    if (!prRes.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: prData.message ?? "PR creation failed" }),
        { status: 200, headers: corsHeaders },
      );
    }

    const prUrl = prData.html_url as string;
    await admin
      .from("shadowtalk_fix_proposals")
      .update({
        status: "applied",
        github_pr_url: prUrl,
        applied_at: new Date().toISOString(),
      })
      .eq("id", proposal_id);

    return new Response(JSON.stringify({ ok: true, pr_url: prUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
