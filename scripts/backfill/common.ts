import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { httpGet, type HttpOptions } from "../ingest/http.ts";
import { ensureDir } from "../ingest/io.ts";

/**
 * Shared helpers for the one-off backfill scripts under scripts/backfill/.
 *
 * Downloads are cached outside the repository (BACKFILL_CACHE_DIR, default
 * <os tmp>/ai-terminal-backfill) so a re-run after a crash or a tweak to the
 * output format costs the upstream nothing.
 */

export function cacheDir(...parts: string[]): string {
  const base = process.env.BACKFILL_CACHE_DIR?.trim() || path.join(os.tmpdir(), "ai-terminal-backfill");
  const dir = path.join(base, ...parts);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** GET `url` through the polite ingest client unless `file` already exists. Returns the cached path. */
export async function cachedDownload(url: string, file: string, opts: HttpOptions = {}): Promise<{ file: string; cached: boolean; bytes: number }> {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) {
    return { file, cached: true, bytes: fs.statSync(file).size };
  }
  const res = await httpGet(url, { accept: "*/*", timeoutMs: 10 * 60_000, maxBytes: 256 * 1024 * 1024, ...opts });
  ensureDir(file);
  const tmp = `${file}.part`;
  fs.writeFileSync(tmp, res.body);
  fs.renameSync(tmp, file);
  return { file, cached: false, bytes: res.bytes };
}

export function parseFlags(argv: string[]): Map<string, string | true> {
  const out = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (!v.startsWith("--")) continue;
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      out.set(v.slice(2), next);
      i++;
    } else {
      out.set(v.slice(2), true);
    }
  }
  return out;
}

export function flagString(flags: Map<string, string | true>, name: string, fallback: string): string {
  const v = flags.get(name);
  return typeof v === "string" ? v : fallback;
}

export function flagNumber(flags: Map<string, string | true>, name: string, fallback: number): number {
  const v = flags.get(name);
  const n = typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

export function fmtBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${n} B`;
}
