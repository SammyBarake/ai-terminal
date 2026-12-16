# Simplest, lowest-cost data architecture for a single-user Next.js "AI intelligence terminal"

Research date: 2026-12-16. All figures below were read from the cited pages on this date; each Vercel/Next.js page reports its own `last_updated` date, which is noted where available. Anything I could not open or confirm is marked **UNVERIFIED** and listed under Gaps.

Scope reminder: single user, non-commercial passion project, 15-30 feeds/APIs/JSON/CSV sources refreshed hourly-to-daily, snapshot history for charts, dashboard with a 3D globe (~300 points). Target recurring cost $0-5/month.

---

## Key Question 1: Scheduling / ingestion — which scheduler is simplest for an hourly-to-daily refresh?

### Takeaway
GitHub Actions `schedule` (free on public repos; $12/month of included compute on private repos) is the simplest free scheduler that can run a 5-20 minute Node ingestion job hourly; Vercel Hobby's legacy Cron Jobs are limited to once per day (±59 min), but Vercel's new beta **Schedules** allow every-15-minutes on Hobby within a 5,000-runs-per-month cap, which makes "run the ingest inside the Next.js app on Vercel" viable again. Cloudflare Workers Free gives 5 cron triggers but only 10 ms CPU per invocation, which is too tight for parsing 20+ feeds; Netlify scheduled functions are capped at 30 s.

### Cited Findings

