# Independent AI Benchmarks and Historical Performance: Data Source Catalogue

Research date: 2026-12-16. Scope: leaderboards, scores-over-time, evaluation suites, and speed/latency benchmarks suitable for a private single-user Next.js terminal. Every endpoint below was fetched or called during research unless marked UNVERIFIED. Classification: OFFICIAL (run/published by the benchmark owner), COMMUNITY (open contributions), AGGREGATOR (re-publishes others' scores).

## Key Question 1: LMArena (formerly LMSYS Chatbot Arena): public API, downloadable leaderboard dataset, licence, ToS

### Takeaway
There is no public REST API, and the arena.ai Terms of Use (updated 2026-12-10) expressly prohibit programmatic access and scraping of the website. However, LMArena itself publishes an OFFICIAL, CC-BY-4.0, daily-updated Hugging Face dataset `lmarena-ai/leaderboard-dataset` containing full historical snapshots of every arena leaderboard, which is the sanctioned machine-readable route and already provides time series.

### Cited Findings
- `lmarena-ai/leaderboard-dataset` is described as "Historical snapshots of the Arena leaderboard", parquet, ~2.88M rows / 145 MB, licence field `cc-by-4.0` — [HF dataset card](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)
- HF API metadata confirmed `license= cc-by-4.0`, `lastModified= 2026-12-16T04:05:58Z`, `gated= False` (called `https://huggingface.co/api/datasets/lmarena-ai/leaderboard-dataset` during research) — [HF API](https://huggingface.co/api/datasets/lmarena-ai/leaderboard-dataset)
- Subsets (configs) observed in the viewer: `text`, `text_style_control`, `text_factuality`, `vision`, `vision_style_control`, `search`, `search_style_control`, `search_factuality`, `document`, `document_style_control`, `webdev`, `text_to_image`, `image_edit`, `text_to_video`, `image_to_video`, `video_edit`, `agent` plus agent sub-signals (`agent_bash_recovery_steps`, `agent_bash_reliability`, `agent_praise_complaint`, `agent_steerability`, `agent_task_outcome`, `agent_task_outcome_explicit`, `agent_tool_efficiency`, `agent_tool_hallucination`, `agent_capability`). Splits: `full` (all historical leaderboards) and `latest` — [HF dataset card](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset); confirmed via [datasets-server /splits](https://datasets-server.huggingface.co/splits?dataset=lmarena-ai/leaderboard-dataset)
- Live call to `https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=text&split=latest&offset=0&length=2` (no auth) returned features: `model_name` (string), `organization`, `license`, `rating` (float64), `rating_lower`, `rating_upper`, `variance`, `vote_count`, `rank`, `category` (e.g. "overall"), `leaderboard_publish_date` (string "2026-12-15"); `num_rows_total: 11389` for text/latest — [datasets-server rows](https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=text&split=latest&offset=0&length=2)
- Agent Arena subsets use a different schema: `model_name, organization, license, score, score_ci_lower, score_ci_upper, observation_count, session_count, rank, category, leaderboard_publish_date` — [HF dataset card](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)
- Direct parquet URLs are exposed, e.g. `https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset/resolve/refs%2Fconvert%2Fparquet/agent/full/0000.parquet` — [datasets-server /parquet](https://datasets-server.huggingface.co/parquet?dataset=lmarena-ai/leaderboard-dataset)
- Methodology changes affecting comparability across time: Elo to Bradley-Terry (2024-01-09); style control default (2025-05-16); frequency re-weighting (2025-07-23); Agent Arena from 2026-06-04; agent bash signal change (2026-10-12) — [HF dataset card](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)
- An open HF discussion is titled "Text leaderboard dataset appears to be out of sync since November 22, 2026" — [HF org page](https://huggingface.co/lmarena-ai)
- ToS (Last Updated 2026-12-10), Section 5 "User Conduct and Certain Restrictions" prohibits: "(vi) access the Services through programmatic or automated means or automatically query the Services" and "(vii) ... spiders, robots, scrapers, crawlers, avatars, data mining tools, or the like ... 'scrape', extract, or download data, including AI Service names, identifiers, or versions"; Section 1 limits use to "personal or internal business use"; Section 5(i) prohibits "reproduce, mirror, distribute, host, otherwise commercially exploit ... the Service, the Output" — [arena.ai Terms of Use](https://help.arena.ai/articles/5629909088-terms-of-use) (reached via redirects from lmarena.ai/terms-of-use)
- Arena-Hard-Auto: dataset `lmarena-ai/arena-hard-auto` is `apache-2.0`, last modified 2025-05-01 (stale) — [HF API](https://huggingface.co/api/datasets/lmarena-ai/arena-hard-auto); the GitHub repo `lmarena/arena-hard-auto` returned "Moved Permanently" from the GitHub API — [GitHub API](https://api.github.com/repos/lmarena/arena-hard-auto)
- Other OFFICIAL LMArena datasets on HF: `arena-human-preference-140k`, `arena-expert-5k`, `search-arena-24k`, `arena-webdev-preferences`, `arena-webdev-correctness` — [HF org page](https://huggingface.co/lmarena-ai)

### Inferences
- Integration: never scrape arena.ai; pull `lmarena-ai/leaderboard-dataset` (CC-BY-4.0) either via datasets-server `/rows` (100 rows/page, paginate `offset`) or by downloading the parquet files from the `/parquet` endpoint and parsing with a Node parquet reader. The `full` split means you do not need to snapshot yourself for history; `leaderboard_publish_date` is the time axis.
- Refresh daily (dataset `lastModified` changes roughly daily; the 2026-12-15 publish date appeared in the 2026-12-16 fetch). Attribute "LMArena, CC BY 4.0" in the UI.
- The card's schema and the viewer's column names differed (`index_score`/`session_count` vs `rating`/`vote_count`), so read `features` from the API response rather than hard-coding columns.

### Gaps
- No HF-documented rate limit specific to `datasets-server.huggingface.co` was found (the Hub rate-limit page covers huggingface.co API/resolvers/pages, see Key Question 4).
- The "out of sync since November 22, 2026" discussion could not be resolved (open at time of research); verify freshness per subset at ingest time.

## Key Question 2: Artificial Analysis: public API, auth, free tier, rate limits, attribution, fields

### Takeaway
Artificial Analysis has an OFFICIAL, documented free Data API (`https://artificialanalysis.ai/api/v2`) requiring an `x-api-key`; the free tier is 100 requests per fixed 24-hour window, requires visible attribution, and exposes intelligence indices, per-benchmark scores, pricing and (reduced) performance fields on `/language/models/free`. Full fields, per-provider performance and historical performance series are Pro/Commercial only.

### Cited Findings
- Base URL `https://artificialanalysis.ai/api/v2`; MCP server `https://mcp.artificialanalysis.ai/mcp`; all GET; auth header `x-api-key: YOUR_API_KEY`; keys belong to organisations — [AA Data API docs](https://artificialanalysis.ai/data-api/docs)
- Quotas: "fixed 24-hour window that starts with the first request"; Free 100 requests/window (200 signed-in MCP tool calls), Pro 500, Commercial custom; headers `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `X-AA-Tier`, `Retry-After` on 429 — [AA Data API docs](https://artificialanalysis.ai/data-api/docs)
- Endpoints and tiers: `GET /language/models/free` (Free, any key); `GET /language/models` (Pro+); `GET /language/models/{id_or_slug}` (Pro/Commercial; Free gets 403); `GET /language/models/{id_or_slug}/performance` (Commercial; params `window` 7d/30d/90d, `interval` daily/weekly/monthly); `GET /language/providers[...]` (Commercial); `GET /language/decision`, `GET /language/agents/coding` (Pro+); `GET /media/text-to-image/models/free`, `/media/image-editing/models/free`, `/media/text-to-video/models/free` (Free) — [AA API reference](https://artificialanalysis.ai/data-api/docs/reference); 35 endpoints total — [AA Data API docs](https://artificialanalysis.ai/data-api/docs)
- `/language/models` response: top-level `tier`, `intelligence_index_version`, `intelligence_index_evaluations`, `pagination{page,page_size,total_pages,has_more}`, `data[]`; each item: `id, name, slug, release_date, model_creator{id,name,color,country}`, `reasoning_model` (Pro), `evaluations{artificial_analysis_intelligence_index, artificial_analysis_coding_index, artificial_analysis_agentic_index, hle, gpqa_diamond, terminalbench_v4_1, aa_omniscience_index, artificial_analysis_cyber_index, ... six capability indexes}`, `artificial_analysis_intelligence_index_cost{total_cost, cost_per_task{...}}`, `pricing{price_1m_input_tokens, price_1m_output_tokens, price_1m_cache_hit_tokens, price_1m_cache_write_tokens, price_1m_blended_3_to_1 (Pro), price_1m_blended_7_to_2_to_1 (Pro)}`, `performance{}` (deprecated, null from 2026-12-10), `performance_v3{mean_output_tokens_per_second, time_per_task_seconds, mean_time_to_first_token_seconds, mean_time_to_first_answer_token_seconds, workloads{1k,10k,100k,multi_turn}, bucket_date}`, `context_window_tokens` (Pro), `parameters{total,active}` (Pro), `modalities{}` (Pro), `licensing{is_open_weights}` (Pro), `huggingface_url`, `openrouter_api_id` (Pro) — [AA API reference](https://artificialanalysis.ai/data-api/docs/reference)
- Conventions: snake_case; ISO 8601 dates; nulls mean "not measured" never zero; `artificial_analysis_coding_index` and `artificial_analysis_agentic_index` currently "always null" — [AA Data API docs](https://artificialanalysis.ai/data-api/docs)
- Attribution: "Use of the API requires attribution across all tiers" ... "credit Artificial Analysis as the source" ... "A visible byline or footer link is sufficient"; also "Attribution is required for all use of our free API. Please provide attribution to https://artificialanalysis.ai/" — [AA Data API docs](https://artificialanalysis.ai/data-api/docs); [AA documentation](https://artificialanalysis.ai/documentation)
- Use is "also subject to our Terms of Use and Data Platform Terms"; redistribution rights require contacting AA — [AA Data API docs](https://artificialanalysis.ai/data-api/docs); Terms PDF at https://artificialanalysis.ai/docs/legal/Terms-of-Use.pdf and Data Platform Terms at https://artificialanalysiscdn.com/legal/ProDataPlatformTerms.pdf
- Third-party confirmation that AA runs evaluations itself: llmleaderboard.com labels its GPQA Diamond feed "independent AA evaluation" — [llmleaderboard.com API](https://llmleaderboard.com/api/benchmarks/highlights?type=all)

### Inferences
- OFFICIAL, independently-run source. For a single user, the free tier (100 calls/24h) is ample: one call to `/language/models/free` every 6 to 24 hours plus media endpoints weekly. Store each response with a timestamp to build your own history, because the time-series `/performance` endpoint is Commercial-only.
- Expect the free response to omit Pro-marked fields (`context_window_tokens`, `parameters`, blended prices, etc.); design the schema with nullable columns.

### Gaps
- The Terms-of-Use PDF text could not be extracted (binary PDF, no PDF parser available), so clauses on website scraping and redistribution are UNVERIFIED beyond the docs-page summary.
- The exact field subset returned by `/language/models/free` (vs the Pro `/language/models`) was not observed because no API key was used during research.

## Key Question 3: Epoch AI Benchmarking Hub: download URLs, fields, licence, cadence

### Takeaway
Epoch AI's Benchmarking Hub is OFFICIAL, CC-BY-4.0, and offers a single ZIP of per-benchmark CSVs at `https://epoch.ai/data/benchmark_data.zip` (verified: 37 CSVs, 2.4 MB, dated the day of research); Epoch runs some benchmarks itself (GPQA Diamond, SWE-bench Verified, FrontierMath, etc.) and mirrors others from external leaderboards, each row carrying a model release date, enabling capability-over-time charts.

### Cited Findings
- 102 benchmarks and 443 models tracked; Epoch-administered benchmarks include GPQA Diamond, MATH Level 5, Mock AIME 2024-2025, FrontierMath, SWE-bench Verified; external data "collected from external sources", typically official leaderboards — [Epoch AI Benchmarking Dashboard](https://epoch.ai/data/ai-benchmarking-dashboard)
- Licence (verbatim from README.md inside the ZIP and the website): "Epoch AI's data is free to use, distribute, and reproduce provided the source and authors are credited under the Creative Commons Attribution license" (CC BY 4.0); "Benchmark questions and answers are the property of their respective creators"; "This hub also includes data sourced from external projects, which retains its original licensing"; "Users are responsible for complying with the license terms of the specific data they use" — [Epoch: Use this data](https://epoch.ai/benchmarks/use-this-data)
- Citation format: Epoch AI, 'Capabilities & benchmarking'. Published online at epoch.ai. Retrieved from 'https://epoch.ai/benchmarks' — [Epoch: Use this data](https://epoch.ai/benchmarks/use-this-data)
- ZIP contents (downloaded 2026-12-16, 2,432,613 bytes): `README.md`, `gpqa_diamond.csv`, `math_level_5.csv`, `swe_bench_verified.csv`, `otis_mock_aime_2024_2025.csv`, `frontiermath.csv`, `frontiermath_tier_4.csv`, `frontiermath_tiers_1_3_v2.csv`, `frontiermath_tier_4_v2.csv`, `ebr_bench.csv`, `simpleqa_verified.csv`, `chess_puzzles.csv`, `mystery_game_puzzles.csv`, `mirrorcode.csv`, `frontiermath_erdos.csv`, `furniture_assembly.csv`, `spireclimb*.csv`, plus external mirrors: `aider_polyglot_external.csv`, `balrog_external.csv`, `weirdml_external.csv`, `weirdml_v3_external.csv`, `vpct_external.csv`, `fictionlivebench_external.csv`, `geobench_external.csv`, `simplebench_external.csv`, `gdpval_external.csv`, `gdp_pdf_external.csv`, `metr_time_horizons_external.csv`, `deepresearchbench_external.csv`, `terminalbench_external.csv`, `frontierswe_external.csv`, `frontiercode_external.csv`, `cursorbench_external.csv`, `scicode_external.csv`, `osworld_2_external.csv` — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip)
- Epoch-run CSV columns (e.g. `gpqa_diamond.csv`, `swe_bench_verified.csv`): `Model version, mean_score, Best score (across scorers), Release date, Organization, Country, Training compute (FLOP), Training compute notes, stderr, Log viewer, Logs, Started at, id`; example row: `gpt-6.3-astra_max,0.9652...,0.9652...,2026-12-11,OpenAI,United States of America,,,0.01246...,,,2026-12-11T23:07:16.000Z,gvdQyWPUD5FSEbqUcERZfi` — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip)
- External CSV columns (e.g. `aider_polyglot_external.csv`): `Model version, Percent correct, Release date, Organization, Country, Training compute (FLOP), Training compute notes, Percent using correct edit format, Edit format, Cost, Source, Source link, Notes, Time per case (seconds), Date of evaluation, id` — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip)
- Inspect `.eval` logs are public on S3, e.g. `https://epoch-benchmarks-production-public.s3.us-east-2.amazonaws.com/inspect_ai_logs/<id>.eval` with viewer at `logs.epoch.ai` — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip)
- Page shows "Updated Dec. 16, 2026"; no fixed schedule stated — [Epoch AI Benchmarking Dashboard](https://epoch.ai/data/ai-benchmarking-dashboard)
- Python client `pip install epochai` (MIT) uses the Airtable API and requires `AIRTABLE_BASE_ID` (a copy of Epoch's base: "Airtable doesn't allow public API access, so you'll have to make a copy of the base") and `AIRTABLE_PERSONAL_ACCESS_TOKEN`; classes `MLModel, Task, Score, Organization, BenchmarkRun` — [epochai-python](https://github.com/epoch-research/epochai-python)
- Epoch also publishes the Epoch Capabilities Index (ECI) and benchmarks MirrorCode, FrontierMath: Open Problems, Earthborne Rangers — [Epoch AI Benchmarking Dashboard](https://epoch.ai/data/ai-benchmarking-dashboard)

### Inferences
- Simplest integration: a daily cron that downloads the ZIP (2.4 MB), unzips in memory, parses CSVs, upserts by `id`. The `Release date` column plus `Started at`/`Date of evaluation` give two time axes (model release vs evaluation date) for frontier-over-time charts without self-snapshotting.
- Epoch-run files are independent; `*_external.csv` files inherit the upstream licence (e.g. Aider Apache-2.0, LiveBench CC-BY-4.0) so attribute both Epoch and the upstream `Source`.
- Skip the Airtable client: it needs your own Airtable copy and token; the ZIP is sufficient.

### Gaps
- No ETag/Last-Modified behaviour of the ZIP was tested; use conditional requests if supported.
- Column semantics for `Best score (across scorers)` vs `mean_score` are not documented in the ZIP README.

## Key Question 4: Hugging Face leaderboards (Open LLM Leaderboard, Open ASR, others) and the datasets-server API

### Takeaway
The Open LLM Leaderboard is archived (v1 in June 2024; v2 is listed under OpenEvals' "archived projects" with its `contents` dataset last modified 2025-03-20), so it is historical-only. The Open ASR Leaderboard is active (version 1.19.1 dated 15-12-2026) and reads results from the dataset `hf-audio/open-asr-leaderboard-results`. Any public HF dataset can be read without auth via `https://datasets-server.huggingface.co/rows|splits|parquet|first-rows|search|filter|size`, 100 rows per call; Hub rate limits are 500 API / 3,000 resolver requests per 5 minutes anonymous, 1,000 / 5,000 with a free token.

### Cited Findings
- Open LLM Leaderboard v1: "In June 2024, we archived it, and it was replaced by a newer version"; results at `https://huggingface.co/datasets/open-llm-leaderboard-old/results` and requests at `.../open-llm-leaderboard-old/requests`; evaluated via EleutherAI lm-evaluation-harness on ARC, HellaSwag, MMLU, TruthfulQA, Winogrande, GSM8k — [HF Leaderboards docs: archive](https://huggingface.co/docs/leaderboards/open_llm_leaderboard/archive)
- OpenEvals org lists the Open LLM Leaderboard under "Our archived projects" (evaluated models since 2023); active projects: Local LLM Leaderboard, Find a Leaderboard, Benchmark Finder, Evaluation Guidebook, lighteval, Evals on the Hub — [OpenEvals org](https://huggingface.co/OpenEvals)
- The Space page itself shows "Running on CPU Upgrade" with no archival notice — [Open LLM Leaderboard Space](https://huggingface.co/spaces/open-llm-leaderboard/open_llm_leaderboard)
- v2 results dataset `open-llm-leaderboard/contents`: single `train` split, 4.58k rows; columns `eval_name, fullname, Model, Model sha, Base Model, Type, Architecture, Precision, Weight type, T, #Params (B), Hub License, Hub ❤️, Available on the hub, MoE, Flagged, Chat Template, Merged, Official Providers, Generation, Average ⬆️, IFEval (raw+normalised), BBH, MATH Lvl 5, GPQA, MUSR, MMLU-PRO, CO₂ cost (kg), Upload To Hub Date, Submission Date` — [contents dataset](https://huggingface.co/datasets/open-llm-leaderboard/contents); HF API: `license= None`, `lastModified= 2025-03-20T12:17:27Z` — [HF API](https://huggingface.co/api/datasets/open-llm-leaderboard/contents)
- Open ASR Leaderboard: GitHub `huggingface/open_asr_leaderboard` is Apache-2.0; metrics WER (CER for Mandarin), RTFx, CTEM for VoiceCodeBench; English short-form, long-form, multilingual sets run on HF Jobs (H200), private sets evaluated by maintainers after submission; "as of 26 November 2026" — [open_asr_leaderboard repo](https://github.com/huggingface/open_asr_leaderboard); GitHub API `spdx_id: Apache-2.0`, pushed 2026-12-15 — [GitHub API](https://api.github.com/repos/huggingface/open_asr_leaderboard)
- Open ASR Space `init.py` defines a `VERSIONS` registry (latest key "15-12-2026", `version: '1.19.1'`) whose `english_short` source is `{'repo': 'hf-audio/open-asr-leaderboard-results', ...}`; default datasets include AMI-Cleaned, Earnings22-Cleaned-AA-chunked, Gigaspeech-Cleaned, SPGISpeech, URGENT24, Voice Arena Monsoon, Voxpopuli-AA-Cleaned, Private (scripted), Private (conversational) — [init.py](https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/raw/main/init.py)
- Datasets-server `/rows` params: `dataset, config, split, offset, length (maximum: 100)`; response keys `features[]{feature_idx,name,type}`, `rows[]{row_idx,row,truncated_cells}`, `num_rows_total`, `num_rows_per_page`, `partial`; only datasets with parquet exports supported; token via `Authorization: Bearer` optional for public datasets — [HF dataset-viewer docs: rows](https://huggingface.co/docs/dataset-viewer/rows.md)
- Other datasets-server capabilities: splits, size, parquet file list, search, filter, statistics; OpenAPI at `https://datasets-server.huggingface.co/openapi.json` — [HF dataset-viewer docs](https://huggingface.co/docs/dataset-viewer/index)
- Hub rate limits (as of Sept 2025), per 5-minute fixed window: Anonymous (per IP) 500 API / 3,000 Resolvers / 100 Pages; Free user 1,000 / 5,000 / 200; PRO 2,500 / 12,000 / 400; headers `RateLimit` and `RateLimit-Policy`; 429 on exceed; "make sure you always pass a HF_TOKEN" — [HF Hub rate limits](https://huggingface.co/docs/hub/rate-limits)
- MMLU-Pro: dataset `TIGER-Lab/MMLU-Pro` licence `mit`, lastModified 2026-05-02 — [HF API](https://huggingface.co/api/datasets/TIGER-Lab/MMLU-Pro); the leaderboard Space `TIGER-Lab/MMLU-Pro` has `src/leaderboard`, `src/populate.py`, `src/envs.py` with template placeholders (`OWNER = "demo-leaderboard-backend"`) — [envs.py](https://huggingface.co/spaces/TIGER-Lab/MMLU-Pro/raw/main/src/envs.py)
- Humanity's Last Exam questions: `cais/hle` licence `mit`, `gated= auto`, lastModified 2026-01-20 — [HF API](https://huggingface.co/api/datasets/cais/hle)

### Inferences
- Use the datasets-server for any HF-hosted leaderboard (LMArena, Open ASR results, archived Open LLM `contents`); for a single user the anonymous 500 API requests / 5 min is far above need, but add a free `HF_TOKEN` to double it and get standard `RateLimit` headers.
- Treat Open LLM Leaderboard as a frozen historical dataset (open-weights models, 2023 to early 2025). It is COMMUNITY-submitted but independently run by HF.
- Open ASR is OFFICIAL/independently-run for the public sets; refresh weekly (version bumps roughly monthly).

### Gaps
- Explicit datasets-server (not Hub) rate limits are not documented; UNVERIFIED whether they share the Hub "API" bucket.
- The `hf-audio/open-asr-leaderboard-results` dataset card/columns were not fetched; column names UNVERIFIED.
- The MMLU-Pro Space's actual results repo could not be determined from `envs.py` (template values), so its data location is UNVERIFIED; MMLU-Pro scores are also carried by Artificial Analysis and Open LLM `contents`.

## Key Question 5: Other leaderboards: machine-readable files and licences (SEAL, Vals, LiveBench, SWE-bench, Aider, ARC Prize, HLE, Terminal-Bench, tau-bench, HELM, Vellum/llmleaderboard.com, OpenCompass, Papers With Code, simple-evals)

### Takeaway
Several leaderboards publish raw machine-readable files in public GitHub repos (SWE-bench `data/leaderboards.json` CC-BY-NC-4.0; Aider `polyglot_leaderboard.yml` Apache-2.0; Terminal-Bench `leaderboard/submissions/*.json` Apache-2.0; HELM JSON on a public GCS bucket Apache-2.0) or as CC-BY data (LiveBench results), while Scale SEAL, Vals, ARC Prize, tau-bench and OpenCompass expose only web UIs with restrictive or unstated terms (ARC Prize's ToS bans scraping). Papers With Code shut down in July 2025, and HELM entered maintenance mode on 2026-06-01.

### Cited Findings

#### SWE-bench (OFFICIAL site, COMMUNITY/self-reported submissions with team spot-checks)
- Website data lives in `SWE-bench/swe-bench.github.io` at `data/leaderboards.json`, fetched raw during research from `https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json` (4.09 MB): top key `leaderboards[]` with `name` in {Multilingual, Test, Verified, Lite, Multimodal}; each `results[]` has keys `agent, agent_org, checked, cost, date, folder, instance_calls, instance_cost, logo, logs, mini-swe-agent_version, model_display, model_org, model_release_date, name, os_model, os_system, per_instance_details{<instance_id>{api_calls,cost,resolved}}, reasoning_effort, resolved, site, tags, trajs, trajs_docent, warning`; counts observed: Verified 180 entries (66 `checked`), Lite 84 (27), Test 24 (13), Multimodal 22 (21), Multilingual 13 (12) — [leaderboards.json](https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json); repo README documents `data/leaderboards.json # Leaderboard data` — [swe-bench.github.io](https://github.com/SWE-bench/swe-bench.github.io)
- Licence of `swe-bench.github.io`: file begins "Attribution-NonCommercial 4.0 International" (CC BY-NC 4.0) — [LICENSE](https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/LICENSE)
- Submissions in `SWE-bench/experiments` are self-reported ("Submitters run evaluations themselves and publish their own artifacts"); the verified checkmark means "the SWE-bench team runs the model on a random subset of SWE-bench to check the results"; per-submission folders `evaluation/{lite,verified,multimodal,multilingual,test}/<date>_<model>/` with `metadata.yaml`, `README.md`, `results/` — [SWE-bench/experiments](https://github.com/SWE-bench/experiments); GitHub API returned no `spdx_id` (no licence file detected) — [GitHub API](https://api.github.com/repos/SWE-bench/experiments)

#### Aider polyglot leaderboard (OFFICIAL, run by Aider maintainer)
- Raw YAML at `aider/website/_data/polyglot_leaderboard.yml`; per-entry fields: `dirname, model, date, versions, command, commit_hash, test_cases, total_tests, edit_format, editor_model, editor_edit_format, pass_rate_1, pass_rate_2, pass_num_1, pass_num_2, percent_cases_well_formed, error_outputs, num_malformed_responses, num_with_malformed_responses, user_asks, lazy_comments, syntax_errors, indentation_errors, exhausted_context_windows, test_timeouts, seconds_per_case, total_cost`; example `dirname: 2025-02-25-20-23-07--gemini-pro ... pass_rate_2: 35.6 ... total_cost: 0.0000` — [polyglot_leaderboard.yml](https://github.com/Aider-AI/aider/blob/main/aider/website/_data/polyglot_leaderboard.yml)
- Repo licence: Apache License, Version 2.0 — [LICENSE.txt](https://github.com/Aider-AI/aider/blob/main/LICENSE.txt); GitHub API `spdx_id: Apache-2.0`, last push 2026-05-22 (seven months before research date) — [GitHub API](https://api.github.com/repos/Aider-AI/aider)
- Epoch mirrors this leaderboard as `aider_polyglot_external.csv` — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip)

#### LiveBench (OFFICIAL, independently run)
- "We run every model on the board ourselves, on the private task set"; code Apache-2.0; "Published leaderboard results (scores and release files) are under CC BY 4.0"; local run outputs `runs/<suite>/<label>/manifest.json, results.jsonl, eval.json` — [LiveBench repo](https://github.com/LiveBench/LiveBench)
- Changelog entries: 2024-06-12 launch through 2026-01-08, then 2026-12-01 "LiveBench 2.0"; planned monthly question releases but actual cadence irregular; 2.0 entry says scored task sets are private and will not be released — [changelog.md](https://github.com/LiveBench/LiveBench/blob/main/changelog.md)
- HF org `livebench` has v1 datasets (`model_judgment`, `model_answer`, `coding`, `math`, ... last updated Apr 2025; `livebench/model_judgment` has no licence field) — [HF livebench org](https://huggingface.co/livebench); [HF API](https://huggingface.co/api/datasets/livebench/model_judgment)
- The livebench.ai homepage HTML referenced only `./manifest.json` (a web-app manifest), no data file URL found — [livebench.ai](https://livebench.ai/)

#### Terminal-Bench (OFFICIAL, maintainer-run)
- Repo `harbor-framework/terminal-bench` Apache-2.0, pushed 2026-12-16 — [GitHub API](https://api.github.com/repos/harbor-framework/terminal-bench); leaderboard site shows Terminal-Bench 4.1 with columns Rank, Model, Agent, Resolution Rate (95% CI whiskers), Cost, Tokens — [tbench.ai leaderboard](https://www.tbench.ai/leaderboard)
- `leaderboard/` directory contains `leaderboard.yaml`, `submissions/`, `runs/`, `SUBMIT.md`; `leaderboard.yaml` defines Harbor Hub leaderboard `package: terminal-bench/terminal-bench`, `name: 4-0-0`, `metadata_schema` requiring `agent_display, model_display, agent_org, model_org, display_date, date, reasoning_effort` — [leaderboard.yaml](https://raw.githubusercontent.com/harbor-framework/terminal-bench/main/leaderboard/leaderboard.yaml); submission files such as `leaderboard/submissions/2026-08-26-anthropic-claude-fable-5-max-claude-code.json` — [GitHub API contents](https://api.github.com/repos/harbor-framework/terminal-bench/contents/leaderboard/submissions)
- "Community submissions are currently closed. Only submissions run by the maintainers will be added to the leaderboard at this time"; submissions must cover every task with at least 5 trials, trials uploaded to Harbor Hub and publicly readable — [SUBMIT.md](https://raw.githubusercontent.com/harbor-framework/terminal-bench/main/leaderboard/SUBMIT.md)
- Task list hosted at `https://hub.harborframework.com/datasets/terminal-bench/terminal-bench/5?tab=tasks` — [tbench.ai leaderboard](https://www.tbench.ai/leaderboard)

#### HELM (OFFICIAL, Stanford CRFM; maintenance mode)
- "HELM entered maintenance mode on June 1, 2026": "no new features will be added to HELM", "no new evaluations will be added to the HELM leaderboards", but leaderboards "will continue to be available" — [HELM maintenance mode](https://crfm-helm.readthedocs.io/en/latest/maintenance_mode/)
- Raw results in public GCS bucket `crfm-helm-public` ("public, unauthenticated access"); layout `gs://crfm-helm-public/<project>/benchmark_output/releases/<RELEASE_VERSION>/summary.json` whose `suites` array lists run suites under `.../benchmark_output/runs/<SUITE_VERSION>`; projects: `capabilities, safety, air-bench, lite, mmlu, classic, heim, instruct, medhelm, torr, vhelm, audio, image2struct` — [HELM: Downloading raw results](https://crfm-helm.readthedocs.io/en/latest/downloading_raw_results/)
- Verified via HTTPS JSON API: `https://storage.googleapis.com/storage/v1/b/crfm-helm-public/o?prefix=lite/benchmark_output/releases/&delimiter=/` lists v1.0.0 through v1.13.0; `https://storage.googleapis.com/crfm-helm-public/lite/benchmark_output/releases/v1.13.0/summary.json` returns `{"release":"v1.13.0","suites":[...],"date":"2025-01-10"}`; the release folder holds `costs.json, groups.json, groups_metadata.json, run_specs.json, runs.json, runs_to_run_suites.json, schema.json, summary.json` — [GCS listing](https://storage.googleapis.com/storage/v1/b/crfm-helm-public/o?prefix=lite/benchmark_output/releases/v1.13.0/&delimiter=/)
- Leaderboards: Capabilities, Safety, VHELM, Classic, HEIM, ToRR, MedHELM, Audio at `https://crfm.stanford.edu/helm/<project>/latest/` — [HELM docs](https://crfm-helm.readthedocs.io/en/latest/); code licence Apache-2.0 — [GitHub API](https://api.github.com/repos/stanford-crfm/helm)

#### Scale AI SEAL / Scale Labs leaderboards (OFFICIAL, Scale-run; web only)
- `scale.com/leaderboard` 308-redirects to `https://labs.scale.com/leaderboard`; 16 benchmarks listed (AI4Sci-Bench, Humanity's Last Exam (Diamond), SWE-Bench Pro V2, MCP Atlas, Remote Labor Index, MultiChallenge, Fortress, ...); entries show rank, model, score with confidence interval (e.g. 79.67±4.17); "We conduct high-complexity evaluations"; private datasets "to prevent overfitting"; no CSV/JSON/API mentioned; footer "Copyright 2026 Scale Inc. All rights reserved" — [Scale Labs leaderboard](https://labs.scale.com/leaderboard)
- Scale Terms (Last Updated August 25, 2021): licence is "non-exclusive, non-transferable, non-sublicensable, revocable"; "Scale owns all right, title, and interest in and to the Sites"; no explicit scraping clause found — [Scale Terms](https://scale.com/legal/terms)

#### Vals AI (OFFICIAL, Vals-run; web only)
- "We run all of our own evaluations and create many of our benchmarks in-house"; indexes at `/benchmarks/vals_index`, `/benchmarks/finance_index`, `/benchmarks/legal_index`, `/benchmarks/inference_provider` (rerun "every two weeks"), etc.; no public API or download mentioned — [vals.ai](https://www.vals.ai/)
- Methodology: "every model ourselves under the same harness and settings"; test sets private; no reuse/attribution terms, only "All rights reserved" — [Vals methodology](https://www.vals.ai/methodology)

#### ARC Prize (OFFICIAL, ARC Prize-run on Semi-Private set; web only)
- Leaderboard table (130 models) with AI System/Effort, Date, ARC-AGI-1, ARC-AGI-2, ARC-AGI-3 (Standard and Provider adapter), Score, Cost per task; "Download Table (CSV)" and "Copy Table" buttons in the UI; no API — [ARC Prize leaderboard](https://arcprize.org/leaderboard)
- Verified leaderboard: ARC Prize team runs evaluations using the open-source ARC-AGI Benchmarking repo on the Semi-Private set via APIs under zero-data-retention; costs at retail pricing capped at $10,000/run; results for unreleased models published within 30 days of release; Community leaderboard is self-reported with light review — [ARC Prize policy](https://arcprize.org/policy)
- Terms (Last updated June 03, 2024): "you will not access the Services through automated or non-human means, whether through a bot, script or otherwise"; prohibits "any data mining, robots, or similar data gathering and extraction tools"; content for "personal, non-commercial use or internal business purpose only"; "no part of the Services and no Content or Marks may be copied, reproduced, aggregated, republished" — [ARC Prize terms](https://arcprize.org/terms)
- Task data (not scores) repo `arcprize/ARC-AGI-2` is Apache-2.0 — [GitHub API](https://api.github.com/repos/arcprize/ARC-AGI-2)

#### Humanity's Last Exam (OFFICIAL, CAIS + Scale)
- Leaderboard fields: Model, Accuracy (%), Calibration Error (%); judge o3-mini; table last updated April 3, 2025 on lastexam.ai; milestones: HLE-Rolling 2025-10-08, Nature publication 2026-01-28, HLE-Diamond 2026-09-22; no results download/API; also shown on CAIS dashboard and SEAL — [lastexam.ai](https://lastexam.ai/)
- Current HLE scores for frontier models are carried by Artificial Analysis (`evaluations.hle`) — [AA API reference](https://artificialanalysis.ai/data-api/docs/reference) and by Scale Labs "Humanity's Last Exam (Diamond)" — [Scale Labs leaderboard](https://labs.scale.com/leaderboard)

#### tau-bench / tau2-bench (OFFICIAL site; COMMUNITY submissions)
- Repo `sierra-research/tau2-bench` MIT, pushed 2026-12-16; leaderboard at `https://taubench.com` with a `web/leaderboard` directory in the repo; domains `mock, airline, retail, telecom, banking_knowledge, intake`; submission guide present — [tau2-bench](https://github.com/sierra-research/tau2-bench); [GitHub API](https://api.github.com/repos/sierra-research/tau2-bench)
- taubench.com shows Pass^1 (τ²-bench, τ³-Banking) and Task completion (τ³-Voice); links "Submit Results" guide; no CSV/JSON download mentioned; verification not stated — [taubench.com](https://taubench.com/)

#### llmleaderboard.com (formerly Vellum) (AGGREGATOR)
- `vellum.ai/llm-leaderboard` 308-redirects to `https://llmleaderboard.com/`; 110 benchmarks grouped Knowledge work (70), Coding agents (38), Personal AI (9); provenance varies per score (Artificial Analysis, Zapier AutomationBench, tbench.ai, Vals, vendor system cards); "Data as of" Dec 11, 2026 — [llmleaderboard.com](https://llmleaderboard.com/)
- Public JSON/CSV endpoints verified live: `https://llmleaderboard.com/api/benchmarks/highlights?type=all` (keys `benchmarks[]{id,title,label,scope,note,publisher,url,precision,unit,scaleMin,scaleMax,slotId,models[]{benchmark_id,id,name,provider,providerId,logo,score,source,settings}}`), `https://llmleaderboard.com/api/models/efficiency?type=all` (`rankings[]{id,title,unit,detail,models[]{id,name,provider,hostingProviderId,offeringId,hostingProvider,metric,value,source}}`), `https://llmleaderboard.com/api/models/comparison.csv?type=all` (columns `offering_id, model, model_creator, provider, provider_website, configuration, context_tokens, input_usd_per_million_tokens, output_usd_per_million_tokens, max_output_tokens, max_output_status, max_output_notes, ttft_seconds, output_tokens_per_second, price_source_url, max_output_source_url, latency_source_url, speed_source_url`) — [highlights JSON](https://llmleaderboard.com/api/benchmarks/highlights?type=all); [efficiency JSON](https://llmleaderboard.com/api/models/efficiency?type=all); [comparison CSV](https://llmleaderboard.com/api/models/comparison.csv?type=all)
- No licence, attribution or terms text found on the page; site operator not named — [llmleaderboard.com](https://llmleaderboard.com/)

#### OpenCompass (OFFICIAL, Shanghai AI Lab)
- Leaderboard page `rank.opencompass.org.cn/leaderboard-llm` is JavaScript-rendered; fetched content contained only the title "OpenCompass司南 - 评测榜单" (Chinese UI) — [OpenCompass leaderboard](https://rank.opencompass.org.cn/leaderboard-llm); toolkit repo Apache-2.0, pushed 2026-12-16 — [GitHub API](https://api.github.com/repos/open-compass/opencompass)

#### Papers With Code (DISCONTINUED)
- Shut down July 2025; paperswithcode.com now redirects to Hugging Face "Trending Papers", which lacks the SOTA leaderboards — [Codesota shutdown record](https://www.codesota.com/papers-with-code/shutdown); [HF forum thread](https://discuss.huggingface.co/t/missing-dataset-after-paperswithcode-migration/167174)
- The HF org `paperswithcode` has "datasets 0 ... None public yet" — [HF paperswithcode org](https://huggingface.co/paperswithcode)

#### OpenAI simple-evals (OFFICIAL vendor repo, frozen)
- MIT; includes MMLU, MATH, GPQA, DROP, MGSM, HumanEval, SimpleQA, BrowseComp, HealthBench; README results table covers OpenAI models plus "Other Models (Reported)"; "will no longer be updated for new models or benchmark results" after July 2025 — [openai/simple-evals](https://github.com/openai/simple-evals)

#### GPQA / SimpleQA / MMLU-Pro coverage
- No standalone official GPQA or SimpleQA leaderboard with a data file was found; independent GPQA Diamond and SimpleQA Verified scores are in Epoch's `gpqa_diamond.csv` and `simpleqa_verified.csv` — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip) — and GPQA Diamond / HLE / MMLU-Pro in Artificial Analysis `evaluations` — [AA API reference](https://artificialanalysis.ai/data-api/docs/reference)

### Inferences
- Tiered recommendation for a free single-user build: (1) Epoch ZIP, (2) LMArena HF dataset, (3) AA free API, (4) SWE-bench `leaderboards.json` (non-commercial OK for a personal project under CC BY-NC), (5) Aider YAML, (6) Terminal-Bench submission JSONs, (7) HELM GCS JSON for historical open-model context, (8) llmleaderboard.com JSON as a convenience aggregator (no stated licence, so treat as display-with-link only). Avoid scraping ARC Prize, Scale, Vals, OpenCompass, taubench.com; instead link out, or take their scores second-hand from Epoch/AA where those carry them (Epoch has `terminalbench_external.csv`; AA has `terminalbench_v4_1`, `hle`, `gpqa_diamond`).
- Fetch GitHub raw files through `raw.githubusercontent.com` (no auth) at most hourly; use `If-None-Match`. SWE-bench's 4 MB JSON includes `per_instance_details`, which you can drop at ingest.
- "Self-reported vs independent" flags: independent = Epoch (Epoch-run files), AA, LiveBench, LMArena (crowd votes), ARC Prize Verified, Scale, Vals, Terminal-Bench (maintainer-run), HELM, Open ASR, Aider; self-reported = SWE-bench entries without `checked: true`, tau-bench submissions, ARC community board, vendor system-card numbers in llmleaderboard.com.

### Gaps
- Terminal-Bench submission JSON field names were not inspected (only the required metadata keys from `leaderboard.yaml`); UNVERIFIED.
- Whether individual Scale Labs leaderboard pages offer a download was not checked; Scale's generic terms do not address scraping.
- tau-bench leaderboard storage format on taubench.com was not found; the `web/leaderboard` directory contents are UNVERIFIED.
- OpenCompass may expose an API behind its SPA; not investigated (would require browser inspection and the ToS is in Chinese).
- No official successor dataset for Papers With Code SOTA tables was verified; search results mention a community mirror but no name was confirmed.

## Key Question 6: Which sources provide historical time series vs snapshot only, and how to build history

### Takeaway
True publisher-provided history exists in LMArena's `full` split (per-publish-date leaderboards since 2024), Epoch's CSVs (model release date plus evaluation date per row), HELM's versioned releases (v1.0.0 to v1.13.0 with `date`), SWE-bench's dated entries, Aider's dated YAML entries, and Terminal-Bench's dated submissions; Artificial Analysis time series and OpenRouter latency history are paid or absent, so those must be built by snapshotting into your own database.

### Cited Findings
- LMArena dataset `full` split = "all historically published leaderboards", each row stamped `leaderboard_publish_date` — [HF dataset card](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset)
- Epoch rows carry `Release date`, `Started at` (Epoch-run) or `Date of evaluation` (external) — [benchmark_data.zip](https://epoch.ai/data/benchmark_data.zip); the Python client example tracks "the best-performing model for a benchmark over time" — [Epoch: Use this data](https://epoch.ai/benchmarks/use-this-data)
- HELM: 14 lite releases listed (v1.0.0 to v1.13.0) and `summary.json` has a `date` field — [GCS listing](https://storage.googleapis.com/storage/v1/b/crfm-helm-public/o?prefix=lite/benchmark_output/releases/&delimiter=/)
- SWE-bench results include `date` (submission) and `model_release_date` (e.g. `20251217`) — [leaderboards.json](https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json)
- Aider entries have `date` and `dirname` timestamps — [polyglot_leaderboard.yml](https://github.com/Aider-AI/aider/blob/main/aider/website/_data/polyglot_leaderboard.yml)
- Terminal-Bench submission filenames are date-prefixed (e.g. `2026-08-26-...json`) and metadata requires `date`/`display_date` — [leaderboard.yaml](https://raw.githubusercontent.com/harbor-framework/terminal-bench/main/leaderboard/leaderboard.yaml)
- AA: `/language/models/{id}/performance` with `window` and `interval` is Commercial tier; free tier returns current values with `performance_v3.bucket_date` — [AA API reference](https://artificialanalysis.ai/data-api/docs/reference)
- OpenRouter endpoints expose only rolling-window fields `uptime_last_5m`, `uptime_last_30m`, `uptime_last_1d`, `latency_last_30m`, `throughput_last_30m` (the latter two were `null` in the sampled response) — [OpenRouter endpoints JSON](https://openrouter.ai/api/v1/models/anthropic/claude-sonnet-4.5/endpoints)
- Open LLM Leaderboard `contents` is frozen (lastModified 2025-03-20) — [HF API](https://huggingface.co/api/datasets/open-llm-leaderboard/contents)

### Inferences
- Schema suggestion: `benchmark_score(source, benchmark, model_key, score, ci_low, ci_high, score_date, model_release_date, fetched_at, raw_json)`. For sources with native history, `score_date` comes from the file; for AA/OpenRouter/llmleaderboard snapshots, `score_date = fetched_at`. Store a content hash per fetch and only insert when it changes to keep the table small.
- Model-name reconciliation is the main engineering cost: LMArena uses display names ("GPT-6.3 Astra (Max)"), Epoch uses slugs ("gpt-6.3-astra_max"), AA uses `slug`/`openrouter_api_id` (Pro), OpenRouter uses `canonical_slug`. Maintain a manual alias table.

### Gaps
- No source was found that offers free historical speed/latency series; this must be self-built.

## Key Question 7: Speed, latency and throughput benchmarks (Artificial Analysis, OpenRouter, Groq)

### Takeaway
Artificial Analysis is the only independent, documented free API for output speed and TTFT (`performance_v3.mean_output_tokens_per_second`, `mean_time_to_first_token_seconds`), while OpenRouter's unauthenticated `GET /api/v1/models` and `GET /api/v1/models/{author}/{slug}/endpoints` expose pricing, context and uptime per provider with `latency_last_30m`/`throughput_last_30m` fields that were null in the sample; no public Groq benchmark endpoint was found.

### Cited Findings
- AA `performance_v3{mean_output_tokens_per_second, time_per_task_seconds, mean_time_to_first_token_seconds, mean_time_to_first_answer_token_seconds, workloads{1k,10k,100k,multi_turn}, bucket_date}`; older `performance{median_output_tokens_per_second, median_time_to_first_token_seconds, ...}` deprecated and null from 2026-12-10; per-provider performance endpoints are Commercial — [AA API reference](https://artificialanalysis.ai/data-api/docs/reference)
- OpenRouter `GET https://openrouter.ai/api/v1/models`: "Public catalog with server-side filtering, sorting, and pagination"; auth optional (required only for `/models/user`); sort options include `latency-low-to-high` and `throughput-high-to-low` — [OpenRouter docs](https://openrouter.ai/docs/api-reference/list-available-models)
- Live call to `/api/v1/models` returned 473 models; per-model keys: `id, canonical_slug, hugging_face_id, is_open_weight, name, created, description, context_length, architecture{modality,input_modalities,output_modalities,tokenizer,instruct_type}, pricing{prompt,completion,request,...}, top_provider{context_length,max_completion_tokens,is_moderated}, per_request_limits, supported_parameters, default_parameters, supported_voices, knowledge_cutoff, expiration_date, links, endpoints` — [OpenRouter /models](https://openrouter.ai/api/v1/models)
- Live call to `/api/v1/models/anthropic/claude-sonnet-4.5/endpoints` returned `data{id,name,created,description,architecture,endpoints[]}`; each endpoint: `name, model_id, model_name, context_length, provider_name, tag, service_tier, quantization, max_completion_tokens, max_prompt_tokens, pricing{prompt,completion,web_search,input_cache_read,input_cache_write,input_cache_write_1h,discount}, supported_parameters, supports_tool_choice, native_tools, status, uptime_last_5m, uptime_last_30m, uptime_last_1d, latency_last_30m (null), throughput_last_30m (null), supports_implicit_caching, ...` — [OpenRouter endpoints JSON](https://openrouter.ai/api/v1/models/anthropic/claude-sonnet-4.5/endpoints)
- OpenRouter's limits page documents no rate limit for `GET /api/v1/models`; published limits concern `:free` inference models (20 req/min; 50 or 1000/day) and key-management (10,000/day) — [OpenRouter limits](https://openrouter.ai/docs/api-reference/limits)
- llmleaderboard.com's efficiency JSON and comparison CSV re-publish AA speed (`output_tokens_per_second`), TTFT (`ttft_seconds`) and price per provider with `source` URLs pointing to `artificialanalysis.ai/models/<slug>/providers` — [efficiency JSON](https://llmleaderboard.com/api/models/efficiency?type=all); [comparison CSV](https://llmleaderboard.com/api/models/comparison.csv?type=all)

### Inferences
- Use AA free API (daily) as the authoritative speed/TTFT source with attribution; use OpenRouter `/models` (hourly, no key) for provider availability/uptime and as a cross-check on pricing and context; poll a handful of `/endpoints` URLs to see whether `latency_last_30m`/`throughput_last_30m` populate for other models before relying on them.
- Groq: no first-party public benchmark endpoint was found; Groq's speed appears via AA provider comparisons (Commercial tier) and via llmleaderboard.com's hosting-provider rows.

### Gaps
- OpenRouter's `latency_last_30m`/`throughput_last_30m` were null in the single sampled endpoint; whether they are populated for other providers is UNVERIFIED.
- OpenRouter ToS regarding redistribution of catalog data was not reviewed.
- No Groq public benchmark/API documentation was fetched; "no public endpoint" is based on absence of findings, not a confirmed statement.

## Key Question 8: Integration summary for a single-user Next.js terminal (consolidated catalogue)

### Takeaway
A zero-cost pipeline is feasible: five scheduled fetches (Epoch ZIP daily, LMArena parquet/rows daily, AA free API daily, GitHub raw files hourly, OpenRouter hourly) into one SQLite/Postgres table, with HELM and archived Open LLM Leaderboard loaded once as historical backfill, and link-outs (no scraping) for ARC Prize, Scale, Vals, tau-bench and OpenCompass.

### Cited Findings
- Source quick-reference (all details and URLs cited in Key Questions 1 to 7 above):
  - Epoch AI Benchmarking Hub, OFFICIAL, `https://epoch.ai/data/benchmark_data.zip`, CSV, CC BY 4.0, daily, no auth — [Epoch: Use this data](https://epoch.ai/benchmarks/use-this-data)
  - LMArena, OFFICIAL, HF `lmarena-ai/leaderboard-dataset` via `datasets-server.huggingface.co/rows|parquet`, CC BY 4.0, daily, no auth (website scraping prohibited by ToS) — [HF dataset](https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset); [arena.ai ToS](https://help.arena.ai/articles/5629909088-terms-of-use)
  - Artificial Analysis, OFFICIAL, `https://artificialanalysis.ai/api/v2/language/models/free` (+ media `/free` endpoints), JSON, free key, 100 req/24h, attribution required — [AA Data API docs](https://artificialanalysis.ai/data-api/docs)
  - SWE-bench, OFFICIAL site/COMMUNITY entries, `https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json`, JSON, CC BY-NC 4.0, hourly/daily, no auth — [LICENSE](https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/LICENSE)
  - Aider polyglot, OFFICIAL, `aider/website/_data/polyglot_leaderboard.yml` in `Aider-AI/aider`, YAML, Apache-2.0, daily, no auth (repo last pushed 2026-05-22) — [polyglot_leaderboard.yml](https://github.com/Aider-AI/aider/blob/main/aider/website/_data/polyglot_leaderboard.yml)
  - Terminal-Bench, OFFICIAL, `leaderboard/submissions/*.json` in `harbor-framework/terminal-bench`, JSON, Apache-2.0, daily, no auth — [GitHub API contents](https://api.github.com/repos/harbor-framework/terminal-bench/contents/leaderboard/submissions)
  - HELM, OFFICIAL (maintenance mode), `https://storage.googleapis.com/crfm-helm-public/<project>/benchmark_output/releases/<ver>/{summary,runs,groups}.json`, JSON, Apache-2.0 code, one-off backfill, no auth — [HELM: Downloading raw results](https://crfm-helm.readthedocs.io/en/latest/downloading_raw_results/)
  - Open LLM Leaderboard (archived), COMMUNITY/HF-run, HF `open-llm-leaderboard/contents` and `open-llm-leaderboard-old/results`, parquet, licence unstated, one-off — [HF archive docs](https://huggingface.co/docs/leaderboards/open_llm_leaderboard/archive)
  - Open ASR Leaderboard, OFFICIAL/HF-run, HF `hf-audio/open-asr-leaderboard-results`, Apache-2.0 code, weekly — [init.py](https://huggingface.co/spaces/hf-audio/open_asr_leaderboard/raw/main/init.py)
  - LiveBench, OFFICIAL, results CC BY 4.0 but no documented export for 2.0; v1 HF datasets `livebench/*` — [LiveBench repo](https://github.com/LiveBench/LiveBench)
  - OpenRouter, OFFICIAL marketplace, `https://openrouter.ai/api/v1/models` and `/models/{author}/{slug}/endpoints`, JSON, no auth, no published limit for these GETs — [OpenRouter docs](https://openrouter.ai/docs/api-reference/list-available-models)
  - llmleaderboard.com, AGGREGATOR, `/api/benchmarks/highlights?type=all`, `/api/models/efficiency?type=all`, `/api/models/comparison.csv?type=all`, JSON/CSV, no licence stated — [llmleaderboard.com](https://llmleaderboard.com/)
  - Link-out only (web UI, restrictive or unstated terms): ARC Prize (ToS bans bots/scrapers) — [ARC Prize terms](https://arcprize.org/terms); Scale Labs — [Scale Labs leaderboard](https://labs.scale.com/leaderboard); Vals AI — [Vals methodology](https://www.vals.ai/methodology); taubench.com — [taubench.com](https://taubench.com/); OpenCompass — [OpenCompass leaderboard](https://rank.opencompass.org.cn/leaderboard-llm); lastexam.ai — [lastexam.ai](https://lastexam.ai/)
  - Discontinued: Papers With Code (July 2025) — [Codesota shutdown record](https://www.codesota.com/papers-with-code/shutdown); OpenAI simple-evals frozen after July 2025 — [openai/simple-evals](https://github.com/openai/simple-evals)

### Inferences
- Recommended architecture: Next.js Route Handlers or a lightweight cron (Vercel Cron or a local scheduler) calling plain `fetch()` for each source; parse CSV/YAML/JSON server-side; persist to SQLite (local) or a free Postgres tier; expose `/api/benchmarks` to the UI. Parquet from HF can be avoided entirely by paginating the `/rows` endpoint (100 rows/call; the LMArena `text/latest` split is ~114 calls at 11,389 rows, well under the anonymous 500 API/5 min limit if spread or throttled, and the `full` split can be fetched once then incrementally by `leaderboard_publish_date`).
- Attribution footer must name Artificial Analysis (required), LMArena (CC BY), Epoch AI (CC BY), SWE-bench (CC BY-NC), LiveBench (CC BY) and link to each.

### Gaps
- Exact datasets-server throttling for sustained pagination is undocumented; implement exponential back-off on 429 and honour `RateLimit` headers.
- Redistribution terms for OpenRouter catalog data and llmleaderboard.com data were not found; treat both as display-only with source links.
