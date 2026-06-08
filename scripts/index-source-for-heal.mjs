#!/usr/bin/env node
/**
 * Walks the repo and POSTs source chunks to the index-source edge function.
 * Used by CI after deploy and for manual re-indexing.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BATCH = 40;

const INCLUDE_DIRS = ["src", "supabase/functions"];
const INCLUDE_ROOT_FILES = ["vite.config.ts", "package.json", "tsconfig.json", "tsconfig.app.json"];
const EXCLUDE = new Set(["node_modules", "dev-dist", "dist", ".git", "coverage"]);

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (EXCLUDE.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walk(full, files);
    } else if (/\.(ts|tsx|js|jsx|mjs|sql|toml|json)$/.test(name) && st.size < 500_000) {
      files.push(full);
    }
  }
  return files;
}

function collectFiles() {
  const paths = [];
  for (const d of INCLUDE_DIRS) {
    try {
      walk(join(ROOT, d), paths);
    } catch {
      /* missing dir */
    }
  }
  for (const f of INCLUDE_ROOT_FILES) {
    try {
      paths.push(join(ROOT, f));
    } catch {
      /* missing */
    }
  }
  return paths.map((p) => ({
    path: relative(ROOT, p).replace(/\\/g, "/"),
    content: readFileSync(p, "utf8"),
  }));
}

async function postBatch(files) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/index-source`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ files, triggered_by: "ci_script" }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `HTTP ${res.status}`);
  }
  return data;
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
    process.exit(1);
  }

  const all = collectFiles();
  console.log(`Indexing ${all.length} files…`);
  let indexed = 0;
  let skipped = 0;

  for (let i = 0; i < all.length; i += BATCH) {
    const batch = all.slice(i, i + BATCH);
    const result = await postBatch(batch);
    indexed += result.indexed ?? 0;
    skipped += result.skipped ?? 0;
    console.log(`  batch ${Math.floor(i / BATCH) + 1}: +${result.indexed ?? 0} indexed`);
  }

  console.log(JSON.stringify({ ok: true, files: all.length, indexed, skipped }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
