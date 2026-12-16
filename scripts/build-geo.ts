import path from "node:path";
import { parse as parseCsv } from "csv-parse/sync";
import YAML from "yaml";
import { httpGet } from "./ingest/http.ts";
import { PUBLIC_DATA_DIR, dataPath, nowIso, readJson, toNumber, writeJson } from "./ingest/io.ts";
import { Company, GeoPointProps } from "./ingest/normalize/schemas.ts";

/**
 * Build public/data/points.geojson for the globe.
 *
 *   Wikidata SPARQL (CC0)        -> HQ coordinates for companies in data/companies.json
 *   Epoch AI data_centers.csv    -> AI data centres (CC BY 4.0; addresses only, geocoded once)
 *   huggingface/ai-deadlines     -> academic conference venues (MIT)
 *   data/events.json             -> hand-maintained industry events
 *   data/overrides.json          -> hand-maintained points; win field-by-field by id
 *
 * Geocoding uses the public Nominatim API (<=1 req/s, descriptive UA, results
 * cached forever in data/geocode-cache.json). OSMF's geocoding guideline treats
 * a small private list of geocodes as insubstantial, so storing them is fine;
 * the globe still credits (c) OpenStreetMap contributors.
 *
 *   npm run geo                 # normal weekly run
 *   npm run geo -- --no-geocode # skip Nominatim entirely
 *   npm run geo -- --retry-failed
 */

const args = new Set(process.argv.slice(2));
const GEOCODE = !args.has("--no-geocode");
const RETRY_FAILED = args.has("--retry-failed");
const GEOCODE_MAX = Number(process.env.GEOCODE_MAX_PER_RUN ?? 40);

const CONFERENCES = ["neurips", "icml", "iclr", "cvpr", "acl", "emnlp", "aaai", "colm", "naacl", "iccv", "eccv", "kdd", "interspeech", "aistats"];

type Point = GeoPointProps & { lat: number; lon: number };

interface GeocodeEntry {
  lat: number | null;
  lon: number | null;
  displayName?: string | null;
  source: "nominatim";
  fetchedAt: string;
}

const cacheFile = dataPath("geocode-cache.json");
const cache = readJson<Record<string, GeocodeEntry>>(cacheFile, {});
let geocodeBudget = GEOCODE_MAX;
let geocodeCalls = 0;

function normKey(q: string): string {
  return q.toLowerCase().replace(/\s+/g, " ").trim();
}

async function geocode(query: string): Promise<{ lat: number; lon: number } | null> {
  const key = normKey(query);
  const hit = cache[key];
  if (hit && (hit.lat !== null || !RETRY_FAILED)) return hit.lat !== null && hit.lon !== null ? { lat: hit.lat, lon: hit.lon } : null;
  if (!GEOCODE || geocodeBudget <= 0) return null;
  geocodeBudget--;
  geocodeCalls++;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
  try {
    const res = await httpGet(url, { accept: "application/json", retries: 1 });
    const list = res.json<Array<{ lat: string; lon: string; display_name?: string }>>();
    const first = list[0];
    const entry: GeocodeEntry = {
      lat: first ? Number(first.lat) : null,
      lon: first ? Number(first.lon) : null,
      displayName: first?.display_name ?? null,
      source: "nominatim",
      fetchedAt: nowIso(),
    };
    cache[key] = entry;
    writeJson(cacheFile, cache);
    return entry.lat !== null && entry.lon !== null ? { lat: entry.lat, lon: entry.lon } : null;
  } catch (err) {
    console.warn(`[geo] geocode failed for "${query}": ${(err as Error).message}`);
    return null;
  }
}

// ---------------------------------------------------------------- Wikidata
interface SparqlBinding {
  [k: string]: { value: string; type: string } | undefined;
}

function parseWkt(wkt: string | undefined): { lat: number; lon: number } | null {
  const m = wkt?.match(/Point\(([-\d.eE]+) ([-\d.eE]+)\)/);
  if (!m) return null;
  return { lon: Number(m[1]), lat: Number(m[2]) };
}

