# AI Industry News and Official Announcements: Feed and API Source Catalogue

Scope: RSS/Atom/JSON feeds and news APIs for a private, single-user Next.js "AI intelligence terminal". Every feed/API URL below was fetched live on **2026-12-16** from a Windows machine (Python urllib + curl, Chrome-like User-Agent unless noted). "Items" = `<item>`/`<entry>` count in the live response. Anything not fetched or not confirmable is marked **UNVERIFIED**. Tags: **OFFICIAL** (publisher's own feed), **PRESS**, **COMMUNITY** (third-party generated), **AGGREGATOR**.

General notes that apply to everything below:
- All public RSS/Atom feeds here require **no authentication** and cost **nothing**; where an API key or paid tier exists it is stated.
- Most feeds send no `<ttl>`/`<skipHours>`; where present it is recorded. `Cache-Control` max-age values observed are recorded as polling hints.
- Legal: a publisher offering an RSS feed implicitly licenses its syndication for reading; every press ToS checked still restricts use to **personal, non-commercial** display with attribution and a link back, and forbids redistribution/full-text republishing. This project (single-user, private) fits those clauses, but the terminal should display titles/summaries + link out, not mirror full text publicly.

---

## Key Question 1: Official lab / company feeds (which exist, exact URLs, gaps and workarounds)

### Takeaway
OpenAI, Google DeepMind, Google (blog.google), Google Research, Mistral, Hugging Face, Microsoft Research, NVIDIA, AWS, Apple ML, Stability AI, Meta Newsroom (about.fb.com) and BAIR all publish working official RSS feeds. **Anthropic (anthropic.com/news), Cohere, xAI (now spacexsi.com), Meta AI (ai.meta.com, blocks server fetches), Perplexity (Cloudflare challenge) and DeepSeek have no working official news feed**; the best free workaround is the MIT-licensed, hourly-regenerated community feeds in `Olshansk/rss-feeds` (verified fresh for Anthropic, Cohere, OpenAI Research), with RSSHub self-hosting (AGPL-3.0) as the second option because the public rsshub.app instance returns a Cloudflare challenge to server-side fetches.

### Cited Findings

#### Verified official feeds (all OFFICIAL, no auth, free)

| Company | Feed URL (fetched 2026-12-16) | Result | Content depth | Notes / polling hint |
|---|---|---|---|---|
| OpenAI (News, covers product + research + company posts) | https://openai.com/news/rss.xml | RSS 2.0, HTTP 200, **1,472 items** back to Dec 2015, newest 2026-12-16; `<generator>OpenAI` | Summary only: `title`, `description` (one HTML paragraph), `link`, `guid`, `pubDate` (day granularity) | Autodiscovered from https://openai.com/news/ (`<link rel=alternate>`). https://openai.com/blog/rss.xml 301-redirects to it. https://openai.com/research/rss.xml = **404**. Served by Cloudflare but fetched fine with a browser UA; `Cache-Control: public, max-age=0`. robots.txt allows `/` (https://openai.com/robots.txt). Poll 30-60 min. |
| OpenAI Developers (docs/guides site) | https://developers.openai.com/rss.xml | RSS, 129 items, but **newest item dated 2025-07-21** (e.g. "Get started with Promptfoo") | title/link/pubDate | Autodiscovered from the API changelog page but is a stale docs feed, not a changelog. Treat as low value. |
| Google DeepMind | https://deepmind.google/blog/rss.xml | RSS, **100 items**, newest 2026-12-16 20:03 UTC | title, link, `<description/>` **empty**, pubDate, guid | `Cache-Control: public, max-age=60`. robots.txt allows all (https://deepmind.google/robots.txt). Poll 30 min. |
| Google - The Keyword, AI section | https://blog.google/technology/ai/rss/ (301 to https://blog.google/innovation-and-ai/technology/ai/rss/) | RSS, 20 items, newest 2026-12-16 | ~1.5 KB description per item | Use the final URL. Poll 30-60 min. |
| Google - The Keyword, all | https://blog.google/rss/ | RSS, 20 items | ~1.9 KB description | |
| Google - DeepMind category on The Keyword | https://blog.google/technology/google-deepmind/rss/ (301 to https://blog.google/innovation-and-ai/models-and-research/google-deepmind/rss/) | RSS, 20 items, newest 2026-12-15 | summary | |
| Google - Gemini product category | https://blog.google/products/gemini/rss/ (301 to https://blog.google/products-and-platforms/products/gemini/rss/) | RSS, 20 items, newest 2026-12-16 | summary | |
| Google Research blog | https://research.google/blog/rss/ | RSS, **100 items**, newest 2026-12-15 | ~800 B description | `Cache-Control: max-age=1800`; poll 30 min+. |
| Google Developers Blog | https://developers.googleblog.com/feeds/posts/default (final `/feeds/posts/default/`) | RSS, 20 items | ~900 B | |
| Google Workspace Updates | https://workspaceupdates.googleblog.com/feeds/posts/default (redirects to http://feeds.feedburner.com/GoogleAppsUpdates) | Atom, 25 entries, full `<content>` | full text | Gemini-in-Workspace announcements. |
| Mistral AI | https://mistral.ai/news/rss (autodiscovered; https://mistral.ai/rss.xml 301s here) | RSS, **99 items**, 2023-09 to newest 2026-12-03; served as `Content-Type: text/plain` | short description (~400 B/item) | Cloudflare-fronted; fetched OK. Set parser to ignore content-type. |
| Hugging Face Blog | https://huggingface.co/blog/feed.xml | RSS, **941 items** (2020 to 2026-12-16) | **title/link/guid/pubDate only, no description** | robots.txt allows all. Poll hourly. |
| Microsoft Research | https://www.microsoft.com/en-us/research/feed/ | RSS (WordPress), 10 items, **full text** (`content:encoded`, ~30 KB/item) | full | |
| Microsoft - Official Microsoft Blog | https://blogs.microsoft.com/feed/ | RSS, 10 items, full text | full | **https://blogs.microsoft.com/ai/feed/ returns HTTP 410 Gone** (the old "AI blog" feed is dead). |
| Microsoft - Source (newsroom) | https://news.microsoft.com/source/feed/ | RSS, 10 items, newest 2026-12-16 | full | |
| Microsoft Azure Blog | https://azure.microsoft.com/en-us/blog/feed/ | RSS, 10 items, full text; **slow (10 s)** | full | `Cache-Control: max-age=1827`. https://azure.microsoft.com/en-us/updates/feed/ returns HTML (no feed). |
| Microsoft Learn search-as-RSS (e.g. Azure OpenAI docs changes) | https://learn.microsoft.com/api/search/rss?search=%22Azure+OpenAI%22&locale=en-us | RSS, 100 items, `<ttl>60</ttl>` | summary | Useful for doc-change tracking. |
| NVIDIA Blog | https://blogs.nvidia.com/feed/ | RSS (WordPress), 18 items, full text | full | |
| NVIDIA Newsroom (press releases) | https://nvidianews.nvidia.com/rss.xml and https://nvidianews.nvidia.com/releases.xml | RSS (iPressroom), 20 items each, newest 2026-12-15 | ~1.3-1.7 KB | Autodiscovered from https://nvidianews.nvidia.com/rss |
| NVIDIA Technical Blog | https://developer.nvidia.com/blog/feed | **Atom**, 100 entries, full `<content>` | full | `max-age=60` |
| AWS Machine Learning / AI blog | https://aws.amazon.com/blogs/machine-learning/feed/ | RSS, 20 items, full text (~37 KB/item; 645 KB feed) | full | Heavy; poll hourly. |
| AWS What's New | https://aws.amazon.com/about-aws/whats-new/recent/feed/ | RSS, 100 items, newest 2026-12-16 | ~2 KB | Filter by "Bedrock"/"SageMaker" client-side. |
| Apple Machine Learning Research | https://machinelearning.apple.com/rss.xml | RSS, 10 items, newest 2026-12-10 | ~900 B | |
| Stability AI | https://stability.ai/news-updates?format=rss (autodiscovered; `/news?format=rss` redirects to HTML) | RSS (Squarespace), 20 items, full text; newest **2026-08-25** | full | Low-frequency publisher. |
| Meta Newsroom (company-wide, incl. AI) | https://about.fb.com/news/feed/ | RSS (WordPress), 10 items, full text, newest 2026-12-16 | full | Replacement for the blocked AI blog, see gaps. |
| Together AI blog | https://www.together.ai/blog/rss.xml | RSS (Webflow), 100 items, `<ttl>60</ttl>` | ~500 B | |
| BAIR (Berkeley) blog | https://bair.berkeley.edu/blog/feed.xml | RSS, 10 items, full text | full | |
| Qwen blog | https://qwenlm.github.io/blog/index.xml | RSS (Hugo), 44 items, **newest 2025-09-23** | ~1 KB | Appears stale/abandoned; UNVERIFIED whether Qwen moved its blog. |

#### Companies WITHOUT a working official news feed (verified negatives)

- **Anthropic**: https://www.anthropic.com/news returns HTML with **no `<link rel="alternate">` feed**; https://www.anthropic.com/rss.xml, https://www.anthropic.com/news/rss.xml, https://www.anthropic.com/feed.xml and https://www.anthropic.com/news/sitemap.xml all **404**. robots.txt is fully permissive: "User-Agent: *\nAllow: /\nSitemap: https://www.anthropic.com/sitemap.xml" — https://www.anthropic.com/robots.txt. The sitemap https://www.anthropic.com/sitemap.xml (HTTP 200, 82 KB) lists **637 URLs, 617 with `<lastmod>`, 289 under `/news/`** (e.g. `/news/2026-us-midterms`, lastmod `2026-12-11T13:30:42.538Z`), which makes "poll the sitemap, diff `/news/` URLs by lastmod" a viable zero-dependency fallback. Anthropic's Bluesky account exists but has **0 posts** (`anthropic.com`, 17,528 followers) — https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=anthropic.com.
- **xAI**: https://x.ai/news **301-redirects to https://spacexsi.com/news** ("News: Research, Product & Company Updates | SpaceX Super Intelligence"); no feed autodiscovery; `/news/rss.xml`, `/feed.xml`, `/rss.xml` on spacexsi.com all 404; `x.ai/feed.xml`, `x.ai/rss.xml` 404. The status site now titles itself "SpaceXSI Status" (https://status.x.ai/).
- **Meta AI blog**: https://ai.meta.com/blog/ and https://ai.meta.com/blog/rss/ returned **HTTP 400** to both urllib and curl with full browser headers (Facebook error page) — server-side fetches are blocked.
- **Cohere**: https://cohere.com/blog/rss.xml **redirects to the HTML blog**; https://cohere.com/feed 404; no autodiscovery.
- **Perplexity**: https://www.perplexity.ai/hub, `/hub/feed` and https://blog.perplexity.ai/feed return **403 Cloudflare challenge** (`cf-mitigated: challenge`).
- **DeepSeek**: https://www.deepseek.com/ has no feed autodiscovery; https://api-docs.deepseek.com/news/ 404. No feed found (UNVERIFIED whether one exists elsewhere).
- **OpenAI Research**: no dedicated official feed (404); research posts appear in the main news feed.
- **DeepLearning.AI The Batch**: https://www.deeplearning.ai/the-batch/feed/ 404.
- **Google Gemini app release notes**: https://gemini.google/release-notes/ is HTML, no feed. **Gemini API changelog**: https://ai.google.dev/gemini-api/docs/changelog now redirects to https://aistudio.google.com/docs/changelog — HTML, no feed autodiscovery.

#### Community-generated replacements (COMMUNITY)

- **Olshansk/rss-feeds** (GitHub) — "Enabled scraped feeds are generated hourly" by a GitHub Actions cron; served from `https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/<name>.xml`; README lists an "MIT license"; "Feeds marked 'updates paused' retain their last published XML but do not receive new articles." — https://github.com/Olshansk/rss-feeds. Live verification (all RSS 2.0, `generator=python-feedgen`, `Content-Type: text/plain`, `Cache-Control: max-age=300`, title/link/description-summary only):
  - `feed_anthropic_news.xml` — **296 items, newest 2026-12-16** (fresh)
  - `feed_anthropic_research.xml` — 214 items, newest 2026-12-15
  - `feed_anthropic_engineering.xml` — 30 items, newest 2026-11-25
  - `feed_claude_changelog.xml` — 353 items, newest 2026-12-16 (Claude apps changelog)
  - `feed_openai_research.xml` — 214 items, newest 2026-12-15
  - `feed_openai_developer.xml` — 42 items, newest 2026-12-13
  - `feed_cohere.xml` — 434 items, newest 2026-12-16
  - `feed_google_ai.xml` (Google Developers Blog - AI) — 10 items, newest 2026-12-16
  - `feed_meta_ai.xml` — 88 items, **newest 2026-07-27** (likely broken by Meta's blocking; treat as stale)
  - `feed_xainews.xml` — 85 items, newest 2026-09-28, README marks "updates paused"
  - `feed_perplexity_hub.xml` — 191 items, newest 2026-10-07, README marks "updates paused"
  - `feed_the_batch.xml` — 390 items, newest 2026-10-02
  - Full directory listing (38 files, incl. `feed_openai_main.xml`, `feed_claude.xml`, `feed_anthropic_red.xml`, `feed_groq.xml`, `feed_ollama.xml`, `feed_cursor.xml`) — https://api.github.com/repos/Olshansk/rss-feeds/contents/feeds
- **RSSHub** — routes exist in source for `/anthropic/news`, `/anthropic/research`, `/anthropic/engineering`, `/anthropic/red` (https://api.github.com/repos/DIYgod/RSSHub/contents/lib/routes/anthropic; `news.ts` declares `path: '/news'`, `example: '/anthropic/news'`), `/openai/*` (news, research, chatgpt, cookbook, developers-blog), `/huggingface/*` (blog, daily-papers, models, datasets), `/deepmind/blog`, `/mistral/news`, `/meta/ai-blog`; **no `xai` route** (404). Licence: **AGPL-3.0**, 47,695 stars — https://api.github.com/repos/DIYgod/RSSHub. The official public instance **https://rsshub.app/anthropic/news and /openai/blog returned HTTP 403 with a Cloudflare challenge** to our server-side fetch. RSSHub docs: "Although the official instances are already stable enough, in order to achieve decentralization, we encourage users to host their own RSSHub instances or use other public RSSHub instances"; 18 other public instances listed (e.g. rsshub.rssforever.com, rsshub.pseudoyu.com) — https://docs.rsshub.app/guide/instances. No terms of use for the public instance are published on that page.
- Other feed-generation services (rss.app, Feedly, Kill the Newsletter, Politepol) were **not evaluated** (not fetched) — UNVERIFIED.

#### Social/video channels of labs

- YouTube channel feeds (Atom, 15 most recent videos, `Cache-Control: public, max-age=900`): OpenAI `https://www.youtube.com/feeds/videos.xml?channel_id=UCXZCJLdBC09xxGZ6gcdrc6A` (title "OpenAI", newest 2026-12-15); Google DeepMind `https://www.youtube.com/feeds/videos.xml?channel_id=UCP7jMXSY2xbc3KCAE0MHQ-A` (newest 2026-12-03); Anthropic `https://www.youtube.com/feeds/videos.xml?channel_id=UCrDwWp7EBBv4NwvScIpBDOA` (newest 2026-10-04); Two Minute Papers `https://www.youtube.com/feeds/videos.xml?channel_id=UCbfYPyITQ-7l4upoX8nvctg`. **But** YouTube's robots.txt lists `Disallow: /feeds/videos.xml` for `User-agent: *` (https://www.youtube.com/robots.txt) and the ToS forbids access "using any automated means (such as robots, botnets or scrapers) except (a) in the case of public search engines, in accordance with YouTube's robots.txt file; or (b) with YouTube's prior written permission" (https://www.youtube.com/static?template=terms). Polling these from a server is therefore a ToS grey area; the YouTube Data API v3 (free quota) is the sanctioned route (quota figures UNVERIFIED here).
- Bluesky (AT Protocol public AppView, **no auth**): `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=<handle>&limit=N` returns JSON `{feed:[...], cursor}` with `Cache-Control: public, max-age=30` (verified with `actor=simonwillison.net`); per-account RSS also works: https://bsky.app/profile/simonwillison.net/rss (27 items). Lab accounts are near-empty: `anthropic.com` 0 posts; `hf.co` 3 posts; `huggingface.bsky.social` 0; `googledeepmind.bsky.social`/`deepmind.bsky.social` 0; `openai.bsky.social` "Account has been suspended"; `mistral.ai` not found. Press accounts are very active: `theverge.com` 17,304 posts, `techcrunch.com` 21,439, `arstechnica.com` 14,133, `technologyreview.com` 2,268 (all via `app.bsky.actor.getProfile`). Documented rate limits page (https://bsky.network/docs/advanced-guides/rate-limits) is JS-rendered and returned no text — limits UNVERIFIED.
- Mastodon per-account RSS format verified (`https://<instance>/@<user>.rss`, e.g. https://mastodon.social/@Mastodon.rss gives RSS, 20 items, `max-age=60`), but **no AI-lab Mastodon accounts were found** (sigmoid.social/@huggingface.rss 403; fediscience.org/@huggingface.rss 404).
- Nitter (X/Twitter to RSS) is dead: https://nitter.net/OpenAI/rss returns **HTTP 410 Gone**. No free X feed exists.

### Inferences
- For "official announcements", a terminal can be fully covered with ~12 official feeds plus the Olshansk Anthropic/Cohere feeds; the only lab with no reliable free source at all is xAI/SpaceXSI (community feed paused, site has no feed, X is closed).
- Because the Olshansk feeds are regenerated hourly and cached 300 s, polling them more often than hourly is pointless.
- Anthropic's permissive robots.txt and complete sitemap with `lastmod` mean a self-written "sitemap differ" is both technically trivial and the most ToS-neutral way to detect new Anthropic posts without a third party.

### Gaps
- No official Anthropic, Cohere, xAI, Meta-AI, Perplexity or DeepSeek RSS exists (verified negatives); their website ToS pages were not reviewed for explicit statements about third-party feed generation.
- Olshansk `feed_openai_main.xml`, `feed_claude.xml`, `feed_anthropic_red.xml` were listed but not individually fetched.
- rss.app / Feedly / Kill the Newsletter / Politepol free tiers were not checked.
- YouTube Data API quota and Bluesky documented rate limits are UNVERIFIED.

---

## Key Question 2: Changelogs and release-notes feeds

### Takeaway
Anthropic is the best-served: both the Claude Platform release notes (https://platform.claude.com/docs/en/release-notes/feed.xml, 221 items) and the Claude Code changelog (https://code.claude.com/docs/en/changelog/rss.xml, full text) have official RSS. OpenAI's API changelog and Google's Gemini API changelog have **no feed**; Google Cloud publishes Atom release-note feeds for Vertex AI/Gemini. GitHub `releases.atom` works for every key repo and is the simplest release tracker.

### Cited Findings
- **Anthropic Claude Platform release notes** (OFFICIAL): https://platform.claude.com/docs/en/release-notes/feed.xml — RSS 2.0, HTTP 200, **221 items** (2024-05-10 to 2026-12-16), one item per dated entry (e.g. "Claude Platform release notes — December 16, 2026", link to `.../release-notes/overview#opentelemetry-out-of-beta`), `<description>` carries the HTML bullet list; `Cache-Control: private, max-age=600`. Autodiscovered from https://platform.claude.com/docs/en/release-notes/overview (docs.anthropic.com and docs.claude.com URLs 301 there). Note: `/release-notes/rss.xml` returns an HTML docs page (wrong guess) — use `feed.xml`.
- **Claude Code changelog** (OFFICIAL): https://code.claude.com/docs/en/changelog/rss.xml — RSS, 15 items, **full text in `content:encoded`**, `generator=Mintlify`, newest 2026-12-16; `Cache-Control: no-store`. Also https://github.com/anthropics/claude-code/releases.atom (10 entries, newest 2026-12-16) and the commit feed for the changelog file https://github.com/anthropics/claude-code/commits/main/CHANGELOG.md.atom (20 entries).
- **Anthropic docs llms.txt** https://platform.claude.com/llms.txt (142 KB plain text) — useful index, not a feed.
- **OpenAI API changelog**: https://platform.openai.com/docs/changelog 301s to https://developers.openai.com/api/docs/changelog (HTML). The only autodiscovered feed is the stale https://developers.openai.com/rss.xml (newest 2025-07-21). `/api/docs/changelog/rss.xml` and `/changelog/rss.xml` **404**. **No changelog feed.** ChatGPT release notes https://help.openai.com/en/articles/6825453-chatgpt-release-notes are an Intercom HTML page, no feed. Community fallback: Olshansk `feed_openai_developer.xml` (developer blog, not the API changelog).
- **Gemini API changelog**: redirects to https://aistudio.google.com/docs/changelog (HTML, no feed). `changelog.xml` guess returns HTML.
- **Google Cloud release-note Atom feeds** (OFFICIAL): https://cloud.google.com/feeds/gemini-release-notes.xml (final https://docs.cloud.google.com/feeds/gemini-release-notes.xml; Atom, 30 entries, newest 2026-11-26, `<content>` present), https://cloud.google.com/feeds/vertex-ai-release-notes.xml (Atom, 30 entries), https://cloud.google.com/feeds/aiplatform-release-notes.xml (Atom, 30). `Cache-Control: no-cache, must-revalidate`.
- **OpenRouter API changelog** (OFFICIAL): https://openrouter.ai/docs/changelog/rss.xml — RSS (Mintlify), 15 items, full text, newest 2026-12-03. (`/rss`, `/announcements/rss` 404.)
- **GitHub Releases Atom** (OFFICIAL, format confirmed: Atom 1.0, 10 most recent releases, release body as HTML `<content>`): https://github.com/huggingface/transformers/releases.atom (newest 2026-12-11), https://github.com/ggml-org/llama.cpp/releases.atom (very frequent; 400 KB feed), https://github.com/vllm-project/vllm/releases.atom, https://github.com/ollama/ollama/releases.atom, https://github.com/openai/openai-python/releases.atom, https://github.com/anthropics/anthropic-sdk-python/releases.atom, https://github.com/openai/codex/releases.atom. `Cache-Control: max-age=0, private, must-revalidate` — send `If-None-Match`. GitHub REST alternative https://api.github.com/repos/ollama/ollama/releases?per_page=3 (JSON; `tag_name`, `name`, `body`, `published_at`, `html_url`, `assets`) — unauthenticated "primary rate limit for unauthenticated requests is 60 requests per hour" per IP; with a PAT "personal rate limit of 5,000 requests per hour" — https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api.
- **Microsoft Learn RSS** for doc changes: https://learn.microsoft.com/api/search/rss?search=%22Azure+OpenAI%22&locale=en-us (RSS, 100 items, `<ttl>60</ttl>`).

### Inferences
- Use `releases.atom` (no rate limit documented, ETag-friendly) rather than the REST API for release tracking; the 60 req/h unauthenticated REST cap would be exhausted by a dozen repos polled every 5 minutes.
- For OpenAI and Gemini API changelogs the only options are HTML diffing (small scraper keyed on heading anchors) or a self-hosted RSSHub route; neither was tested.

### Gaps
- No feed for OpenAI API changelog, ChatGPT release notes, Gemini API changelog, Gemini app release notes (verified negatives).
- Mintlify's RSS behaviour (item cap of 15, whether older items drop off) is UNVERIFIED beyond the observed 15-item output.

---

## Key Question 3: Status pages (Statuspage.io / incident.io / custom)

### Takeaway
Anthropic (status.claude.com) and Mistral run Atlassian Statuspage and expose the standard `/api/v2/*.json` + `history.rss|atom`; OpenAI, Cohere, Perplexity and Groq run **incident.io**, which exposes Statuspage-compatible `/api/v2/summary.json`, `/api/v2/incidents.json`, `/api/v2/status.json` plus `feed.rss`/`feed.atom` and the incident.io `/api/v1/summary` widget endpoint (but **not** `incidents/unresolved.json`); xAI/SpaceXSI has a custom page with only `feed.xml`; Google Cloud has `incidents.json` + an Atom feed but no Gemini-app-specific page.

### Cited Findings

| Provider | Endpoint (verified 2026-12-16) | Result |
|---|---|---|
| OpenAI (incident.io) | https://status.openai.com/api/v2/summary.json | JSON keys `page`, `status`, `components` (no `incidents` key). `page.name="OpenAI"`, `status={"description":"All Systems Operational","indicator":"none"}`, components incl. "Chat Completions", "Responses", "Agents", "Fine-tuning", "Embeddings", "Images", "Batch", "Audio", "Realtime", "Files". `Cache-Control: public, max-age=0, must-revalidate`. |
| | https://status.openai.com/api/v2/status.json | JSON `{page, status}` |
| | https://status.openai.com/api/v2/incidents.json | JSON `{page, incidents}` (40 KB) |
| | https://status.openai.com/api/v2/incidents/unresolved.json | **404** (not implemented by incident.io) |
| | https://status.openai.com/api/v1/summary | incident.io Widget API JSON: `page_title`, `page_url`, `ongoing_incidents`, `in_progress_maintenances`, `scheduled_maintenances`, `notices` |
| | https://status.openai.com/feed.rss (same as https://status.openai.com/history.rss) and https://status.openai.com/feed.atom | RSS/Atom, **100 items**, `content:encoded` full update text, `generator=incident.io`, newest 2026-12-16. Autodiscovered from https://status.openai.com/ |
| Anthropic (Atlassian Statuspage) | https://status.anthropic.com/api/v2/summary.json (301 to https://status.claude.com/api/v2/summary.json) | JSON keys `page`, `components`, `incidents`, `scheduled_maintenances`, `status`; `page.id="tymt9n04zgry"`, `page.name="Claude"`; components: "claude.ai", "Claude Platform on AWS", "Claude Console (platform.claude.com)", "Claude in Microsoft Foundry", "Claude API (api.anthropic.com)", "Claude Models on Google Cloud (Anthropic managed)", "Claude Code", "Claude Cowork", "Claude for Government", "Claude on Cloud Platforms". `Cache-Control: max-age=10, public, s-maxage=10` |
| | https://status.claude.com/api/v2/status.json ; https://status.claude.com/api/v2/incidents/unresolved.json | JSON OK |
| | https://status.claude.com/history.rss / https://status.claude.com/history.atom | RSS/Atom "Claude Status - Incident History", 25 items, newest 2026-12-16 |
| Google Cloud (custom) | https://status.cloud.google.com/incidents.json | JSON list (8 objects) with `id`, `number`, `begin`, `created`, `end`, `modified`, `external_desc`, `updates`, `most_recent_update`, `status_impact`, `severity`, `service_key` |
| | https://status.cloud.google.com/products.json ; https://status.cloud.google.com/en/feed.atom | JSON `{products}`; Atom (1 entry) |
| | status.gemini.google | **DNS does not resolve** (no such page) |
| xAI / SpaceXSI (custom) | https://status.x.ai/feed.xml (autodiscovered; title "SpaceXAI System Status") | RSS, **172 items**, newest 2026-12-14, description = HTML status/severity/updates; `Cache-Control: public, max-age=30`. `/api/v2/summary.json` returns 404 `{"error":{"code":"not_found"}}`; `/feed.rss` 404 |
| Mistral (Atlassian Statuspage behind Cloudflare) | https://status.mistral.ai/api/v2/summary.json ; https://status.mistral.ai/api/v2/incidents/unresolved.json | JSON OK (Statuspage schema). **HTML page returns 403 Cloudflare challenge; `history.rss` returns 401; `feed.rss` 404** |
| Hugging Face (custom) | https://status.huggingface.co/feed (also `/feed.rss`) | RSS "Status updates - Hugging Face", 25 items (served as `text/html`), newest 2026-11-13. `/api/v2/summary.json` redirects to HTML |
| Cohere (incident.io) | https://status.cohere.com/api/v2/summary.json ; https://status.cohere.com/history.rss | JSON OK; RSS valid but **0 items** |
| Perplexity (incident.io) | https://status.perplexity.com/api/v2/summary.json | JSON `{page,status,components}` |
| Groq (incident.io) | https://status.groq.com redirects to https://groqstatus.com/ ; feed https://groqstatus.com/feed.rss | RSS, 5 items, full text |
| Together AI (custom) | https://status.together.ai/feed | RSS, 4 items |
| Vercel (Statuspage) | https://www.vercel-status.com/history.rss | RSS, 25 items (relevant if the terminal is hosted on Vercel) |
| DeepSeek | https://status.deepseek.com/api/v2/summary.json | 404 `RouteNotFound` (not Statuspage; page type UNVERIFIED) |
| OpenRouter | https://status.openrouter.ai/api/v2/summary.json, /feed.rss | **403 AccessDenied (S3)** |

- Atlassian's own reference page documents the public endpoints: `summary.json` ("Get a summary of the status page, including a status indicator, component statuses"), `status.json`, `components.json`, `incidents/unresolved.json` ("Get a list of any unresolved incidents"), `incidents.json` ("Get a list of the 50 most recent incidents"), `scheduled-maintenances/upcoming.json`, `scheduled-maintenances/active.json`, `scheduled-maintenances.json`, plus "Get the Atom Feed or RSS Feed" at `/history.atom` and `/history.rss`; **no rate limit is stated** — https://metastatuspage.com/api
- incident.io documents a read-only "Widget API" at `<status page URL>/api/v1/summary` for public status pages (must be enabled by the page owner) — https://docs.incident.io/status-pages/api (found via search; not fetched directly, exact wording UNVERIFIED). The `/api/v2/*.json` Statuspage-compatible endpoints are not documented there but work on status.openai.com, status.cohere.com and status.perplexity.com.

### Inferences
- Poll `summary.json`/`status.json` every 60 s at most (Statuspage edge caches for 10 s; incident.io sets max-age=0) and the history RSS every 5 min.
- Write one Statuspage-schema parser (components[].status, incidents[].impact/status/incident_updates) and reuse it for Anthropic, Mistral, OpenAI, Cohere, Perplexity; special-case xAI (RSS only) and Google Cloud (own JSON schema).

### Gaps
- No status API/feed found for xAI beyond RSS, for DeepSeek, for the Gemini consumer app, or for OpenRouter (S3 403).
- Statuspage/incident.io publish no numeric rate limits; "no rate limit stated" is not "unlimited".

---

## Key Question 4: Research feeds (arXiv, Hugging Face Daily Papers, Papers With Code, alphaXiv, Semantic Scholar)

### Takeaway
arXiv's RSS/Atom category feeds and its query API are free, CC0-metadata, and verified working under a strict 1-request-per-3-seconds rule and once-daily updates; Hugging Face Daily Papers has a working but undocumented JSON endpoint; Papers With Code is gone (redirects to Hugging Face); Semantic Scholar's unauthenticated tier is effectively unusable (every request 429'd) and needs a free key; alphaXiv exposes no feed or API.

### Cited Findings
- **arXiv RSS/Atom** (OFFICIAL): https://rss.arxiv.org/rss/cs.AI gives RSS, **453 items** (one day's new+cross-listed submissions), ~2.5 KB per item incl. abstract, `Cache-Control: max-age=84466` (~23.5 h); https://rss.arxiv.org/atom/cs.CL gives Atom, 197 entries; combined https://rss.arxiv.org/rss/cs.AI+cs.CL+cs.LG gives RSS, **695 items**, >1.5 MB; legacy https://export.arxiv.org/rss/cs.AI still serves the same content. "Feeds are updated daily at midnight Eastern Standard Time"; combine categories with "a plus sign and another category" with a 2000-result limit (example `https://rss.arxiv.org/rss/cs.ai+q-bio.NC`); "review the Terms of Use for arXiv APIs before using the arXiv RSS feeds" — https://info.arxiv.org/help/rss.html
- **arXiv API** (OFFICIAL): `https://export.arxiv.org/api/query?search_query=cat:cs.AI&sortBy=submittedDate&sortOrder=descending&max_results=5` gives Atom, 5 entries (title, id, summary/abstract, authors, categories, published/updated, links to abs/pdf), newest 2026-12-16. (http:// redirects to https://.)
- **arXiv API terms**: "When using the legacy APIs (including OAI-PMH, RSS, and the arXiv API)" ... "make no more than one request every three seconds, and limit requests to a single connection at a time"; limits "apply to all of the machines under your control as a whole"; "You are free to use descriptive metadata about arXiv e-prints under the terms of the Creative Commons Universal (CC0 1.0) Public Domain Declaration"; "e-prints from arXiv are subject to all applicable copyright protections" and "The redistribution of e-prints requires permission from the copyright holder"; do not "Store and serve arXiv e-prints (PDFs, source files, or other content) from your servers"; "We encourage you to link to the abstract page" — https://info.arxiv.org/help/api/tou.html. robots.txt adds "Indiscriminate automated downloads from this site are not permitted", `Crawl-delay: 15`, and `Disallow: /api` on arxiv.org (the API lives on export.arxiv.org and is governed by the ToS above) — https://arxiv.org/robots.txt
- **Hugging Face Daily Papers** (OFFICIAL endpoint, **undocumented**): https://huggingface.co/api/daily_papers gives a JSON list of **50** objects with keys `paper`, `publishedAt`, `title`, `summary`, `mediaUrls`, `thumbnail`, `numComments`, `submittedBy`, `organization`, `isAuthorParticipating`; nested `paper` has `id` (arXiv id), `authors`, `publishedAt`, `submittedOnDailyAt`, `title`, `summary`, `upvotes`, `discussionId`, `projectPage`, `ai_summary`, `ai_keywords`, `ai_summary_model`, `organization`. `?date=2026-12-15` works (48 objects). No auth, no `Cache-Control`. Community docs describe `p` (page), `limit` (1-100), `date`, `sort=publishedAt|trending` and sibling endpoints `/api/papers/{id}`, `/api/papers/search`, but no official Hugging Face reference page was found — e.g. https://huggingface.co/spaces/yutohub/hf_daily_papers/blob/main/get_hf_daily_papers.py (community). RSSHub also has a `huggingface/daily-papers` route (source listing above).
- **Papers With Code**: https://paperswithcode.com/ and https://paperswithcode.com/api/v1/papers/ both **redirect to https://huggingface.co/papers/trending** — the site and API are defunct.
- **Semantic Scholar**: every unauthenticated call to `https://api.semanticscholar.org/graph/v1/paper/search?...` and `/paper/search/bulk` returned **HTTP 429** `"Too Many Requests. Please wait and try again or apply for a key for higher rate limits"` (3 attempts, incl. after a 5 s wait). Product page: unauthenticated traffic is "rate-limited to 1000 requests per second shared among all unauthenticated users"; "The introductory rate limit for an API key is 1 RPS on all endpoints"; key is requested via a form and "You will receive your private API key via email" — https://www.semanticscholar.org/product/api. Licence: "Licensee's use of S2 Data accessed via the API are separately governed by the licenses that accompany such S2 Data, such as CC BY-NC or ODC-BY"; "Licensee will include an attribution to 'Semantic Scholar' on its website or in any published materials" — https://www.semanticscholar.org/product/api/license
- **alphaXiv**: https://www.alphaxiv.org/ is a JS app with no feed autodiscovery; `/feed` redirects to the homepage; https://api.alphaxiv.org/ returns a meta-refresh to the homepage. **No public feed/API found** (UNVERIFIED whether a documented API exists behind login).
- **OpenReview**: `https://openreview.net/api/v2/notes?limit=1` returned 404 on that host; correct API host UNVERIFIED (not pursued).
- Adjacent research/discussion feeds verified: AI Alignment Forum https://www.alignmentforum.org/feed.xml (RSS, 6 items, very long full-text items, >1.5 MB); LessWrong curated https://www.lesswrong.com/feed.xml?view=curated-rss (10) and frontpage https://www.lesswrong.com/feed.xml?view=frontpage-rss&karmaThreshold=50 (10); The Gradient https://thegradient.pub/rss/ (15 items, `<ttl>60</ttl>`, **newest 2026-02-18**, slow publisher); Lil'Log https://lilianweng.github.io/index.xml (53 items, newest 2026-07-04).

### Inferences
- The arXiv RSS feeds are the right primary: one fetch per category per day (schedule ~01:00-02:00 US Eastern, after the midnight regeneration), with the 3-second spacing trivially satisfied. Use the API only for ad-hoc keyword searches, serialised with 3 s or more between calls.
- Because the HF daily_papers endpoint is undocumented, wrap it defensively (schema may change) and poll no more than hourly; the page itself is curated once per day.

### Gaps
- Official documentation and rate limits for `huggingface.co/api/daily_papers` do not exist publicly (parameters beyond `date` UNVERIFIED).
- Semantic Scholar could not be exercised without a key; free-key turnaround time unknown.
- alphaXiv API: none found.

---

## Key Question 5: Tech press, aggregators, social and news APIs

### Takeaway
Hacker News (Firebase + Algolia + hnrss) and Lobste.rs are fully open and reliable; **Reddit is not usable server-side without OAuth** (every `.rss`/`.json` request from our IP returned 429/403, robots.txt disallows everything); most major tech outlets (TechCrunch, Verge, Ars, MIT TR, Wired, Guardian, NYT, FT, Bloomberg, IEEE Spectrum, 404 Media, Axios, The Register, The Information) serve working feeds, while VentureBeat, Reuters, Perplexity, Stratechery and semianalysis.com block server fetches. Google News RSS and Bing News RSS work technically but Google's robots.txt disallows the `/rss` path; among keyed news APIs only GDELT (no key) and Currents (250/day, commercial OK) are practical, and GDELT 429'd persistently from our IP.

### Cited Findings

#### Hacker News (AGGREGATOR)
- Firebase API: base `https://hacker-news.firebaseio.com/v0/`; endpoints `/item/<id>.json`, `/user/<id>.json`, `/maxitem.json`, `/topstories` (up to 500), `/newstories` (500), `/beststories`, `/askstories`/`/showstories`/`/jobstories` (200), `/updates.json`; "There is currently no rate limit."; MIT licence file in repo — https://github.com/HackerNews/API. Verified: https://hacker-news.firebaseio.com/v0/topstories.json gives a JSON list of 500 ids; https://hacker-news.firebaseio.com/v0/item/1.json gives `{by, descendants, id, kids, score, time, title, type, url}`; `Cache-Control: no-cache`.
- Algolia HN Search API: https://hn.algolia.com/api/v1/search?query=anthropic&tags=story&hitsPerPage=3 and https://hn.algolia.com/api/v1/search_by_date?query=OpenAI&tags=story&hitsPerPage=3 give JSON `{hits, nbHits, nbPages, page, hitsPerPage, processingTimeMS, ...}`; the official page states requests from a single IP are limited to **10,000 per hour** (page is JS-rendered; figure confirmed via search snippet of https://hn.algolia.com/api). Documentation page: https://hn.algolia.com/api.
- Official RSS: https://news.ycombinator.com/rss gives RSS, 30 items (title/link/comments/pubDate), `Cache-Control: private; max-age=0`.
- hnrss (COMMUNITY): https://hnrss.org/newest?q=OpenAI gives RSS, 20 items, `Cache-Control: max-age=600`, `generator=hnrss v2.1.1` (took 7 s); https://hnrss.org/frontpage gives 20 items, `max-age=900`. Endpoints `/frontpage`, `/newest`, `/best`, `/ask`, `/show`, `/jobs`, `/newcomments`, `/item?id=`, `/user?id=`; params `q=`, `points=`, `comments=`, `count=` (default 20, "hardcoded limit of 100 entries"), `link=comments`, `description=0`; "please be extra conservative with your refresh schedule"; no licence stated — https://hnrss.github.io/

#### Reddit (AGGREGATOR) — effectively blocked
- https://www.reddit.com/r/LocalLLaMA/.rss, https://www.reddit.com/r/MachineLearning/.rss, https://www.reddit.com/r/artificial/.rss all returned **HTTP 429** with a browser UA; with a descriptive custom UA (`ai-terminal-rss-reader/0.1 ...`) and 3 s spacing: first request **404** (empty Atom "Not Found" from rss.reddit.com with `x-ratelimit-remaining: 0.0`), subsequent **429**; https://www.reddit.com/r/LocalLLaMA/.json?limit=2 returned **403 Blocked**; https://old.reddit.com/r/LocalLLaMA/.rss redirected to a login page. robots.txt: "Reddit believes in an open internet, but not the misuse of public content" ... `User-agent: *` `Disallow: /`, pointing to the Public Content Policy — https://www.reddit.com/robots.txt
- Data API Terms: "If you are interested in using the Data APIs for commercial purposes, research in excess of rate limits, or for any use that is not expressly permitted under the Data API Terms, then you will need to enter into a separate agreement with Reddit" — https://www.redditinc.com/policies/data-api-terms. The Data API Wiki (https://support.reddithelp.com/hc/en-us/articles/16160319875092-Reddit-Data-API-Wiki) and Public Content Policy returned **403** to our fetches, so the commonly cited free limit (100 QPM per OAuth client) is **UNVERIFIED** here.

#### Lobste.rs (AGGREGATOR)
- https://lobste.rs/t/ai.rss gives RSS, 25 items, `<ttl>120</ttl>`; https://lobste.rs/t/ai.json gives a JSON list of 25 with `short_id`, `created_at`, `title`, `url`, `score`, `comment_count`, `description`, `tags`, `submitter_user`. About page: "Per-tag, multi-tag and site-wide RSS feeds are available to the public" (example `programming,audio.rss`) — https://lobste.rs/about

#### Tech press feeds (PRESS) — verified

| Outlet | Feed URL | Result | Depth | Hints |
|---|---|---|---|---|
| TechCrunch AI | https://techcrunch.com/category/artificial-intelligence/feed/ | RSS (WordPress), 20 items, newest 2026-12-16 | summary (~800 B) | `Cache-Control: max-age=300`; robots.txt blocks many AI crawlers (anthropic-ai, ClaudeBot, CCBot...) but allows generic UAs — https://techcrunch.com/robots.txt |
| The Verge AI | https://www.theverge.com/rss/ai-artificial-intelligence/index.xml | **Atom**, 10 entries, full `<content>` | full | `Cache-Control: no-cache`. Site feed https://www.theverge.com/rss/index.xml (10) |
| Ars Technica AI | https://arstechnica.com/ai/feed/ | RSS, 20 items, `content:encoded` full text | full | Also https://feeds.arstechnica.com/arstechnica/technology-lab (Biz & IT) and https://feeds.arstechnica.com/arstechnica/index |
| MIT Technology Review AI | https://www.technologyreview.com/topic/artificial-intelligence/feed | RSS, 10 items, full text | full | `max-age=300`; site feed https://www.technologyreview.com/feed/ |
| WIRED AI tag | https://www.wired.com/feed/tag/ai/latest/rss | RSS, 10 items | summary | `max-age=300` |
| The Guardian AI | https://www.theguardian.com/technology/artificialintelligenceai/rss | RSS, 20 items | ~2.7 KB | `max-age=60` |
| NYT Technology | https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml | RSS, 25 items | summary | `max-age=300` |
| Financial Times AI | https://www.ft.com/artificial-intelligence?format=rss | RSS, 25 items, **`<ttl>15</ttl>`** | headline + teaser (~470 B) | paywalled articles |
| Bloomberg Technology | https://feeds.bloomberg.com/technology/news.rss (final https://www.bloomberg.com/feeds/technology/news.rss) | RSS, 20 items | ~660 B | `max-age=5`; paywalled |
| The Information | https://www.theinformation.com/feed | **Atom**, 20 entries, newest 2026-12-16 | short `<content>` (~900 B) | paywalled; `s-maxage=60`. `/articles/rss` 404 |
| IEEE Spectrum AI | https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss | RSS, 30 items, ~13 KB each | long | |
| The Decoder | https://the-decoder.com/feed/ | RSS, 10 items | ~2 KB | AI-only outlet |
| MarkTechPost | https://www.marktechpost.com/feed/ | RSS, 10 items, full text | full | `max-age=14400` |
| 404 Media | https://www.404media.co/rss/ | RSS (Ghost), 15 items, full text, `<ttl>60</ttl>` | full | |
| Axios (all) | https://www.axios.com/feeds/feed.rss (final https://api.axios.com/feed/) | RSS, 100 items, full text | full | `max-age=180`; filter by AI keywords client-side |
| The Register AI/ML | https://www.theregister.com/software/ai_ml/headlines.atom (redirects to an api.theregister.com RSS remapper) | RSS, 50 items, full text | full | newest 2026-12-08 at fetch time |
| ZDNet AI topic | https://www.zdnet.com/topic/artificial-intelligence/rss.xml | **redirects to https://www.zdnet.com/rss/news/** (general news Atom, 25) | | topic feed effectively gone |
| Engadget | https://www.engadget.com/rss.xml | RSS, 20 items, full text, `sy:updatePeriod=hourly` | full | |
| CNBC Technology | https://www.cnbc.com/id/19854910/device/rss/rss.html | RSS, 30 items, `<ttl>60</ttl>` | summary | |
| VentureBeat AI | https://venturebeat.com/category/ai/feed/ | **HTTP 429 "Vercel Security Checkpoint"** on 3 attempts | | Feedburner mirror https://feeds.feedburner.com/venturebeat/SZYF works (7 items) |
| Reuters AI | https://www.reuters.com/technology/artificial-intelligence/ | **HTTP 401** (CloudFront bot block); Reuters publishes no public RSS | | |
| Semafor Technology | https://www.semafor.com/rss/technology | 404 | | |
| AI News (artificialintelligence-news.com) | https://www.artificialintelligence-news.com/feed/ | **502** at fetch time | | reliability concern |
| SemiAnalysis | https://www.semianalysis.com/feed returns **403 "Checking your browser"**; https://newsletter.semianalysis.com/feed gives RSS (Substack), 4 items, full text | | | |
| Stratechery | https://stratechery.com/feed/ returns **403 browser check** | | | |
| BleepingComputer / The Hacker News (security context) | https://www.bleepingcomputer.com/feed/ (15), https://feeds.feedburner.com/TheHackersNews (50, `sy:updatePeriod hourly`) | RSS | summary | |

#### Newsletters and independent blogs (PRESS/COMMUNITY) — verified
- Import AI (Jack Clark) https://importai.substack.com/feed — RSS (Substack), 20 items, full text, newest 2026-12-07 (https://jack-clark.net/feed/ returns 403 browser check).
- Ben's Bites https://www.bensbites.com/feed — RSS (Substack), 20 items, full text (https://bensbites.beehiiv.com/feed 404).
- Latent Space https://www.latent.space/feed (final https://latent.space/feed) — RSS, 20 items, full text (~76 KB/item), `max-age=135`.
- Simon Willison https://simonwillison.net/atom/everything/ — Atom, 30 entries (blogmarks + entries), `s-maxage=600`; entries-only https://simonwillison.net/atom/entries/ (15).
- Zvi, "Don't Worry About the Vase" https://thezvi.substack.com/feed — 18 items, >1.5 MB feed.
- One Useful Thing https://www.oneusefulthing.org/feed (20); Interconnects https://www.interconnects.ai/feed (20); Marcus on AI https://garymarcus.substack.com/feed (20); AI as Normal Technology https://www.aisnakeoil.com/feed (redirects to https://www.normaltech.ai/feed, 20); Understanding AI https://www.understandingai.org/feed (20); Pragmatic Engineer https://newsletter.pragmaticengineer.com/feed (20); Last Week in AI https://lastweekin.ai/feed (20) — all Substack RSS, full text, `Cache-Control: no-cache`.
- Platformer https://www.platformer.news/feed (final https://www.platformer.news/rss/, Ghost, 15 items, `<ttl>60</ttl>`).
- The Neuron https://rss.beehiiv.com/feeds/N4eCstxvgX.xml (beehiiv, 20 items, full text; autodiscovered because https://www.theneurondaily.com/feed 404s).
- The Rundown AI https://www.therundown.ai/feed (50 items, summaries); AI Weekly https://aiweekly.co/issues.rss (20, `max-age=3600`); TLDR AI https://tldr.tech/api/rss/ai (20 items, `<ttl>60</ttl>`, **pubDates malformed/unsorted; one item dated 2018**).
- AINews (smol.ai) https://news.smol.ai/rss.xml — 363 items, full text, **newest 2026-09-09** (old Buttondown feed https://buttondown.com/ainews/rss is titled "AI News (MOVED TO news.smol.ai!)").
- Substack ToS forbids anyone who "'Crawls,' 'scrapes,' or 'spiders' any page, data, or portion of Substack (through use of manual or automated means)" or "Copies or stores any significant portion of the content on Substack" — https://substack.com/tos (feeds are published by Substack for readers; storing full text of many posts could brush against the second clause).

#### Google News / Bing News RSS (AGGREGATOR)
- https://news.google.com/rss/search?q=anthropic&hl=en-US&gl=US&ceid=US:en gives RSS, **103 items**, `generator=NFE/5.0`, titles suffixed " - Publisher", `<link>` is a Google redirect (`https://news.google.com/rss/articles/CBMi...?oc=5`), `Cache-Control: no-cache, no-store`. Topic-ID feed guess returned 404. **robots.txt**: `User-agent: *` `Disallow: /` with allow-lists only for `/`, `/home`, `/topics/`, `/publications/`, `/stories/`, `/about` — **`/rss` is not allowed**; CCBot/GPTBot/anthropic-ai/ClaudeBot etc. are fully disallowed — https://news.google.com/robots.txt. No Google document granting RSS use was found (UNVERIFIED).
- https://www.bing.com/news/search?q=OpenAI&format=rss gives RSS "OpenAI - BingNews", 12 items, `Cache-Control: private`. Bing robots.txt `User-agent: *` disallows many paths (`/api/`, `/images/async`, ...); the first 40 lines did not list `/news/search` (full file not reviewed, UNVERIFIED) — https://www.bing.com/robots.txt

#### Keyed news APIs (AGGREGATOR)
- **GDELT DOC 2.0** — `https://api.gdeltproject.org/api/v2/doc/doc?query=...&mode=artlist&format=json|rss&maxrecords=N&timespan=1d`: **no key**; every attempt (parallel, then single requests 6 s, 25 s and 60 s apart) returned **HTTP 429 "Please limit requests to one every 5 seconds or contact kalev.leetaru5@gmail.com for larger queries"**, so our IP appeared persistently throttled. Docs: formats `HTML/CSV/RSS/RSSArchive/JSON/JSONP/JSONFeed`; "the API only returns up 75 results by default, but this can be increased up to 250 results"; `timespan` minimum 15 minutes; date ranges "must be within the last 3 months"; CORS `*` — https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/. Terms: "all datasets released by the GDELT Project are available for unlimited and unrestricted use for any academic, commercial, or governmental use" — https://www.gdeltproject.org/about.html
- **NewsAPI.org** — Developer plan $0: "100 requests per day", "Articles have a 24 hour delay", "Search articles up to a month old", "CORS enabled for localhost", and "may be used for development and testing in a development environment only" (no production); Business $449/mo — https://newsapi.org/pricing. Verified unauthenticated call returns 401 `apiKeyMissing`.
- **GNews** — Free: "100 requests per day", "Up to 10 articles per request", "12-hour delay", "Last 30 days of historical data", content "cut to 250 characters", "Non-commercial use", CORS "localhost only"; Essential EUR 49.99/mo — https://gnews.io/pricing. Unauthenticated call returns 400 (key required).
- **Mediastack** — Free: 100 API calls **per month**, HTTPS, delayed data, non-commercial; Standard $24.99/mo — https://mediastack.com/product. Unauthenticated returns 401.
- **Currents API** — Free: 250 requests/day ("daily cap only"); "every self-service plan, including Free, allows commercial use" with attribution + link; Builder $69/mo — https://currentsapi.services/en/pricing. Unauthenticated returns 401.
- **Newsdata.io**, **TheNewsAPI** — key required (401); free-tier limits UNVERIFIED.
- **Guardian Open Platform** (official API, free key): "Developer ... Up to 1 call per second, Up to 500 calls per day, Access to article text ... Free for non-commercial usage" — https://open-platform.theguardian.com/access/

### Inferences
- A free, keyless stack (HN Firebase/Algolia, Lobste.rs, ~25 press RSS feeds, Google/Bing News RSS for keyword alerts) covers tech-press coverage without any news API; the keyed APIs add little for a single user except GDELT's multilingual breadth, which proved unreliable from our IP.
- Reddit coverage requires registering a Reddit OAuth app (script-type) and using the official API, or dropping Reddit; raw `.rss` polling from a cloud IP will fail.
- Google News RSS is the single best "any outlet mentions X" alert source, but given its robots.txt it should be used sparingly (a few keyword queries, hourly at most) and is at risk of being blocked without notice.

### Gaps
- Reddit's current free rate limits and whether RSS is permitted were not confirmable (403 on the wiki).
- GDELT could not be exercised successfully (persistent 429), so field names were not observed.
- Bing News RSS terms, Google News RSS terms, and the complete Bing robots.txt were not reviewed.
- Mastodon accounts for labs and X/Twitter alternatives: none found.

---

## Key Question 6: Legal — what feed/ToS terms say about display on a personal site

### Takeaway
Every publisher ToS reviewed permits reading/displaying its RSS content for **personal, non-commercial** purposes with attribution and a link back, forbids modification, redistribution, scraping beyond the feed, and (increasingly) any AI-training/RAG use; none grants a right to republish full text. arXiv metadata is CC0; HN API is MIT; GDELT is "unlimited and unrestricted"; RSSHub is AGPL-3.0; Olshansk feeds are MIT (the underlying article text remains the publisher's).

### Cited Findings
- **NYT**: "We allow the use of NYTimes.com RSS feeds for personal use in a news reader or as part of a non-commercial blog. We require proper format and attribution whenever New York Times content is posted on your website, and we reserve the right to require that you cease distributing NYTimes.com content." ... "Commercial use of the Service is prohibited" — https://www.nytimes.com/rss
- **Yahoo / TechCrunch** (Yahoo Terms of Service, RSS clause 2(b)(xv)): "you are only permitted to display the content that is provided in the feed, without modification," and "you must provide attribution to our source website and link to the full article on Yahoo RSS Feed content."; automated-access clause forbids "access or collect data ... from our Services using any automated means ... for any purpose without our express, prior permission"; "you may not access or reuse the Services ... for any commercial purpose" — https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html
- **Conde Nast (Ars Technica, WIRED)** User Agreement: content "available ... via Real Simple Syndication (RSS)" is "subject to the same terms, conditions, limitations and restrictions applicable to all Content"; "the Service is intended for your personal, non-commercial use only. You may not access visit, use and/or store the Service or any of its Content except for personal, noncommercial use. Non-commercial use does not include use of the Service — except with prior written consent — in connection with the development, training, fine tuning, grounding (including through retrieval-augmented generation (RAG)), of any large language model..."; you may not "store, cache, aggregate, publish, post, display, distribute ... syndicate" content except as permitted by law or in writing — https://www.condenast.com/user-agreement
- **Vox Media (The Verge)** Terms of Use: no RSS-specific clause; "you may not copy, make derivate works, resell, distribute, or make any commercial use of (other than to keep and share information for your own non-commercial purposes) any content"; prohibits use of "any 'robot,' 'spider,' 'rover,' 'scraper' or any other data-mining technology or automatic or manual process to monitor, cache, frame, mask, extract data from, copy or distribute any data from the Services" — https://www.voxmedia.com/legal/terms-of-use
- **MIT Technology Review** Terms: the terms "apply to registered users of our sites, RSS feeds, newsletters, applications"; "The Services are for personal use only." "You will not use the Services for any commercial purposes."; no "robot," "spider," "rover," "scraper," or any other data-mining technology ... to monitor, cache, frame, mask, extract data from, copy, or distribute any data from the Services" (public search engines excepted) — https://www.technologyreview.com/terms-of-service/
- **The Guardian** Terms: "Your use of the Guardian Site and Guardian Content is for your own personal and non-commercial use only"; bans any "'robot', 'bot', 'spider', 'scraper', 'crawler' or ... other automated device ... (whether for data gathering, mining, collection, reading, scraping, extraction or other purposes)" and use "for any machine learning ... and/or artificial intelligence-related purposes" or "for any text and data aggregation, analysis" without written approval — https://www.theguardian.com/help/terms-of-service. The Open Platform API is the sanctioned route (500 calls/day free, non-commercial, article text included) — https://open-platform.theguardian.com/access/
- **FT**: current RSS help page https://help.ft.com/faq/rss-feeds/ returns **404**. Archived FT copyright policy (2014-2015): you may "Download our RSS feeds and view them for your personal use"; restrictions: "only publish the feed for access via a web-based browser" and "do not use or publish the feed as part of a paid for service or for other commercial gain"; FT "currently publishes headlines and teaser text within its RSS feeds" — archived at https://webarchive.library.unt.edu/dentonfracking/20141031060627/http://www.ft.com/servicestools/help/copyright (current terms UNVERIFIED).
- **arXiv**: metadata (incl. abstracts) CC0 1.0; e-prints copyrighted; link to abstract pages; 1 request / 3 s — https://info.arxiv.org/help/api/tou.html
- **Hacker News API**: MIT licence; "There is currently no rate limit." — https://github.com/HackerNews/API
- **GDELT**: "available for unlimited and unrestricted use for any academic, commercial, or governmental use" — https://www.gdeltproject.org/about.html
- **Semantic Scholar**: data under "CC BY-NC or ODC-BY"; must "include an attribution to 'Semantic Scholar'" — https://www.semanticscholar.org/product/api/license
- **YouTube**: automated access only for "public search engines, in accordance with YouTube's robots.txt file" — https://www.youtube.com/static?template=terms; robots.txt disallows `/feeds/videos.xml` — https://www.youtube.com/robots.txt
- **Reddit**: robots.txt `Disallow: /`; Data API Terms require a separate agreement for commercial use or "research in excess of rate limits" — https://www.redditinc.com/policies/data-api-terms
- **Substack**: no crawling/scraping; no copying/storing "any significant portion of the content" — https://substack.com/tos
- **Google News**: robots.txt disallows `/rss` for all agents and blocks named AI crawlers entirely — https://news.google.com/robots.txt
- **RSSHub**: AGPL-3.0 — https://api.github.com/repos/DIYgod/RSSHub. **Olshansk/rss-feeds**: MIT — https://github.com/Olshansk/rss-feeds
- **Lab blogs**: OpenAI, DeepMind, Hugging Face and Anthropic robots.txt all `Allow: /` for every agent (https://openai.com/robots.txt, https://deepmind.google/robots.txt, https://huggingface.co/robots.txt, https://www.anthropic.com/robots.txt); their general website terms were not reviewed for RSS-specific clauses.

### Inferences
- A private, single-user, non-commercial terminal that shows headline + publisher summary + link, keeps only feed-provided text, and never trains/RAGs on it, sits inside every clause quoted above. Making the terminal public or rendering full `content:encoded` bodies of press articles would not.
- The Conde Nast and Guardian clauses explicitly exclude LLM/RAG use from "non-commercial use" — do not feed press article bodies into an LLM summariser without checking those terms.

### Gaps
- Terms for Bloomberg, CNBC, IEEE Spectrum, Axios, The Register, The Information, Google (blog.google / Google News), Microsoft (Bing News RSS), Hugging Face, OpenAI, Anthropic, Mistral website ToS were not reviewed.
- FT's current RSS terms could not be located (help page 404).

---

## Recommended integration architecture (single-user Next.js, near-zero cost)

### Takeaway
Treat everything as "feeds first": one cron-driven fetcher normalises ~60 RSS/Atom/JSON sources into a single item table with GUID de-duplication and conditional requests, and the Next.js app only reads from that table. No paid API is needed.

### Cited Findings (observed cache/TTL hints that set the polling schedule)
- Statuspage JSON `Cache-Control: max-age=10` (status.claude.com); incident.io `max-age=0`; status.x.ai `max-age=30` — poll status every 60 s.
- arXiv RSS `max-age` about 84,466 s (daily regeneration at midnight ET per https://info.arxiv.org/help/rss.html) — fetch once daily.
- Olshansk raw feeds `max-age=300`, regenerated hourly (https://github.com/Olshansk/rss-feeds) — fetch hourly.
- hnrss `max-age=600/900` and "be extra conservative" (https://hnrss.github.io/); HN Algolia 10,000 req/h/IP (https://hn.algolia.com/api) — poll 10-15 min.
- GitHub REST 60 req/h unauthenticated (https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) — prefer `releases.atom`, hourly.
- arXiv API 1 req / 3 s, single connection (https://info.arxiv.org/help/api/tou.html); GDELT 1 req / 5 s (429 body text observed).
- Explicit `<ttl>` seen: FT 15 min, Lobste.rs 120 min, 404 Media/Platformer/Gradient/TLDR/CNBC/Learn 60 min.

### Inferences (recommendation)
1. **Fetcher**: a Next.js Route Handler (`/api/cron/ingest`) triggered by a scheduler (Vercel Cron on the Hobby tier is limited; current limits UNVERIFIED) or, more flexibly, a free GitHub Actions schedule / tiny always-on box that POSTs to it every 15 min. Send a descriptive `User-Agent` (e.g. `ai-terminal/1.0 (+contact)`), `If-None-Match`/`If-Modified-Since`, a 20 s timeout and a ~2 MB body cap (several feeds exceed 1 MB: arXiv combined, SemiAnalysis, Zvi, Alignment Forum, AWS ML, OpenAI news).
2. **Parsing**: `rss-parser` or `feedsmith` (handles RSS 2.0, Atom, `content:encoded`, odd content-types like Mistral's `text/plain`); JSON sources (HN, Statuspage, HF daily papers, Bluesky, Lobste.rs) via plain `fetch`.
3. **Storage**: SQLite (Turso/libSQL free tier) or Neon Postgres free tier; table `items(guid PK, source, title, url, published_at, summary, raw_json)`, plus `sources(id, url, etag, last_modified, last_ok, fail_count)`.
4. **Schedules**: status 1 min; HN/press 15 min; lab blogs 30 min; Olshansk + GitHub releases 60 min; newsletters 6 h; arXiv daily at 06:00 UTC; Google News keyword RSS hourly (few queries).
5. **Reliability**: expect Cloudflare/Vercel challenges from a cloud IP (observed on VentureBeat, Perplexity, SemiAnalysis, Stratechery, rsshub.app, Mistral status HTML, Reddit); implement per-source circuit breakers and surface "source stale since ..." in the UI.
6. **Gap fillers**: self-host RSSHub (Docker, AGPL-3.0) only if you need Meta AI / Perplexity / xAI feeds; otherwise the Olshansk feeds + an Anthropic sitemap differ cover the missing labs for free.
