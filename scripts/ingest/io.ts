import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

/** Repository root (two levels up from scripts/ingest). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DATA_DIR = path.join(ROOT, "data");
export const PUBLIC_DATA_DIR = path.join(ROOT, "public", "data");

export function dataPath(...parts: string[]): string {
  return path.join(DATA_DIR, ...parts);
}

export function ensureDir(file: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
}

export function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

/**
 * Write JSON with stable 2-space formatting. Returns true when the file
 * content actually changed, so callers can decide whether anything is new.
 */
export function writeJson(file: string, data: unknown): boolean {
  ensureDir(file);
  const next = JSON.stringify(data, null, 2) + "\n";
  let prev: string | null = null;
  try {
    prev = fs.readFileSync(file, "utf8");
  } catch {
    prev = null;
  }
  if (prev === next) return false;
  fs.writeFileSync(file, next, "utf8");
  return true;
}

export function writeText(file: string, text: string): void {
  ensureDir(file);
  fs.writeFileSync(file, text, "utf8");
}

export function sha256(input: string | Buffer | Uint8Array): string {
  return createHash("sha256").update(input).digest("hex");
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Daily normalised snapshot under data/history/<source>/YYYY-MM-DD.json. */
export function writeHistory(source: string, data: unknown, date = todayIso()): boolean {
  return writeJson(dataPath("history", source, `${date}.json`), data);
}

export function unixToIsoDate(seconds: number | null | undefined): string | null {
  if (!seconds || !Number.isFinite(seconds)) return null;
  return new Date(seconds * 1000).toISOString().slice(0, 10);
}

/** 20251217 -> 2025-12-17 */
export function yyyymmddToIso(n: number | string | null | undefined): string | null {
  if (n === null || n === undefined) return null;
  const s = String(n);
  if (!/^\d{8}$/.test(s)) return null;
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

export function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/[$,%\s]/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Per-token USD string/number -> USD per 1M tokens, or null when absent/sentinel. */
export function perTokenToPerMillion(v: unknown): number | null {
  const n = toNumber(v);
  if (n === null || n < 0) return null;
  return Math.round(n * 1_000_000 * 1e6) / 1e6;
}

export function stripHtml(html: string | null | undefined, max = 400): string | null {
  if (!html) return null;
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return null;
  return text.length > max ? text.slice(0, max - 1).trimEnd() + "…" : text;
}
