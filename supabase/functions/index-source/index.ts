import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GITHUB_TOKEN = Deno.env.get("GITHUB_TOKEN") ?? "";
const GITHUB_REPO = Deno.env.get("GITHUB_REPO") ?? "";

async function sha256(text: string): Promise<string> {
  const buf = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function embed(text: string): Promise<number[] | null> {
  if (!LOVABLE_API_KEY) return null;
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/text-embedding-3-small",
        input: text.slice(0, 8000),
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data?.[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

interface SourceFile {
  path: string;
  content: string;
}

async function isAuthorized(req: Request): Promise<{ ok: boolean; triggeredBy: string }> {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace("Bearer ", "");
  if (token && SERVICE_ROLE && token === SERVICE_ROLE) {
    return { ok: true, triggeredBy: "service_role" };
  }
  if (!token) return { ok: false, triggeredBy: "" };

  const anon = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
    global: { headers: { Authorization: auth } },
  });
  const { data: claimsData } = await anon.auth.getClaims(token);
  const uid = claimsData?.claims?.sub;
  if (!uid) return { ok: false, triggeredBy: "" };

  const { data: roleRow } = await anon
    .from("user_roles")
    .select("role")
    .eq("user_id", uid)
    .eq("role", "admin")
    .maybeSingle();
  if (!roleRow) return { ok: false, triggeredBy: "" };
  return { ok: true, triggeredBy: `admin:${uid}` };
}

async function fetchGithubFiles(): Promise<SourceFile[]> {
  if (!GITHUB_TOKEN || !GITHUB_REPO) return [];
  const [owner, repo] = GITHUB_REPO.split("/");
  if (!owner || !repo) return [];

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/main?recursive=1`,
    {
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
      },
    },
  );
  if (!treeRes.ok) return [];
  const tree = await treeRes.json();
  const blobs = (tree.tree ?? []).filter(
    (n: { type: string; path: string; size?: number }) =>
      n.type === "blob" &&
      (n.path.startsWith("src/") || n.path.startsWith("supabase/functions/")) &&
      /\.(ts|tsx|js|jsx|mjs|sql)$/.test(n.path) &&
      (n.size ?? 0) < 500_000,
  ).slice(0, 120);

  const files: SourceFile[] = [];
  for (const node of blobs) {
    const rawRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${node.path}`,
      {
        headers: {
          Authorization: `Bearer ${GITHUB_TOKEN}`,
          Accept: "application/vnd.github.raw",
        },
      },
    );
    if (!rawRes.ok) continue;
    const content = await rawRes.text();
    files.push({ path: node.path, content });
  }
  return files;
}

async function indexFiles(
  admin: ReturnType<typeof createClient>,
  files: SourceFile[],
): Promise<{ indexed: number; skipped: number }> {
  let indexed = 0;
  let skipped = 0;

  for (const file of files.slice(0, 200)) {
    const chunks: string[] = [];
    const CHUNK = 1200;
    for (let i = 0; i < file.content.length; i += CHUNK) {
      chunks.push(file.content.slice(i, i + CHUNK));
    }

    for (let idx = 0; idx < chunks.length; idx++) {
      const content = chunks[idx];
      const hash = await sha256(content);

      const { data: existing } = await admin
        .from("shadowtalk_source_chunks")
        .select("id, content_hash")
        .eq("file_path", file.path)
        .eq("chunk_index", idx)
        .maybeSingle();

      if (existing?.content_hash === hash) {
        skipped++;
        continue;
      }

      const embedding = await embed(content);
      const payload = {
        file_path: file.path,
        chunk_index: idx,
        content,
        content_hash: hash,
        embedding,
        language: file.path.split(".").pop() ?? null,
        indexed_at: new Date().toISOString(),
      };

      if (existing) {
        await admin.from("shadowtalk_source_chunks").update(payload).eq("id", existing.id);
      } else {
        await admin.from("shadowtalk_source_chunks").insert(payload);
      }
      indexed++;
    }
  }

  return { indexed, skipped };
}

async function recordMeta(
  admin: ReturnType<typeof createClient>,
  fileCount: number,
  chunkCount: number,
  triggeredBy: string,
) {
  try {
    await admin.from("shadowtalk_heal_index_meta").insert({
      file_count: fileCount,
      chunk_count: chunkCount,
      triggered_by: triggeredBy,
      last_run_at: new Date().toISOString(),
    });
  } catch {
    /* table may not exist yet */
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const authz = await isAuthorized(req);
    if (!authz.ok) {
      return new Response(JSON.stringify({ error: "auth required" }), {
        status: 401,
        headers: corsHeaders,
      });
    }

    const body = await req.json().catch(() => ({}));
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);

    let files: SourceFile[] = Array.isArray(body.files) ? body.files : [];
    const triggeredBy = body.triggered_by ?? body.trigger ?? authz.triggeredBy;

    if (body.github_rescan === true || body.trigger === "admin_ui") {
      const ghFiles = await fetchGithubFiles();
      if (ghFiles.length > 0) files = ghFiles;
    }

    if (files.length === 0) {
      return new Response(JSON.stringify({ error: "files required" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const { indexed, skipped } = await indexFiles(admin, files);
    const { count } = await admin
      .from("shadowtalk_source_chunks")
      .select("id", { count: "exact", head: true });
    await recordMeta(admin, files.length, count ?? indexed, triggeredBy);

    return new Response(JSON.stringify({ ok: true, indexed, skipped, files: files.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
