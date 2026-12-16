# AI Terminal

A private, single-user AI intelligence dashboard: model specs, API pricing, independent benchmarks, company filings, news feeds, service status and a 3D globe of labs, data centres and conferences. Personal, non-commercial.

It implements **Stack A** from [`reports/AI terminal data source integration.md`](<reports/AI terminal data source integration.md>): GitHub Actions fetch every source on a schedule, normalised JSON snapshots are committed to `data/`, and a fully static Next.js site renders them. Recurring cost on a public repository: $0.

## Quick start

```bash
cp .env.example .env            # set INGEST_CONTACT (SEC EDGAR and Wikimedia require it)
npm install
npm run ingest                  # all sources (~1–3 min); or ingest:frequent / ingest:daily
npm run geo                     # Wikidata + Epoch + conferences -> public/data/points.geojson
npm run textures                # NASA Black Marble night texture for the globe (optional)
npm run dev
```

## Layout

```
scripts/ingest/
  run.ts            entrypoint: --cadence frequent|daily|weekly, --only id, --force, --list
  sources.ts        registry: url, cadence, licence, attribution, parser  <- add sources here
  http.ts           polite fetch: User-Agent, conditional GET, per-host throttle, backoff
  state.ts          per-source ETag/hash/failure state in data/snapshots/
  merge.ts          catalogs/*.json -> models.json, prices.json, price_changes.json
  parsers/          catalogs, benchmarks, feeds, status, sec, watch
  normalize/        zod schemas every parser must satisfy
  aliases.ts        creator/slug reconciliation across catalogues
scripts/build-geo.ts        globe points (Wikidata, Epoch CSV, ai-deadlines, overrides)
scripts/fetch-textures.ts   NASA texture download + downsample
data/                       committed JSON (see below)
app/                        Next.js App Router pages, all static
components/GlobeClient.tsx  react-globe.gl, client-only
.github/workflows/          news.yml (*/30 min), ingest.yml (daily), weekly.yml (Sunday)
```

### Hand-maintained files in `data/`

| File | Purpose |
|---|---|
| `companies.json` | Join table: Wikidata QID, SEC CIK, ticker, domain. Fill in the `qid: null` entries. |
| `plans.json` | Consumer subscription tiers with `verifiedAt` per tier. No API exists; fill from the linked pricing pages. |
| `watchlist.json` | Pages whose change should prompt a `plans.json` review (hash only, robots.txt-gated). |
| `overrides.json` | Globe points that win by id: Stargate, Fairwater, Colossus, precise HQ pins. |
| `events.json` | Industry events (GTC, I/O, WWDC, DevDay, CES …) with venue coordinates; set dates yearly. |

Everything else under `data/` is generated. `data/snapshots/` holds fetch state, `data/history/` daily benchmark snapshots, `data/price_changes.json` the append-only price diff log.

## Deploy

1. Push to a public GitHub repository (Actions minutes are free there).
2. Add repository secret `INGEST_CONTACT` (an email or URL for your User-Agent).
3. Import the repo into Vercel (Hobby plan, personal/non-commercial use). Each data commit from the workflows triggers a static redeploy.
4. Optionally run the three workflows once via *Run workflow* to seed the data.

## Licence posture

Each source's licence and attribution are recorded in `scripts/ingest/sources.ts` and rendered on `/sources`. Note in particular: SWE-bench data is CC BY-NC 4.0; press feeds are personal-use headline + link only (do not store or summarise article bodies); OpenRouter and Vercel AI Gateway grant no explicit data licence; Vercel Hobby requires non-commercial use. See `THIRD_PARTY_NOTICES.md`.