**Vercel Cron Jobs (legacy)**
- Plan table: "Hobby | 100 cron jobs | Once per day | Per-hour (±59 min)"; "Pro | 100 cron jobs | Once per minute | Per-minute". Page banner: "Cron Jobs are a legacy feature and will be migrated to Schedules in the future." (last_updated 2026-07-15) — [Vercel: Usage & Pricing for Cron Jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- "Hobby accounts are limited to cron jobs that run once per day. Cron expressions that would run more frequently will fail during deployment." Error text: "Hobby accounts are limited to daily cron jobs. This cron expression would run more than once per day." — [Vercel: Usage & Pricing for Cron Jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- "Cron jobs are included in all plans." Usage is billed as ordinary function usage. — [Vercel: Usage & Pricing for Cron Jobs](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- Securing: set env var `CRON_SECRET`; "The value of the variable will be automatically sent as an Authorization header when Vercel invokes your cron job" with `Bearer` prefix; example App Router handler compares `request.headers.get('authorization')` to `` `Bearer ${process.env.CRON_SECRET}` `` and returns 401 otherwise. (last_updated 2026-08-11) — [Vercel: Managing Cron Jobs](https://vercel.com/docs/cron-jobs/manage-cron-jobs)
- "Vercel will not retry an invocation if a cron job fails." "Cron job delivery is best effort... Cron delivery can also occasionally invoke the same scheduled run more than once." Jobs run only on production deployments; "Cron jobs do not follow redirects." Troubleshooting tip: in a Next.js route handler add `export const dynamic = 'force-dynamic'` so the function runs on every invocation. — [Vercel: Managing Cron Jobs](https://vercel.com/docs/cron-jobs/manage-cron-jobs)
- "The duration limits for Cron jobs are identical to those of Vercel Functions." — [Vercel: Managing Cron Jobs](https://vercel.com/docs/cron-jobs/manage-cron-jobs)

**Vercel Schedules (Beta, replaces Cron Jobs)**
- "Vercel Schedules are available in Beta on all plans." "Schedules replace Cron Jobs. They add timezones, private targets, one-time runs, execution history, and a way to pause or run a schedule without redeploying." Timing comparison: Cron Jobs "Hobby: once per day, any time within the scheduled hour" vs Schedules "Within a jitter window of 1 to 15 minutes. Hobby can run every 15 minutes." Static schedules declared in `vercel.json` under `"schedules"` with `"schedule": "0 * * * *"` and `"function": "api/cleanup"`, plus `"experimentalTriggers": [{ "type": "schedule/v1beta" }]`. (last_updated 2026-10-26) — [Vercel: Schedules](https://vercel.com/docs/schedules)
- Limits table: "Schedules per team | Hobby 1,000"; "Jitter window | Hobby: Always 15 minutes"; "Most frequent cron schedule | Hobby: Every 15 minutes"; "Payload size 16 KB". Hobby: "A deployment can declare up to 100 static schedules"; "Each billing period, a team can create up to 500 dynamic schedules and run its schedules up to 5,000 times. Scheduled and manual runs both count toward the run limit." Over the limit, "Scheduled runs, which Vercel skips" until next period. "Schedules are in beta, and these limits may change before general availability." — [Vercel: Schedules Limits](https://vercel.com/docs/schedules/limits)

**Vercel Functions duration/memory (what any Vercel-hosted ingest job gets)**
- With Fluid compute, Node.js: "Hobby | 300s (5 minutes) default | 300s (5 minutes) maximum"; Pro: 300s default, 800s max, 1800s extended Beta. Memory: "Hobby 2 GB / 1 vCPU" default and max. Bundle size 250 MB uncompressed. Request body 4.5 MB; response body 4.5 MB except streamed. (last_updated 2026-08-24) — [Vercel: Functions Limits](https://vercel.com/docs/functions/limitations)
- Hobby included: "Active CPU 4 hours included", "Provisioned Memory 360 GB-hrs included", "Invocations 1 million included". "Active CPU... Pauses billing when your code is waiting for external services"; "Provisioned Memory... Continues billing while handling requests, even during I/O operations". If a Hobby team exceeds limits, "a Hobby team that exceeds its usage limits must wait until 30 days have passed before it can use fluid compute again" and "A paused Hobby team doesn't resume on its own". (last_updated 2026-06-16) — [Vercel: Fluid compute pricing](https://vercel.com/docs/functions/usage-and-pricing)

**Vercel Hobby plan terms (non-commercial clause)**
- Terms of Service §4 "Hobby Plan": "We offer a free Hobby plan at our sole discretion." "You shall only use the Services under a Hobby plan for your personal or non-commercial use." Vercel "may change the features, limitations, or other conditions applicable to the Hobby plan" and may "terminate projects or deployments using the Hobby plan without notice for any reason or no reason". (page lastUpdated 2026-10-19) — [Vercel Terms of Service](https://vercel.com/legal/terms)
- Fair Use Guidelines: Hobby "typical monthly usage": Fast Data Transfer "First 100 GB", Function Invocations "First 1,000,000", Fast Origin Transfer "First 10 GB", Active CPU "4 hours", Provisioned Memory "360 GB-hrs", Image transformations "5K/month". "Vercel can pause a Hobby team that exceeds its included usage limits." (last_updated 2026-11-12) — [Vercel: Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- Hobby plan page: Projects 200; "Vercel Function maximum duration 300s (5 minutes)"; "Deployments per day 100"; Runtime logs "1 hour of logs"; Build vCPUs 2, memory 8 GB. "As the Hobby plan is a free tier there are no billing cycles. In most cases, if you exceed your usage limits on the Hobby plan, you will have to wait until 30 days have passed before you can use the feature again." (last_updated 2026-11-12) — [Vercel: Hobby Plan](https://vercel.com/docs/plans/hobby)
- General limits: "Deployments Created per Day | Hobby 100"; "Build Time per Deployment (Minutes) 45"; "Concurrent Deployments | Hobby 1"; CLI source upload "100 MB for Hobby"; "Vercel does not support connecting a project on your Hobby team to Git repositories owned by Git organizations." (last_updated 2026-09-16) — [Vercel: Limits](https://vercel.com/docs/limits)
- The old URL `vercel.com/legal/fair-use-policy` returns HTTP 404 as of 2026-12-16; the content now lives at `/docs/limits/fair-use-guidelines` and the ToS §4.

**GitHub Actions scheduled workflows**
- "The shortest interval you can run scheduled workflows is once every 5 minutes." "The `schedule` event can be delayed during periods of high loads of GitHub Actions workflow runs." "If the load is sufficiently high enough, some queued jobs may be dropped." "Scheduled workflows will only run on the default branch." "In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days." "By default, scheduled workflows run in UTC." — [GitHub Docs: Events that trigger workflows](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows)
- Billing: "The use of standard GitHub-hosted runners is free: In public repositories." Included compute is now a dollar amount: "The included compute usage is expressed as a monetary amount, not a fixed number of minutes": GitHub Free "$12 USD" per month with 500 MB artifact storage; GitHub Pro "$18 USD" with 1 GB. Linux 2-core x64 rate "$0.006" per minute (so $12 ≈ 2,000 Linux 2-core minutes). — [GitHub Docs: About billing for GitHub Actions](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions); corroborated by [GitHub Docs: GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) ("$12 USD of included compute usage per month" on Free; Team section: "GitHub Actions usage is free for standard GitHub-hosted runners in public repositories.")
- Limits: "Each job in a workflow can run for up to 6 hours of execution time." Workflow run limit "35 days / workflow run". Free plan: 20 total concurrent jobs. `GITHUB_TOKEN` API rate limit "1,000 requests per hour per repository". — [GitHub Docs: Actions limits](https://docs.github.com/en/actions/reference/limits)
- Committing from a workflow: "events triggered by the `GITHUB_TOKEN` will not create a new workflow run" (exceptions: `workflow_dispatch`, `repository_dispatch`, some PR events) — useful: a data-commit will not trigger an infinite loop of workflow runs, but it also means a Vercel Git deploy still triggers because that is Vercel's webhook, not Actions. — [GitHub Docs: GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)
- `stefanzweifel/git-auto-commit-action@v7` commits changed files back to the repo; requires `permissions: contents: write` and `persist-credentials: true` in `actions/checkout`; MIT licensed. — [git-auto-commit-action README](https://github.com/stefanzweifel/git-auto-commit-action)

**Cloudflare Workers Cron Triggers (Free)**
- Workers Free: "Requests 100,000/day"; "CPU time per HTTP request 10 ms"; "CPU time per Cron Trigger 10 ms" (Paid: 5 min default 30 s for intervals under 1 hour, 15 min for ≥1 hour); "Number of Cron Triggers per account: Workers Free 5, Workers Paid 1,000"; "Scheduled Workers have a maximum wall time of 15 minutes per invocation"; "Memory per isolate 128 MB"; subrequests per invocation Free 50; worker size 64 MiB uncompressed. "Accounts on the Workers Free plan have a daily request limit of 100,000 requests, resetting at midnight UTC." — [Cloudflare: Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
- Pricing: Free "100,000 per day" requests, "10 milliseconds of CPU time per invocation"; Paid "a minimum charge of $5 USD per month for an account", "10 million included per month" requests, "30 million CPU milliseconds included per month"; "Requests to static assets are free and unlimited." — [Cloudflare: Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- Config: `"crons": [ "*/3 * * * *", ... ]` in wrangler.jsonc; handler `async scheduled(controller, env, ctx)`; "Cron Triggers execute on UTC time"; changes "may take several minutes (up to 15 minutes) to propagate"; local test via `curl "http://localhost:8787/cdn-cgi/local/scheduled"`. — [Cloudflare: Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- Running Next.js itself on Workers: `@opennextjs/cloudflare` "lets you deploy Next.js apps to Cloudflare Workers" (Node.js runtime); supports Next.js 16 and latest 15 minor; ISR, Route Handlers, `use cache`, Turbopack listed as supported; "Windows full support is not guaranteed"; 64 MiB worker size limit applies. — [OpenNext Cloudflare](https://opennext.js.org/cloudflare)

**Netlify Scheduled Functions**
- "Scheduled functions have a 30 second execution limit." "This feature is available on all pricing plans." Cron expressions run in UTC; most frequent documented preset is `@hourly`; "Scheduled functions only run on their schedule for published deploys"; "Scheduled functions don't support response streaming because they don't return a response body." — [Netlify Docs: Scheduled Functions](https://docs.netlify.com/build/functions/scheduled-functions/)
- Netlify pricing page (as fetched 2026-12-16) shows a Free plan at "$0 forever" with a "300 credit limit", usage priced in credits ("20 credits per GB" bandwidth, "10 credits per GB-hour" compute), and a Personal plan at "$9/month" with 1,000 credits. The page does not state a non-commercial clause. **Treat the credit figures as low-confidence**: the fetched text was terse and the plan structure appears to have changed recently. — [Netlify Pricing](https://www.netlify.com/pricing/)

**Managed job runners**
- Trigger.dev Free: "$5 / month free credits", 10 schedules, 20 concurrent runs, "1 day log retention"; next plan Hobby "$10/month". — [Trigger.dev Pricing](https://trigger.dev/pricing)
- Inngest Free (Hobby): 50k executions/month (each step counts), 5 concurrent steps, 24 h trace/log history, "No credit card required"; Pro "Starting at $99/mo". — [Inngest Pricing](https://www.inngest.com/pricing)
- Upstash QStash Free: "Messages per Day 1,000", "Max Active Schedules 10", 1 MB max message, "$1 per 100K messages" pay-as-you-go. — [Upstash QStash Pricing](https://upstash.com/pricing/qstash)

**Self-hosted scheduler on a home machine / Raspberry Pi**
- `node-cron` 4.6.0 (ISC licence, Node ≥20, ESM) and `croner` 11.1.0 (MIT, Node ≥18, ESM) are current in-process cron libraries; `pm2` 7.1.4 is AGPL-3.0 (process manager). (npm registry metadata via `npm view`, 2026-12-16) — [npm: node-cron](https://www.npmjs.com/package/node-cron), [npm: croner](https://www.npmjs.com/package/croner), [npm: pm2](https://www.npmjs.com/package/pm2)
- Cloudflare Tunnel for exposing the home box: Zero Trust Free plan is "$0 forever" with a "50 user limit" and "App connector (tunnels)" Included. — [Cloudflare Zero Trust plans](https://www.cloudflare.com/plans/zero-trust-services/). Prerequisite: "Before you publish an application through your tunnel, you must add a website to Cloudflare" (i.e., you need a domain on Cloudflare DNS); the server must reach Cloudflare on port 7844; route a public hostname to a Service URL such as `http://localhost:8000`. — [Cloudflare: Create a remote tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/get-started/create-remote-tunnel/)

### Inferences
- For hourly refresh with a 5-minute budget per run, the two realistic free options are (a) GitHub Actions `schedule` (6-hour job limit, free on public repos, ~2,000 Linux minutes/month equivalent on private repos) and (b) Vercel Schedules beta on Hobby (every 15 min, 300 s function cap, 5,000 runs/month). 24 hourly runs × 31 days = 744 runs/month, well under the 5,000 cap; 744 × 300 s = 62 hours of wall time, but Hobby bills Active CPU (4 h/month) and Provisioned Memory (360 GB-hrs/month): 744 runs × 2 GB × 300 s = 124 GB-hrs worst case, which fits, but CPU-heavy parsing could approach the 4 CPU-hour cap, and exceeding it pauses the *whole* Hobby team for 30 days. GitHub Actions has no such "pause the dashboard" failure mode.
- Legacy Vercel Cron Jobs (once/day, ±59 min) are fine for daily sources (pricing JSON, benchmark CSVs, Wikidata) but not for hourly news. Schedules is beta: limits "may change before general availability".
- Cloudflare Workers Free's 10 ms CPU per cron invocation is the binding constraint: XML parsing of 20 RSS feeds plus zod validation will almost certainly exceed 10 ms CPU, so Workers Free is only viable as a thin "ping" trigger that calls another service, or with the $5/month Paid plan.
- Netlify's 30-second scheduled-function limit rules it out for a single job that fetches 20-30 sources unless fan-out is implemented.
- GitHub Actions' known caveats are manageable: schedule delays (often minutes) do not matter for a dashboard; the 60-day inactivity disablement only applies to public repos and is reset by any commit — and a data-commit workflow commits daily, so it self-perpetuates.

### Gaps
- Cloudflare docs do not state whether cron invocations count toward the 100k/day request quota (not relevant at 24-744 runs/month).
- Netlify Free plan credit allowance figures are low-confidence (see above) — **UNVERIFIED** beyond the single fetch.
- Actual typical GitHub Actions schedule delay magnitudes are not documented (only "can be delayed").
- Raspberry Pi hardware and electricity cost not researched (out of scope for web verification; a Pi 5 or any always-on machine is a one-time hardware cost plus electricity).

---

## Key Question 2: Storage for snapshots / history — which free store fits daily/hourly snapshots?

### Takeaway
For a single user storing small JSON/CSV snapshots, Git-as-database (JSON committed to the repo) and Turso Free (5 GB, 500M rows read/month, 10M rows written/month, no credit card) are the two strongest $0 options; Cloudflare D1 Free (5 GB, 5M rows read/day, 100k rows written/day) and Neon Free (0.5-1 GB-scale, 100 CU-hours/project/month, scale-to-zero after 5 min) are solid alternatives; Supabase Free pauses after 1 week of inactivity, which is a real risk for a personal project; Vercel Blob Hobby (1 GB, 2,000 advanced ops/month) and Upstash Redis Free (500k commands/month, 250 MB) are too small for raw-payload archiving but fine as caches. Object storage (Cloudflare R2 10 GB free with free egress; Backblaze B2 10 GB free) is ideal for cheap raw-payload archives.

### Cited Findings

**Git-as-database (JSON snapshots committed to the repo)**
- GitHub: "We recommend repositories remain small, ideally less than 1 GB, and less than 5 GB is strongly recommended." Files over 50 MiB trigger a warning; "GitHub blocks files larger than 100 MiB"; browser uploads capped at 25 MiB. Oversized repos may get an email from GitHub Support "asking you to take corrective action." — [GitHub Docs: About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)
- Commits made with `GITHUB_TOKEN` do not retrigger Actions workflows (see Q1), and `git-auto-commit-action` needs `contents: write` — [GitHub Docs: GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token), [git-auto-commit-action README](https://github.com/stefanzweifel/git-auto-commit-action)
- Vercel Hobby allows 100 deployments/day and builds are capped at 45 minutes; a data commit that triggers a Vercel redeploy therefore costs one deployment per ingest run (24/day for hourly is within the 100/day cap). — [Vercel: Limits](https://vercel.com/docs/limits)

**Turso (libSQL/SQLite, hosted)**
- Free plan: "Databases 100", "Storage 5GB", "Monthly Rows Read 500 Million", "Monthly Rows Written 10 Million", "Monthly Syncs 3GB", "Point-in-Time Restore 1 day", "$0/month", "Start free, no credit card required." Developer plan "$4.99/month": unlimited databases, 9 GB then +$0.75/GB, 2.5B rows read, 25M rows written, 10-day PITR. Other plans: Scaler $24.92/mo, Pro $416.58/mo. — [Turso Pricing](https://turso.tech/pricing)
- Client: `@libsql/client` 0.18.0, MIT, ESM (npm registry, 2026-12-16) — [npm: @libsql/client](https://www.npmjs.com/package/@libsql/client)

**Cloudflare D1 (SQLite)**
- Workers Free: "Rows read 5 million / day", "Rows written 100,000 / day", "Storage 5 GB (total)". Paid: first 25 billion rows read/month then $0.001/million; first 50 million rows written then $1.00/million; first 5 GB storage then $0.75/GB-mo. — [Cloudflare: D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/)
- Limits: databases per account Free "10"; max database size Free "500 MB", Paid "10 GB"; account storage Free "5 GB"; max query duration "30 seconds"; Time Travel Free "7 days", Paid "30 days". — [Cloudflare: D1 limits](https://developers.cloudflare.com/d1/platform/limits/)

**Neon (serverless Postgres)**
- Free plan: "Projects 100"; "Storage 1 GB/project, 20 GB account total"; "100 CU-hours/project" per month; "Max compute size Up to 2 CU (8 GB RAM)"; branches "capped at 10 per project"; "Scale-to-zero: Always enabled on Free (suspends after 5 min, cannot be turned off)"; restore window "6 hours (1 GB limit)". Launch plan: pay-as-you-go, "$0.106/CU-hour" compute and "$0.35/GB-month" storage, no monthly minimum. — [Neon Pricing](https://neon.com/pricing)
- Plans doc (last updated 2026-12-11): "100 CU-hours/project/month (enough to run a 0.25 CU compute in a project for 400 hours/month)"; "Scale to zero is always enabled (computes suspend after 5 minutes of inactivity) and can't be disabled." — [Neon Docs: Plans](https://neon.com/docs/introduction/plans)
- Neon, Upstash and Supabase are provisioned through Vercel Marketplace (`vercel install neon`); "Vercel injects provisioned resource credentials as environment variables." Vercel's own native storage products are now Blob, Global Config (Edge Config), and Runtime Cache; the Hobby comparison table lists "Storage | Blob". (last_updated 2026-09-03) — [Vercel: Storage overview](https://vercel.com/docs/storage), [Vercel: Hobby Plan](https://vercel.com/docs/plans/hobby)

**Supabase (Postgres)**
- Free: "500 MB database size", "1 GB file storage", "5 GB egress", "500,000" edge function invocations, "Limit of 2 active projects", free projects "paused after 1 week of inactivity"; Pro "from $25/month". — [Supabase Pricing](https://supabase.com/pricing)
- "During the restore window a paused project can be restored to the platform with a single button click from Studio's dashboard page." "Paid projects can't be paused." — [Supabase Docs: Pausing and restoring](https://supabase.com/docs/guides/platform/upgrading#pausing-and-restoring)

**Upstash Redis (Vercel KV successor)**
- Free: "Monthly Commands 500K", "Data Size 250 MB", "Monthly Bandwidth 10 GB", "Max request size 10MB", "A free account can have 1 database"; pay-as-you-go "$0.2 per 100K commands". — [Upstash Pricing](https://upstash.com/pricing)

**Vercel Blob**
- Hobby included: "Blob Storage Size 1GB/month", "Blob Simple Operations First 10,000", "Blob Advanced Operations First 2,000", "Blob Data Transfer First 10 GB". Advanced Operations are counted "when you upload, copy, or list blobs"; "Dashboard interactions count as operations". Hobby: "You will not pay for any additional usage. However, you will not be able to access Vercel Blob if limits are exceeded... wait until 30 days". Rate limits Hobby: 1,200 simple/min, 900 advanced/min. (last_updated 2026-09-23) — [Vercel Blob Pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing)

**PlanetScale**
- The current pricing page lists only per-SKU prices (cheapest shown: Postgres single-node PS-5 at $5/month, 1/16 vCPU, 512 MiB) and makes no free-tier statement. — [PlanetScale Pricing](https://planetscale.com/pricing). **No free tier was found.**

**Object storage for raw payload archives (Parquet/JSON/gzip)**
- Cloudflare R2 free tier (Standard storage): "Storage 10 GB-month / month", "Class A operations 1 million requests / month", "Class B operations 10 million requests / month", "Egress Free". Paid: "$0.0185 / GB-month" (rising from $0.015; grandfathered until 2027-03-15 for subscriptions started before 2027-01-01), Class A "$4.50 / million", Class B "$0.36 / million". — [Cloudflare: R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- Backblaze B2: "First 10GB storage is always free"; "$6.95 / TB / mo"; "Free 3x monthly egress" then $0.01/GB; "Class A, B, and C API calls are free for pay-as-you-go customers". — [Backblaze B2 Pricing](https://www.backblaze.com/cloud-storage/pricing)

**Local SQLite / DuckDB on a self-hosted box**
- `better-sqlite3` 13.2.0, MIT, Node ≥22, native addon (`node-addon-api`); `duckdb` 1.4.4 (MIT, native) and the newer `@duckdb/node-api` 2.0.1 (MIT). (npm registry via `npm view`, 2026-12-16) — [npm: better-sqlite3](https://www.npmjs.com/package/better-sqlite3), [npm: duckdb](https://www.npmjs.com/package/duckdb), [npm: @duckdb/node-api](https://www.npmjs.com/package/@duckdb/node-api)

### Inferences
- Sizing: 30 sources × 24 snapshots/day × ~50 KB raw ≈ 36 MB/day ≈ 1.1 GB/month of raw payloads. That is too much for a Git repo (would hit GitHub's 1 GB "ideally" guidance in a month) or Vercel Blob Hobby (1 GB, 2,000 writes/month), but trivial for R2 (10 GB free) or B2 (10 GB free). Store *normalised* snapshots (a few KB per source per run, ~2-10 MB/month) in Git or SQLite, and raw payloads gzipped in R2 with a retention policy (e.g., keep raw for 90 days).
- If snapshots are only daily (not hourly) for most sources, Git-as-database stays under ~100 MB/year for normalised JSON, which is comfortably within GitHub limits and gives free history, diffs and rollback with zero infrastructure.
- Turso Free's 10M rows written/month and D1 Free's 100k rows written/day (3M/month) both dwarf the write volume of a single-user ingest (30 sources × 24 runs × ~100 rows ≈ 72k rows/day). Turso has the simpler client story for Vercel (HTTP/libSQL client, no Workers binding needed); D1 is natural only if the ingest runs on Cloudflare Workers.
- Neon Free is viable but the 5-minute scale-to-zero means the first dashboard load after idle hits a cold compute; Neon's docs do not quote cold-start time. 100 CU-hours/month is 400 h of 0.25 CU — enough for a single user, but a long-running hourly ingest job keeps compute awake.
- Supabase Free's 1-week inactivity pause is the main disqualifier: a personal dashboard that the owner does not open for a week would need manual restore (the hourly ingest writes may count as activity, but Supabase's definition of "inactivity" was not verifiable on the fetched pages).
- Vercel Blob Hobby's 2,000 advanced ops/month means at most ~65 uploads/day — not enough for hourly raw archiving across 30 sources, though enough for a single consolidated daily snapshot file.

### Gaps
- Turso's docs pages `docs.turso.tech/cloud/limits` and `/cloud/plans` returned 404; whether Turso archives idle free databases could not be verified — **UNVERIFIED**.
- Supabase's precise definition of "inactivity" (API traffic vs dashboard logins) was not found on the fetched pages.
- Neon cold-start latency after scale-to-zero is not stated in the fetched docs.
- PlanetScale free tier: the pricing page shows none; a dedicated "Hobby plan" page may exist but was not found — **UNVERIFIED** absence.

---

## Key Question 3: Caching / serving in Next.js (App Router, Next.js 16 as of 2026-12)

### Takeaway
Next.js 16 offers two caching models: the stable "use cache" directive with `cacheLife`/`cacheTag` (requires `cacheComponents: true`), and the previous model (`fetch` with `cache: 'force-cache'` / `next: { revalidate, tags }`, `unstable_cache`, route segment `revalidate`). Both support on-demand invalidation via `revalidateTag`/`revalidatePath` from a Route Handler, so the ingest job can finish by calling a secured `/api/revalidate` endpoint. On Vercel (serverless) in-memory `use cache` entries do not persist across requests; `use cache: remote`/Runtime Cache (Hobby: 1M reads, 200K writes/month) or Data Cache via `fetch force-cache` persist. Static JSON in `/public` is the zero-cost serving path but requires a redeploy per data update.

### Cited Findings

**"use cache" (Next.js 16, Cache Components)**
- "`use cache` is a Cache Components feature. To enable it, add the `cacheComponents` option to your `next.config.ts`." Functions/components using it must be async. Default `cacheLife` profile when omitted: "stale: 5 minutes (client-side)", "revalidate: 15 minutes (server-side)", "expire: never expires by time". Built-in profiles include `'hours'`, `'max'`. Version history: "v16.0.0 `"use cache"` stabilized and is enabled with the Cache Components feature." (lastUpdated 2026-12-04) — [Next.js: use cache](https://nextjs.org/docs/app/api-reference/directives/use-cache)
- Runtime behaviour table: "Serverless: Cache entries typically don't persist across requests (each request can be a different instance)... Build-time caching works normally." "Self-hosted: Cache entries persist across requests. Control cache size with `cacheMaxMemorySize`." "In-memory entries are also lost on a new deploy". — [Next.js: use cache](https://nextjs.org/docs/app/api-reference/directives/use-cache)
- Cached functions "cannot access runtime APIs like `cookies()`, `headers()`, or `searchParams`"; "The client router enforces a minimum 30-second stale time". On-demand: `cacheTag('products')` inside the cached function and `updateTag('products')`/`revalidateTag` in a Server Action or Route Handler. — [Next.js: use cache](https://nextjs.org/docs/app/api-reference/directives/use-cache)
- Platform support: Node.js server Yes; Docker Yes; Static export No. — [Next.js: use cache](https://nextjs.org/docs/app/api-reference/directives/use-cache)

**Previous caching model (no Cache Components)**
- "By default, `fetch` requests are not cached. You can cache individual requests by setting the `cache` option to `'force-cache'`." Time-based: `fetch(url, { next: { revalidate: 3600 } })`. Tagging: `fetch(url, { next: { tags: ['user'] } })`; invalidate with `revalidateTag('user', 'max')` or `revalidatePath('/profile')` in a Server Action or Route Handler. `unstable_cache(fn, ['key'], { tags: [...], revalidate: 3600 })` for DB queries. Route segment `export const revalidate = false | 0 | number` ("needs to be statically analyzable", e.g. `600` not `60 * 10`). `export const dynamic = 'force-static'` allows a page to be prerendered and still revalidated by `revalidateTag`/`revalidatePath`. (lastUpdated 2026-08-18) — [Next.js: Caching and Revalidating (Previous Model)](https://nextjs.org/docs/app/guides/caching-without-cache-components)
- ISR guide: `export const revalidate = 3600 // invalidate every hour`; "We recommend setting a high revalidation time. For instance, 1 hour instead of 1 second." "`revalidatePath` invalidates the cache entries but regeneration happens on the next request." "If an error is thrown while attempting to revalidate data, the last successfully generated data will continue to be served from the cache." Caveats: "ISR is only supported when using the Node.js runtime"; "ISR is not supported when creating a Static Export"; "When running multiple instances, the default file-system cache is per-instance." Observe with `x-nextjs-cache` header values HIT/STALE/MISS/REVALIDATED. (lastUpdated 2026-10-14) — [Next.js: ISR guide](https://nextjs.org/docs/app/guides/incremental-static-regeneration)

**Route Handlers**
- Supported methods: GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS. Version history: "v15.0.0-RC The default caching for `GET` handlers was changed from static to dynamic" (i.e., GET route handlers are dynamic by default now). Cache a GET handler with `export const revalidate = 60`; segment config `export const dynamic = 'auto' | 'force-dynamic' | 'force-static'`, `export const runtime = 'nodejs'`. "Cache Components does not support the `dynamic`, `dynamicParams`, `revalidate`, `fetchCache`, or `runtime` exports"; instead wrap data in a `use cache` helper with `cacheLife`. Streaming via `new Response(readableStream)`. (lastUpdated 2026-12-15) — [Next.js: route.js](https://nextjs.org/docs/app/api-reference/file-conventions/route)

**Self-hosting cache behaviour (home box option)**
- "By default, this cache is stored on the local filesystem (on disk) of each Next.js server instance. This works automatically for a single self-hosted `next start` instance with persistent local disk." "By default, generated cache assets will be stored in memory (defaults to 50mb) and on disk." Custom `cacheHandler` + `cacheMaxMemorySize: 0` for Redis etc. ISR sets `Cache-Control: s-maxage=<revalidate>, stale-while-revalidate`. Recommends a reverse proxy (nginx) in front of `next start`. (lastUpdated 2026-12-03) — [Next.js: Self-hosting](https://nextjs.org/docs/app/guides/self-hosting)

**Vercel Runtime Cache / Data Cache (for Vercel-hosted serving)**
- "Starting October 30, 2026, new teams use Runtime Cache for Next.js `fetch` caching and `unstable_cache`." Hobby included: "Runtime Cache Reads 1M/month", "Runtime Cache Writes 200K/month"; "Read unit: One read unit equals 8 KB"; item size limit "2 MB"; "On Hobby, all projects in your team share a single cache"; revalidation calls Hobby "50 per team" per second. `use cache: remote` stores entries in the remote cache; plain `use cache` "is in-memory by default... ephemeral". If limits are exceeded on Hobby, "runtime cache is paused for the rest of the period, typically up to 30 days". (last_updated 2026-08-28) — [Vercel: Runtime Cache](https://vercel.com/docs/runtime-cache)

**Static JSON in /public vs database reads**
- Vercel Functions limits page: "Static assets traced into the function: Images, videos, or large JSON files that server code imports or reads are packaged with the function. Serve them from the `public` directory or external storage instead." — [Vercel: Functions Limits](https://vercel.com/docs/functions/limitations)
- Cloudflare: "Requests to static assets are free and unlimited." — [Cloudflare: Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)

### Inferences
- Simplest robust pattern on Vercel Hobby: ingest job writes normalised JSON to the store (Git, Turso, or R2), then calls `POST /api/revalidate` (protected by a bearer secret, same pattern as `CRON_SECRET`) which runs `revalidateTag('snapshots', 'max')`; dashboard pages use `fetch(..., { cache: 'force-cache', next: { tags: ['snapshots'], revalidate: 3600 } })` or `unstable_cache`/`use cache` + `cacheTag('snapshots')` with `cacheLife('hours')` as a safety net. One ingest run therefore costs one function invocation plus one regeneration, keeping Hobby usage negligible.
- If the data lives in Git and the ingest runs in GitHub Actions, the data commit triggers a Vercel Git deploy; the Next.js build can read `data/*.json` at build time and emit fully static pages, needing *no* runtime cache or database at all. This is the cheapest and most reliable serving path (static HTML/JSON on the CDN), at the cost of one deploy per ingest (hourly = 24 builds/day, within Hobby's 100/day and 45-min-per-build limits; build minutes are not metered separately on Hobby per the pages fetched, but builds on Hobby run one at a time).
- For charting history, the client needs time series; serve them as pre-aggregated static JSON (e.g., `/public/data/history/<source>.json`, or a GET route handler with `revalidate`) rather than querying a database on every page view — this keeps function invocations near zero and works identically on Vercel, Cloudflare, or a home box.
- Plain `use cache` (in-memory) buys nothing at runtime on Vercel serverless beyond build-time prerendering; use `fetch force-cache`/`unstable_cache` (Data Cache) or `use cache: remote` for cross-request persistence there. On a self-hosted single Node process, in-memory + disk cache "just works".

### Gaps
- Vercel's ISR reads/writes allotment on Hobby (separate from Runtime Cache) was not fetched; the Runtime Cache page says ISR is "billed separately" but with the same unit. **UNVERIFIED** figures for ISR Hobby allotment.
- Whether Hobby build minutes are capped monthly: the fetched Limits and Hobby pages list build-time-per-deployment (45 min) and deployments/day (100) but no monthly build-minute quota — treat as "not found", not "unlimited".

---

## Key Question 4: Feed parsing and fetch robustness

### Takeaway
Use `rss-parser` (MIT, xml2js-based, last published 2023) or the streaming `feedparser` (MIT, updated 2026-11) for RSS/Atom; always send a descriptive User-Agent with contact info (Wikimedia and SEC both require it), honour ETag/Last-Modified with conditional GETs (304 saves bandwidth), rate-limit with `p-queue` (MIT, ESM, Node ≥22) or `bottleneck`, respect robots.txt via `robots-parser` (MIT) per RFC 9309, validate third-party JSON with `zod` 4 (MIT), and archive raw payloads for reprocessing.

### Cited Findings

**Libraries (npm registry metadata via `npm view`, 2026-12-16)**
- `rss-parser` 3.13.0, MIT, deps `xml2js ^0.5.0`, `entities ^2.0.3`, last modified 2023-04-11, unpacked 1.87 MB. — [npm: rss-parser](https://www.npmjs.com/package/rss-parser)
- `feedparser` 2.6.1, MIT, Node ≥10.18.1, deps include `sax`, `readable-stream`, last modified 2026-11-02, unpacked 84 KB. — [npm: feedparser](https://www.npmjs.com/package/feedparser)
- `p-queue` 10.0.0, MIT, Node ≥22, `"type": "module"` (ESM-only). — [npm: p-queue](https://www.npmjs.com/package/p-queue)
- `bottleneck` 2.19.5, MIT, zero dependencies, last modified 2023-02-22. — [npm: bottleneck](https://www.npmjs.com/package/bottleneck)
- `zod` 4.6.7, MIT, ESM, last modified 2026-12-12. — [npm: zod](https://www.npmjs.com/package/zod)
- `robots-parser` 3.1.2, MIT, Node ≥10, last modified 2026-11-26. — [npm: robots-parser](https://www.npmjs.com/package/robots-parser)

**Conditional GET etiquette**
- MDN: ETag is "an opaque string, uniquely identifying each version"; `If-None-Match` "Succeeds if the [ETag] of the distant resource is different to each listed in this header"; `If-Modified-Since` "Succeeds if the [Last-Modified] date of the distant resource is more recent than the one given in this header". "If the resource has not changed, the server sends back a 304 Not Modified response. This makes the cache fresh again, and the client uses the cached resource." "this is more efficient than to transmit the whole resource over the wire again." — [MDN: HTTP conditional requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Conditional_requests)

**User-Agent requirements from two sources the terminal will hit**
- Wikimedia (covers Wikidata/SPARQL): scripts "should use an informative User-Agent string with contact information, or they may be blocked without notice." Format: `<client name>/<version> (<contact information>) <library/framework name>/<version>`; example `User-Agent: CoolBot/0.0 (https://example.org/coolbot/; coolbot@example.org) generic-library/0.0`. Requests with empty/generic UA "fail on Wikimedia wikis with an HTTP 403 error"; defaults like `python-requests/x` "may also be blocked". — [Wikimedia Foundation: User-Agent policy](https://foundation.wikimedia.org/wiki/Policy:User-Agent_policy)
- SEC EDGAR: "Current max request rate: 10 requests/second." Declare user agent as "Sample Company Name AdminContact@<sample company domain>.com". "Anyone can access and download this information for free." SEC "reserves the right to limit request rates to preserve fair access for all users." — [SEC: Accessing EDGAR Data](https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data)

**robots.txt**
- RFC 9309 "Robots Exclusion Protocol (REP)", IETF Standards Track, September 2022: rules "MUST be accessible in a file named "/robots.txt""; "Crawlers MUST use case-insensitive matching to find the group that matches the product token"; the product token "SHOULD be a substring of the identification string that the crawler sends" (the User-Agent); "The parsing limit MUST be at least 500 kibibytes." — [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html)

**Idempotency / duplicate runs (from the scheduler side)**
- Vercel: "Design your operations to be idempotent and reconciliation-based so each run can safely reprocess outstanding work since the last successful run." "Use unique IDs to track which events you've already processed." — [Vercel: Managing Cron Jobs](https://vercel.com/docs/cron-jobs/manage-cron-jobs)

### Inferences
- Pattern per source: store `etag` and `last_modified` with the last snapshot; send `If-None-Match`/`If-Modified-Since`; on 304 record "unchanged" without a new snapshot (saves storage and makes history dedup trivial). On 200, write the raw body (gzipped) to R2/disk keyed by `source/YYYY/MM/DD/HHmm.ext`, then parse → zod-validate → normalised JSON → upsert.
- Rate limiting: a single `p-queue` with `concurrency: 4` and per-host `intervalCap` keeps well under SEC's 10 rps and is polite to small blogs; exponential backoff with jitter on 429/5xx plus a hard per-run timeout keeps the job inside a 300 s Vercel function or a GitHub Actions job.
- Because `p-queue` 10 is ESM-only and requires Node ≥22, the ingest script should be ESM (or use `bottleneck` 2.x which is CommonJS-friendly but unmaintained since 2023).
- `rss-parser` has not been published since 2023 and depends on `xml2js`; it still works, but `feedparser` (updated 2026-11) is the better-maintained choice for a long-lived project. Both are MIT.
- Keeping raw payloads lets you re-run parsers when a vendor changes their JSON shape (zod schema failures should *not* drop the raw payload; log the validation error and keep the raw file).
- robots.txt governs crawling of HTML pages; RSS feeds and documented JSON APIs are intended for automated fetching, but checking robots.txt before fetching any HTML page (e.g., pricing pages) is cheap with `robots-parser` and aligns with RFC 9309.

### Gaps
- The feedparser (Python) "HTTP ETag and Last-Modified" etiquette page returned 404 at the URL tried; the claim that some publishers ban non-conditional clients is therefore **UNVERIFIED** here (MDN covers the mechanism).
- npmjs.com package pages returned HTTP 403 to the fetcher; metadata was taken from the npm registry via `npm view` instead (authoritative, but weekly-download counts were not captured).

---

## Key Question 5: 3D globe in Next.js (react-globe.gl / three.js, client-only)

### Takeaway
`react-globe.gl` 2.38.0 (MIT) wraps `globe.gl`/three.js and must be loaded client-only with `next/dynamic(..., { ssr: false })` from inside a Client Component; the minified bundle is about 1.8 MB (≈509 KB gzip) so it should be code-split and lazy-loaded; ~300 points can be served as a single static GeoJSON/JSON file and passed to `pointsData`.

### Cited Findings
- `react-globe.gl` 2.38.0, MIT, ESM, deps `globe.gl ^2.46`, `react-kapsule ^2.5`, `prop-types 15`; `globe.gl` 2.46.2 depends on `three >=0.179 <1`, `three-globe ^2.45`; `three` 0.187.0, MIT. (npm registry, 2026-12-16) — [npm: react-globe.gl](https://www.npmjs.com/package/react-globe.gl), [npm: globe.gl](https://www.npmjs.com/package/globe.gl), [npm: three](https://www.npmjs.com/package/three)
- Bundlephobia for react-globe.gl@2.38.0: `"size": 1814493` bytes minified, `"gzip": 508709` bytes, `"dependencyCount": 3`. — [Bundlephobia API](https://bundlephobia.com/api/size?package=react-globe.gl@2.38.0)
- README: "React bindings for the globe.gl UI component"; "A React component to represent data visualization layers on a 3-dimensional globe in a spherical projection"; uses ThreeJS/WebGL. Points layer props: `pointsData` ("List of points to represent in the points map layer"), `pointLat`/`pointLng` (default `lat`/`lng`), `pointAltitude` (default 0.1), `pointColor`, `pointLabel` ("Supports plain text or HTML content"), `onPointClick`. Labels layer (`labelsData`, `labelText`, ...) and Arcs layer (`arcsData`, `arcStartLat`, ...). `globeImageUrl`: "URL of the image used in the material that wraps the globe... should follow an equirectangular projection"; without it "the globe is represented as a black sphere". `rendererConfig` passes options to the "ThreeJS WebGLRenderer". — [react-globe.gl README](https://github.com/vasturiano/react-globe.gl)
- Next.js: "`ssr: false` option is not supported in Server Components. You will see an error if you try to use it in Server Components." "To lazy load a Client Component and skip prerendering it, set the `ssr` option to `false`. Next.js then leaves the component's module out of the server render, which suits libraries that read `window` or `document` when imported" — e.g. `const ComponentC = dynamic(() => import('../components/C'), { ssr: false })` inside a `'use client'` file. "With `loading` or `ssr: false`, `next/dynamic` renders its own `<Suspense>` boundary". (lastUpdated 2026-12-04) — [Next.js: Lazy Loading](https://nextjs.org/docs/app/guides/lazy-loading)
- Static assets served from `public/` are the recommended place for large JSON rather than importing them into server functions (Vercel) and are "free and unlimited" on Cloudflare. — [Vercel: Functions Limits](https://vercel.com/docs/functions/limitations), [Cloudflare: Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)

### Inferences
- Implementation: `components/GlobeClient.tsx` (`'use client'`, imports `react-globe.gl`), loaded via `dynamic(() => import('./GlobeClient'), { ssr: false, loading: () => <Skeleton/> })` from another Client Component on the globe page. ~300 points × ~200 bytes ≈ 60 KB JSON, fetched from `/data/places.json` (static) and passed to `pointsData`; use `pointLabel` for HTML tooltips and `onPointClick` to open a side panel.
- Host the globe texture yourself in `/public` (equirectangular PNG/JPG) rather than hot-linking the three-globe example textures, to avoid third-party dependency and respect their hosting.
- The ~0.5 MB gzipped bundle is acceptable for a single-user tool but should be loaded only on the globe route; WebGL is required (three.js WebGLRenderer), so render a fallback list/table when `WebGL2RenderingContext` is unavailable.

### Gaps
- The three.js WebGL compatibility-check manual page returned 404 at the URL tried; browser WebGL support statistics were not fetched — **UNVERIFIED** beyond "uses ThreeJS/WebGL".
- Globe texture licensing (e.g., NASA Blue Marble) not researched here; confirm licence of whichever texture you ship.

---

## Key Question 6: Total monthly cost for candidate stacks and recommendation

### Takeaway
All three candidate stacks can run at $0/month in recurring fees (domain excluded). Recommended: **Stack A+ — Vercel Hobby for the dashboard, GitHub Actions `schedule` for ingestion, normalised JSON snapshots committed to the (public or private) repo, optional Cloudflare R2 for raw payload archives** — because it has no database to pause, no CPU-hour cap that can suspend the whole account, free history/rollback via Git, and the Next.js site can be fully static. Stack B (Vercel Schedules beta + Turso) is the best "everything inside Vercel" option if you want sub-daily refresh without GitHub; Stack C (home box + SQLite + Cloudflare Tunnel) is $0 in fees but costs hardware, electricity and your own uptime.

### Cited Findings (cost inputs; all from Q1-Q5 sources)
- Vercel Hobby: $0; non-commercial only ("You shall only use the Services under a Hobby plan for your personal or non-commercial use") — [Vercel ToS §4](https://vercel.com/legal/terms); Hobby includes 1M invocations, 4 CPU-hrs, 360 GB-hrs, 100 GB transfer, 100 deployments/day, 300 s max duration — [Hobby Plan](https://vercel.com/docs/plans/hobby), [Fair Use](https://vercel.com/docs/limits/fair-use-guidelines), [Functions Limits](https://vercel.com/docs/functions/limitations)
- GitHub Actions: free on public repos; $12/month included compute on Free (≈2,000 Linux 2-core minutes at $0.006/min) — [GitHub billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
- Turso Free $0 (5 GB, 500M reads, 10M writes/month); Developer $4.99/month — [Turso Pricing](https://turso.tech/pricing)
- Neon Free $0 (1 GB/project, 100 CU-hrs/project) — [Neon Pricing](https://neon.com/pricing)
- Cloudflare R2 Free 10 GB, free egress — [R2 pricing](https://developers.cloudflare.com/r2/pricing/); Backblaze B2 first 10 GB free — [B2 pricing](https://www.backblaze.com/cloud-storage/pricing)
- Cloudflare Tunnel: Zero Trust Free "$0 forever", 50 users — [Zero Trust plans](https://www.cloudflare.com/plans/zero-trust-services/); requires a domain on Cloudflare — [Create a remote tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/get-started/create-remote-tunnel/)
- Cloudflare Workers Paid $5/month minimum if the Free 10 ms CPU cap is insufficient — [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)

### Inferences — cost table (recurring fees only; domain name excluded)

| Stack | Components | Recurring $/month | Main risks |
|---|---|---|---|
| **A (recommended): Vercel Hobby + GitHub Actions cron + JSON-in-repo (+ optional R2 for raw)** | Next.js on Vercel Hobby (static/ISR pages); `.github/workflows/ingest.yml` on `schedule: cron: '17 * * * *'`; Node script writes `data/*.json`; `git-auto-commit-action` pushes; Vercel redeploys; raw payloads gzipped to R2 | **$0** (public repo) or $0 within $12 included compute (private repo: 24 runs/day × ~3 min × $0.006 ≈ $13/month would *exceed* the $12 allowance — so on a private repo keep hourly runs under ~2.5 min or use a public repo / 2-hourly cadence) | GitHub schedule delays/drops (tolerable); 60-day inactivity disable only on public repos (self-reset by data commits); repo growth (keep normalised data only; archive raw to R2); 24 Vercel builds/day consume Hobby build concurrency (1 at a time, 45-min cap) |
| **B: Vercel Hobby + Vercel Schedules (beta) + Turso Free** | Next.js on Vercel; `vercel.json` schedule every hour (`0 * * * *`, allowed on Hobby since ≥15 min) hitting a private function; function fetches sources (≤300 s), writes to Turso via `@libsql/client`, calls `revalidateTag`; raw payloads to R2 | **$0**; upgrade paths: Turso Developer $4.99 | Schedules is beta ("limits may change"); 5,000 runs/month cap (744 used); Hobby Active-CPU 4 h/month shared with page rendering — exceeding pauses *all* deployments for 30 days; 300 s hard cap means fan-out across several schedules for 30 sources; no retries |
| **C: Self-hosted Node + SQLite (better-sqlite3) on a home box + Cloudflare Tunnel** | `next start` + in-process `croner`/`node-cron` ingest (or systemd timer); SQLite file + raw payload directory on disk; Cloudflare Tunnel publishes `https://terminal.yourdomain` | **$0** in service fees (+ electricity and hardware; **UNVERIFIED** amounts); needs a domain on Cloudflare (~$10/yr typical, not verified here) | You own uptime, backups, OS patches and Node ≥22 for better-sqlite3 13; home ISP outages; Next.js recommends a reverse proxy in front of `next start`; no vendor "pause" risk and no function time limits |

- Why A over B: Git gives free versioned history and diffs, zero database to pause or exceed, and the dashboard can be entirely static (no runtime function usage, so the Hobby CPU/memory caps are irrelevant). The ingest runs on GitHub's 6-hour job limit rather than Vercel's 300 s, so one simple sequential script handles all 30 sources. B's advantages (15-min cadence, no redeploy per update) matter little for a personal terminal refreshed hourly/daily.
- Why not C by default: cost is not the issue (it is $0 in fees); operational burden and ISP/home-power reliability are. C is the right choice if you already run a home server/NAS.
- Hybrid worth noting: A for daily sources + a second GitHub workflow at `*/30 * * * *` for the news feeds only, writing to a small `news.json`; keeps hourly builds cheap because Next.js only needs to re-render the news route.
- All stacks: keep raw payloads out of Git (R2/B2 10 GB free, or local disk in C); keep normalised snapshots small (<10 KB per source per run) to stay well under GitHub's 1 GB guidance for years.

### Gaps
- Exact GitHub Actions minutes per ingest run depend on implementation; the $12 allowance arithmetic above assumes 3 min/run — measure before committing to hourly on a private repo.
- Vercel Hobby monthly build-minute quota: not found on fetched pages (**UNVERIFIED**); only per-build (45 min) and per-day (100) limits are documented.
- Home-box electricity/hardware costs and domain registration fees were not researched (**UNVERIFIED**).
- Vercel Schedules beta pricing after GA is unknown; the fetched Limits page explicitly says limits may change.