async function wikidataPoints(companies: Company[]): Promise<{ points: Point[]; enrichment: unknown[] }> {
  const withQid = companies.filter((c) => c.qid);
  if (!withQid.length) return { points: [], enrichment: [] };
  const values = withQid.map((c) => `wd:${c.qid}`).join(" ");
  const query = `
SELECT ?item ?itemLabel ?inception ?employees ?website ?hq ?hqLabel ?qcoord ?hqcoord WHERE {
  VALUES ?item { ${values} }
  OPTIONAL { ?item p:P159 ?st . ?st ps:P159 ?hq . OPTIONAL { ?st pq:P625 ?qcoord . } OPTIONAL { ?hq wdt:P625 ?hqcoord . } }
  OPTIONAL { ?item wdt:P571 ?inception . }
  OPTIONAL { ?item wdt:P1128 ?employees . }
  OPTIONAL { ?item wdt:P856 ?website . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}`;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`;
  const res = await httpGet(url, { accept: "application/sparql-results+json" });
  const rows = res.json<{ results: { bindings: SparqlBinding[] } }>().results.bindings;

  const byQid = new Map(withQid.map((c) => [c.qid!, c]));
  const points: Point[] = [];
  const enrichment = new Map<string, Record<string, unknown>>();
  const seen = new Set<string>();
  const noted = new Set<string>();

  for (const b of rows) {
    const qid = b.item?.value.split("/").pop() ?? "";
    const c = byQid.get(qid);
    if (!c) continue;
    const label = b.itemLabel?.value ?? c.name;
    if (label.toLowerCase() !== c.name.toLowerCase() && !noted.has(c.id)) {
      noted.add(c.id);
      console.log(`[geo] note: ${c.id} -> Wikidata label "${label}" (companies.json says "${c.name}")`);
    }
    const e = enrichment.get(c.id) ?? {
      id: c.id,
      qid,
      label,
      inception: b.inception?.value?.slice(0, 10) ?? null,
      employees: toNumber(b.employees?.value),
      website: b.website?.value ?? null,
      headquarters: [] as string[],
    };
    const hqLabel = b.hqLabel?.value;
    if (hqLabel && !(e.headquarters as string[]).includes(hqLabel)) (e.headquarters as string[]).push(hqLabel);
    enrichment.set(c.id, e);

    const precise = parseWkt(b.qcoord?.value);
    const coord = precise ?? parseWkt(b.hqcoord?.value);
    if (!coord) continue;
    const id = `hq-${c.id}-${(hqLabel ?? "hq").toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    if (seen.has(id)) continue;
    seen.add(id);
    points.push({
      id,
      name: `${label} HQ${hqLabel ? ` (${hqLabel})` : ""}`,
      kind: c.kind === "lab" ? "lab" : "hq",
      operator: label,
      city: hqLabel ?? null,
      country: null,
      powerMw: null,
      h100e: null,
      start: null,
      end: null,
      url: b.website?.value ?? (c.domain ? `https://${c.domain}` : null),
      source: "wikidata",
      licence: "CC0 (Wikidata)",
      approx: !precise,
      lat: coord.lat,
      lon: coord.lon,
    });
  }
  return { points, enrichment: [...enrichment.values()] };
}

