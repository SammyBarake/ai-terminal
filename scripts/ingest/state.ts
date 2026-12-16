import { dataPath, readJson, writeJson } from "./io.ts";

/**
 * Per-source fetch state, persisted under data/snapshots/<id>.json.
 * Drives conditional GETs and the "stale since" indicator in the UI.
 */
export interface SourceState {
  etag?: string;
  lastModified?: string;
  hash?: string;
  bytes?: number;
  fetchedAt?: string;
  lastChangedAt?: string;
  lastStatus?: number;
  finalUrl?: string;
  consecutiveFailures: number;
  staleSince?: string | null;
  lastError?: string | null;
  lastSummary?: string | null;
}

const EMPTY: SourceState = { consecutiveFailures: 0 };

export function loadState(id: string): SourceState {
  return { ...EMPTY, ...readJson<Partial<SourceState>>(dataPath("snapshots", `${id}.json`), {}) };
}

export function saveState(id: string, state: SourceState): void {
  writeJson(dataPath("snapshots", `${id}.json`), state);
}