// ---------------------------------------------------------------- Epoch DCs
async function epochDataCenters(): Promise<Point[]> {
  const res = await httpGet("https://epoch.ai/data/data_centers/data_centers.csv", { accept: "text/csv, text/plain, */*" });
  const rows = parseCsv(res.text(), { columns: true, skip_empty_lines: true, relax_column_count: true, bom: true }) as Record<string, string>[];
  const points: Point[] = [];
  let unresolved = 0;
  for (const r of rows) {
    const name = r["Name"]?.trim();
    if (!name) continue;
    const address = r["Address"]?.trim();
    const country = r["Country"]?.trim() || null;
    const query = [address, country].filter(Boolean).join(", ");
    if (!query) {
      unresolved++;
      continue;
    }
    const coord = await geocode(query);
    if (!coord) {
      unresolved++;
      continue;
    }
    const owner = (r["Owner"] ?? "").replace(/#\w+/g, "").trim() || null;
    points.push({
      id: `dc-epoch-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      name,
      kind: "datacenter",
      operator: owner,
      city: null,
      country,
      powerMw: toNumber(r["Current power (MW)"]),
      h100e: toNumber(r["Current H100 equivalents"]),
      start: null,
      end: null,
      url: "https://epoch.ai/data/data-centers",
      source: "epoch-ai",
      licence: "CC BY 4.0 (Epoch AI); coordinates via Nominatim (c) OpenStreetMap contributors",
      approx: false,
      lat: coord.lat,
      lon: coord.lon,
    });
  }
  console.log(`[geo] epoch data centres: ${points.length} placed, ${unresolved} without coordinates yet`);
  return points;
}

// ---------------------------------------------------------- ai-deadlines
interface Conf {
  title?: string;
  year?: number;
  id?: string;
  full_name?: string;
  link?: string;
  city?: string;
  country?: string;
  venue?: string;
  start?: string;
  end?: string;
}

async function conferencePoints(): Promise<Point[]> {
  const minYear = new Date().getFullYear() - 1;
  const points: Point[] = [];
  for (const slug of CONFERENCES) {
    const url = `https://raw.githubusercontent.com/huggingface/ai-deadlines/main/src/data/conferences/${slug}.yml`;
    let list: Conf[];
    try {
      list = YAML.parse((await httpGet(url, { accept: "text/plain, */*", retries: 1 })).text()) as Conf[];
    } catch (err) {
      console.warn(`[geo] ai-deadlines ${slug}: ${(err as Error).message}`);
      continue;
    }
    for (const c of list ?? []) {
      if (!c.year || c.year < minYear || !c.city) continue;
      const query = [c.city, c.country].filter(Boolean).join(", ");
      const coord = await geocode(query);
      if (!coord) continue;
      points.push({
        id: `conf-${c.id ?? `${slug}${c.year}`}`,
        name: `${c.title ?? slug.toUpperCase()} ${c.year}`,
        kind: "conference",
        operator: c.full_name ?? null,
        city: c.city,
        country: c.country ?? null,
        powerMw: null,
        h100e: null,
        start: c.start ? String(c.start).slice(0, 10) : null,
        end: c.end ? String(c.end).slice(0, 10) : null,
        url: c.link ?? null,
        source: "ai-deadlines",
        licence: "MIT (huggingface/ai-deadlines); coordinates via Nominatim (c) OpenStreetMap contributors",
        approx: true,
        lat: coord.lat,
        lon: coord.lon,
      });
    }
  }
  return points;
}

// -------------------------------------------------------------- main
async function main(): Promise<void> {
  const companies = readJson<unknown[]>(dataPath("companies.json"), [])
    .map((c) => Company.safeParse(c))
    .filter((r) => r.success)
    .map((r) => r.data);

  const all: Point[] = [];
  const { points: hq, enrichment } = await wikidataPoints(companies);
  all.push(...hq);
  writeJson(dataPath("companies", "wikidata.json"), { generatedAt: nowIso(), licence: "CC0", companies: enrichment });
  console.log(`[geo] wikidata: ${hq.length} HQ points for ${enrichment.length} companies`);

  // Conferences first: a handful of city lookups that must not be starved of
  // geocoding budget by the ~100 data-centre addresses.
  const confs = await conferencePoints();
  all.push(...confs);
  console.log(`[geo] conferences: ${confs.length} points`);
  all.push(...(await epochDataCenters()));

  const events = readJson<{ events: Array<Partial<Point>> }>(dataPath("events.json"), { events: [] }).events;
  for (const e of events) {
    if (typeof e.lat !== "number" || typeof e.lon !== "number") continue;
    all.push({ ...(e as Point), source: e.source ?? "manual", licence: e.licence ?? "Hand-maintained", approx: e.approx ?? true });
  }

  // Overrides win field-by-field by id; new ids are appended.
  const overrides = readJson<{ points: Array<Partial<Point>> }>(dataPath("overrides.json"), { points: [] }).points;
  const byId = new Map(all.map((p) => [p.id, p]));
  for (const o of overrides) {
    if (!o.id) continue;
    const cur = byId.get(o.id);
    const merged = { ...(cur ?? { source: "manual", licence: "Hand-maintained", approx: true }), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) } as Point;
    byId.set(o.id, merged);
  }

  const features = [];
  let rejected = 0;
  for (const p of byId.values()) {
    const { lat, lon, ...props } = p;
    const parsed = GeoPointProps.safeParse(props);
    if (!parsed.success || typeof lat !== "number" || typeof lon !== "number") {
      rejected++;
      continue;
    }
    features.push({ type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] }, properties: parsed.data });
  }
  features.sort((a, b) => a.properties.id.localeCompare(b.properties.id));

  writeJson(path.join(PUBLIC_DATA_DIR, "points.geojson"), { type: "FeatureCollection", generatedAt: nowIso(), features });
  writeJson(path.join(PUBLIC_DATA_DIR, "geo-attribution.json"), {
    generatedAt: nowIso(),
    entries: [
      { name: "Wikidata", licence: "CC0 1.0", url: "https://www.wikidata.org/" },
      { name: "Epoch AI, 'AI data centers'", licence: "CC BY 4.0", url: "https://epoch.ai/data/data-centers" },
      { name: "OpenStreetMap contributors (Nominatim geocoding)", licence: "ODbL", url: "https://www.openstreetmap.org/copyright" },
      { name: "huggingface/ai-deadlines", licence: "MIT", url: "https://github.com/huggingface/ai-deadlines" },
      { name: "Natural Earth / world-atlas", licence: "Public domain / ISC", url: "https://www.naturalearthdata.com/" },
      { name: "NASA Earth Observatory Black Marble", licence: "NASA imagery, not copyrighted; credit NASA", url: "https://earthobservatory.nasa.gov/features/NightLights" },
    ],
  });
  const counts: Record<string, number> = {};
  for (const f of features) counts[f.properties.kind] = (counts[f.properties.kind] ?? 0) + 1;
  writeJson(dataPath("geo", "summary.json"), { generatedAt: nowIso(), features: features.length, rejected, counts, geocodeCallsThisRun: geocodeCalls, cachedGeocodes: Object.keys(cache).length });
  console.log(`[geo] wrote ${features.length} features (${JSON.stringify(counts)}); ${geocodeCalls} Nominatim calls; ${rejected} rejected`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
