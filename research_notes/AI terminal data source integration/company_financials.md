# AI Company Information, Financial Metrics and Funding Announcements — Data Source Catalogue

Research date: 2026-12-16. Scope: company profiles, founding dates, headcount, valuations, funding rounds, public-company financials (NVDA/MSFT/GOOGL/META/AMZN/ORCL/AMD/AVGO/TSM), private-company signals, for a single-user non-commercial Next.js terminal. Every endpoint below was either fetched live during this session ("VERIFIED LIVE") or read from the vendor's own documentation ("VERIFIED DOC"). Anything else is marked UNVERIFIED. Tags: OFFICIAL (vendor/issuer), GOVERNMENT, COMMUNITY, AGGREGATOR.

---

## Key Question 1: Public-company financials for free (SEC EDGAR + market-data vendors)

### Takeaway
SEC EDGAR's data.sec.gov JSON APIs are the only source that is simultaneously free, keyless, authoritative, real-time and licence-unencumbered for US-listed AI companies; they should be the primary financials backbone. Every commercial "free tier" market-data API (Alpha Vantage, FMP, Finnhub, Massive/Polygon, Twelve Data, Marketstack, EODHD) is licensed for personal/internal non-display use only, with daily caps between 20 and 800 requests — adequate for a single-user terminal for prices, but their ToS generally forbid redistribution, and several forbid even internal "display" on free plans.

### Cited Findings

**SEC EDGAR data APIs — GOVERNMENT — VERIFIED DOC + LIVE**
- Endpoints (exact, from SEC docs): `https://data.sec.gov/submissions/CIK##########.json`; `https://data.sec.gov/api/xbrl/companyconcept/CIK##########/us-gaap/AccountsPayableCurrent.json`; `https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json`; `https://data.sec.gov/api/xbrl/frames/us-gaap/AccountsPayableCurrent/USD/CY2019Q1I.json`; bulk ZIPs `https://www.sec.gov/Archives/edgar/daily-index/xbrl/companyfacts.zip` and `https://www.sec.gov/Archives/edgar/daily-index/bulkdata/submissions.zip` — [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- "These APIs do not require any authentication or API keys to access." "data.sec.gov does not support Cross Origin Resource Scripting (CORS)." JSON "updated throughout the day, in real time, as submissions are disseminated"; submissions delay typically <1 s, XBRL <1 min; bulk ZIPs "updated and republished nightly at approximately 3:00 a.m. ET" — [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Submissions JSON contains metadata (current/former names, exchanges, tickers) plus filing history "covering at least one year or up to 1,000 of the most recent filings"; older filings in additional JSON files. Frames support `CY####`, `CY####Q#`, `CY####Q#I` periods. XBRL APIs cover only standard taxonomies (us-gaap, ifrs-full, dei, srt) for forms 10-Q, 10-K, 8-K, 20-F, 40-F, 6-K and variants — [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Live check of `https://data.sec.gov/submissions/CIK0001045810.json` (NVIDIA): top-level keys observed: `cik, entityType, sic, sicDescription, ownerOrg, insiderTransactionForOwnerExists, insiderTransactionForIssuerExists, name, tickers, exchanges, ein, lei, description, website, investorWebsite, category, fiscalYearEnd, stateOfIncorporation, stateOfIncorporationDescription, addresses, phone, flags, formerNames, filings`; `filings.recent` arrays include `accessionNumber, filingDate, reportDate, acceptanceDateTime, act, form, fileNumber, filmNumber, items` (later columns such as `primaryDocument` were beyond the fetcher's 100k-char window). Values: name "NVIDIA CORP", tickers NVDA, exchanges Nasdaq, fiscalYearEnd 0131; latest filing Form 144 filed 2026-12-14 — [data.sec.gov submissions](https://data.sec.gov/submissions/CIK0001045810.json)
- Live check of `https://data.sec.gov/api/xbrl/companyconcept/CIK0001045810/us-gaap/Revenues.json`: top-level keys `cik, taxonomy, tag, label, description, entityName, units`; each fact has `start, end, val, accn, fy, fp, form, filed, frame` (frame only on some). Most recent fact: end 2026-10-25, val 115,844,000,000, form 10-Q, filed 2026-12-09 — [data.sec.gov companyconcept](https://data.sec.gov/api/xbrl/companyconcept/CIK0001045810/us-gaap/Revenues.json)
- Ticker→CIK map `https://www.sec.gov/files/company_tickers.json`: object keyed by index with `cik_str, ticker, title`. Observed: NVDA 1045810; MSFT 789019; GOOGL 1652044; META 1326801; AMZN 1018724; ORCL 1341439; AMD 2488; AVGO 1730168 (TSM not in the first 100k chars; UNVERIFIED) — [company_tickers.json](https://www.sec.gov/files/company_tickers.json)
- Fair-access policy: "no more than 10 requests per second" per user "regardless of the number of machines used to submit requests"; "we reserve the right to block IP addresses that submit excessive requests"; "The SEC does not allow 'unclassified' bots or automated tools to crawl the site"; no technical support for scripted downloads — [SEC Developer Resources](https://www.sec.gov/about/developer-resources)
- Required headers (Developer FAQ sample): `User-Agent: Sample Company Name AdminContact@<sample company domain>.com`; `Accept-Encoding: gzip, deflate`; `Host: www.sec.gov`; "our current maximum access rate is 10 requests per second" — [SEC Webmaster FAQ](https://www.sec.gov/os/webmaster-faq)
- Other bulk resources: daily index `https://www.sec.gov/Archives/edgar/daily-index/`, full index `https://www.sec.gov/Archives/edgar/full-index/`, daily feed tarballs `https://www.sec.gov/Archives/edgar/Feed/` — [SEC Developer Resources](https://www.sec.gov/about/developer-resources)

**EDGAR RSS/Atom feeds — GOVERNMENT — VERIFIED LIVE**
- Latest-filings feed (all filers, filterable by form type): `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=10-k&company=&dateb=&owner=include&start=0&count=40&output=atom` (official example for 10-K) — [SEC RSS feeds](https://www.sec.gov/about/rss-feeds)
- Per-company Atom feed pattern verified live: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001045810&type=8-K&dateb=&owner=include&count=10&output=atom` → feed title "NVIDIA CORP (0001045810)", company-info block with cik, conformed-name, SIC 3674, state DE, fiscal-year-end 0131, addresses; 10 entries each with `title, link, updated, id, summary, category(term=8-K)` and content fields `accession-number, filing-type, filing-date, form-name, items-desc, size, film-number, file-number, act, filing-href, xbrl_href`; latest 8-K filed 2026-12-09 — [EDGAR company Atom feed](https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001045810&type=8-K&dateb=&owner=include&count=10&output=atom)
- SEC press releases RSS `https://www.sec.gov/news/pressreleases.rss`; interactive data feeds page `https://www.sec.gov/structureddata/rss-feeds` — [SEC RSS feeds](https://www.sec.gov/about/rss-feeds)

**EDGAR Full-Text Search (efts) — GOVERNMENT — VERIFIED LIVE**
- UI: `https://www.sec.gov/edgar/search/` — "Find keywords and phrases in more than 20 years of EDGAR filings", filterable "by date, company, person, filing category, or location" — [SEC search-and-access](https://www.sec.gov/edgar/search-and-access)
- Undocumented-but-live JSON backend: `https://efts.sec.gov/LATEST/search-index?q=%22Anthropic%22&forms=D` returned Elasticsearch-style JSON with top-level `took, timed_out, _shards, hits, aggregations, query`; `hits.total.value` = 124; each `_source` has `ciks, period_ending, file_num, display_names, xsl, schema_version, sequence, root_forms, file_date, biz_states, sics, form, adsh, film_num, biz_locations, file_type, file_description, inc_states, items`. First hits: "Anthropic Capital Fund, LP (CIK 0001931731)" D/A 2024-01-04; "Hiive Anthropic Series VII a Series of Hiive Anthropic LLC (CIK 0002065512)" D 2025-04-25 — [efts.sec.gov](https://efts.sec.gov/LATEST/search-index?q=%22Anthropic%22&forms=D). Note: the SEC does not document this endpoint on its API page; treat as unofficial/subject to change.

**Market-data vendors (prices, market cap, ratios) — AGGREGATOR/OFFICIAL vendor docs**
- Alpha Vantage: "25 API requests per day" on free key; "unlimited API requests for verified open-source or educational projects"; realtime/15-min-delayed US data "premium-only" — [Alpha Vantage support](https://www.alphavantage.co/support/). ToS: licence is "for personal, non-commercial use"; "commercial use" includes using it "as or on behalf of a corporation" or providing information "that allows individuals or entities other than User to access information directly or indirectly" — [Alpha Vantage ToS (PDF)](https://www.alphavantage.co/terms_of_service/)
- Financial Modeling Prep (FMP): pricing/docs/ToS pages returned HTTP 403 to the fetcher. Via FMP's own pages surfaced in search: free Basic plan = 250 API calls/day, end-of-day data, 5 years history; over-limit returns HTTP 429; paid tiers are per-minute (Starter ~300/min, Premium ~750/min, Ultimate ~3,000/min); "Many endpoints are limited to a fixed symbol set or unavailable" on free — [FMP: what happens when you hit your limit](https://site.financialmodelingprep.com/insights/platform/what-happens-when-you-hit-your-fmp-api-limit); [FMP pricing (markdown)](https://site.financialmodelingprep.com/api/pricing-md). Bandwidth cap (~500 MB/30 days) is third-party-reported — [apis.io](https://apis.io/rate-limits/financialmodelingprep/financialmodelingprep-rate-limits/) — UNVERIFIED.
- Finnhub: ToS — "All plan listed on Finnhub website is strictly for personal use unless explicitly stated otherwise"; "Personal plan can't be used by any business even internally without a written approval"; "You hereby agree to not redistribute or share access to data or derived results"; "All data must be deleted should your subscription to that data ends" — [Finnhub ToS](https://finnhub.io/terms-of-service). Free-tier limit of 60 calls/minute is from secondary sources only (pricing page is JS-rendered and returned no text) — [IBKR Campus](https://www.interactivebrokers.com/campus/ibkr-quant-news/exploring-the-finnhub-io-api/) — UNVERIFIED on official page.
- Massive (formerly Polygon.io; `polygon.io/pricing` 301-redirects to `massive.com/pricing`): Stocks Basic $0, "5 API calls per minute", 2 years history, end-of-day; "Individual use only" on plans; standalone "Financials & Ratios" $29/month; Stocks Advanced $199/month — [Massive pricing](https://massive.com/pricing); [Massive KB: request limit](https://massive.com/knowledge-base/article/what-is-the-request-limit-for-massives-restful-apis); [Massive KB: previous-day data on Basic](https://massive.com/knowledge-base/article/on-the-free-basic-plan-when-can-i-pull-the-previous-trading-days-data)
- Twelve Data: Basic plan 8 credits/minute, "The daily API limit of 800 applies to the free Basic plan only"; Basic marked "No" for profile, dividends, splits, earnings, statistics, income statement, balance sheet, cash flow; Basic is "Internal non-display usage" and "not licensed for commercial use"; Grow from $29/mo — [Twelve Data pricing](https://twelvedata.com/pricing)
- Marketstack: Free "100 Requests / mo", "End-of-Day Data", "1 Year History", "Non-Commercial Use"; Basic $9.99/mo (10,000 req/mo, commercial use) — [Marketstack product](https://marketstack.com/product)
- EOD Historical Data (EODHD): "Once you register you get 20 free API calls per day", 20 requests/minute, 1 year EOD, 15-min delayed; fundamentals not included free; Fundamentals feed $59.99/mo — [EODHD pricing](https://eodhd.com/pricing)
- Stooq (`https://stooq.com/q/d/l/?s=nvda.us&i=d`): the fetcher received an empty body. Third parties report an "undisclosed daily quota" with over-limit text "Exceeded the daily hits limit" and no official terms page — [apis.io Stooq](https://apis.io/apis/stooq/stooq-q-api/); [pystooq](https://github.com/wegar-2/pystooq) — UNVERIFIED, no licence found.
- Yahoo Finance (yfinance): Yahoo's own ToS was not retrieved; secondary sources quote Yahoo's terms as prohibiting "robots, spiders, crawlers, scrapers, or other automated means or interface not provided by us to access the Services or extract data", and report HTTP 429 blocking in 2026 — [Scrapfly guide](https://scrapfly.io/blog/guide-to-yahoo-finance-api/); [legalunitedstates.com](https://legalunitedstates.com/?p=43523). Not recommended.

### Inferences
- For the public AI bellwethers, build on EDGAR: `company_tickers.json` (ticker→CIK, refresh weekly), `submissions/CIK.json` (profile + filing list, refresh daily or when the company Atom feed changes), `companyfacts/CIK.json` (all XBRL facts, refresh after each 10-Q/10-K; it is large, several MB per company, so cache to disk/DB), `frames` for cross-company comparisons (e.g. `us-gaap/Revenues/USD/CY2025Q3`). Poll the per-company Atom feed every 10–15 minutes server-side; 8-K Item 2.02 filings carry earnings releases.
- SEC requests must be server-side (no CORS), carry the declared User-Agent, be gzip-enabled and stay well under 10 req/s; a Next.js route handler or cron job with a small token bucket satisfies this.
- Share price/market cap is the only thing EDGAR lacks. Any one free vendor suffices for ~10 tickers refreshed daily: Massive Basic (5/min, EOD, "individual use only") or FMP Basic (250/day) or Alpha Vantage (25/day). All three licences are compatible with a private single-user display but not with publishing the data; Twelve Data Basic is explicitly "non-display" and so is the least suitable even privately.
- Avoid Yahoo scraping and Stooq for anything that must be reliable; both lack usable licences.

### Gaps
- Could not confirm the remaining `filings.recent` columns (`primaryDocument`, `isXBRL`, `size`) or the `filings.files` array from the live JSON because the response exceeded the fetcher window; SEC's doc page does state additional filing JSON files exist.
- FMP's official pricing, docs and ToS pages block automated fetches (403); exact free-plan bandwidth and the personal/commercial clause remain UNVERIFIED.
- Finnhub's official per-minute limit for the free tier is UNVERIFIED (only secondary sources).
- Stooq's terms of use and quota are not published anywhere I could find.

---

## Key Question 2: Private AI company funding rounds and valuations

### Takeaway
There is no free, licensed, machine-readable source of private funding rounds in 2026: Crunchbase has closed its Basic API and sells API access only through sales with a licence that forbids display outside the Order Form; Dealroom's API is by request/credit-metered; Tracxn and PitchBook are enterprise-priced. The only legally clean free signals are Wikidata (CC0: investors P1951, employees P1128, revenue P2139, no round-level data), SEC Form D filings via EDGAR full-text search (reliable for US entities that file, but issuer naming is messy and amounts are not in the search index), the YC OSS directory (Y Combinator companies only), and news RSS feeds (handled by the news researcher).

### Cited Findings

**Crunchbase — AGGREGATOR — VERIFIED DOC**
- "We are no longer offering our Basic API"; existing keys viewable but "you will no longer be able to regenerate new ones" — [Crunchbase Basic (legacy)](https://data.crunchbase.com/docs/crunchbase-basic.md)
- Base URL `https://api.crunchbase.com/v4/data/`; auth via `X-cb-user-key` header (or `user_key` query param); "200 requests per minute per key"; "3 requests in progress at the same time per key"; "API access is available through" the Crunchbase sales team; described as read-only "for approved developers" — [Crunchbase API essentials](https://data.crunchbase.com/docs/api-essentials.md)
- Packages: Firmographics; Core Financials ("funding stages, aggregate and latest funding information, and investor details"); Advanced Financials ("round-by-round funding histories"); Insights; Predictions. No pricing or trial published — [API packages overview](https://data.crunchbase.com/docs/api-packages-overview.md)
- Licence: "Except as expressly and unambiguously authorized in Licensee's Order Form, Licensee may not" display, publish, distribute or sublicense Crunchbase Materials; on termination "Licensee shall destroy and remove from all computers, hard drives, networks" with officer certification within ten days; audit right for one year — [Crunchbase data access terms](https://data.crunchbase.com/docs/data-access-terms.md)
- Crunchbase does not publish API prices; third-party price claims conflict — [ZoomInfo review](https://pipeline.zoominfo.com/sales/crunchbase-api); [dev.to](https://dev.to/agenthustler/crunchbase-api-in-2026-free-tier-gone-what-startup-data-hunters-do-now-1177) (both secondary).

**Dealroom — AGGREGATOR — VERIFIED DOC**
- "The Dealroom API returns the companies, investors, people and funding rounds behind dealroom.co as JSON"; access via a request form ("Tell us who you are and what you want to build"); "Search and reference lookups are free"; other calls draw credits; "During open beta the prices below are placeholders and may change"; company fields: "Funding, valuations, revenue, headcount, web traffic, patents and open jobs" — [Dealroom API](https://dealroom.co/api)
- Credits: summary view 1 credit/record, full profile 2 credits/record (`/data/companies/{id}` always full), analytics ~5/query (example); "A team with no subscription gets its credits from Dealroom when it gets API access"; no licence text on page — [Dealroom developers: credits](https://developers.dealroom.co/concepts/credits)

**Tracxn — AGGREGATOR — secondary only**
- No published API pricing; "Data Solutions" (API/data dumps) are custom licences; free "Lite" plan is personal web use, not API; some API customers reportedly pay >$50k/yr — [privateequitylist.com](https://privateequitylist.com/intelligence/tracxn-pricing); [Tracxn pricing](https://tracxn.com/pricing) — API free tier UNVERIFIED/none found.

**PitchBook — AGGREGATOR — UNVERIFIED**
- Not fetched in this session; no free tier is known. Treat as unavailable.

**Wikidata — COMMUNITY — VERIFIED LIVE**
- Live SPARQL on OpenAI (Q21708200) returned: founder (P112) 11 QIDs; logo image (P154) "OpenAI logo 2025 (wordmark).svg"; headquarters location (P159) Q62; CEO (P169) Q7407093; inception (P571) 2015-12-08; official website (P856); employees (P1128) 4500; owner of (P1830); investor (P1951) 6 QIDs; total revenue (P2139) 25000000000; total assets (P2403) 22678253; social media followers (P8687). No Crunchbase ID, LEI or CIK on this item — [query.wikidata.org live result](https://query.wikidata.org/sparql?format=json&query=SELECT%20%3Fp%20%3FpLabel%20%3Fv%20WHERE%20%7B%20VALUES%20%3Fitem%20%7B%20wd%3AQ21708200%20%7D%20%3Fitem%20%3Fprop%20%3Fv%20.%20%3Fp%20wikibase%3AdirectClaim%20%3Fprop%20.%20FILTER(%3Fp%20IN%20(wd%3AP571%2Cwd%3AP159%2Cwd%3AP1128%2Cwd%3AP2139%2Cwd%3AP112%2Cwd%3AP169%2Cwd%3AP856%2Cwd%3AP154%2Cwd%3AP2088%2Cwd%3AP1278%2Cwd%3AP5531%2Cwd%3AP2769%2Cwd%3AP2403%2Cwd%3AP8687%2Cwd%3AP1830%2Cwd%3AP1951))%20SERVICE%20wikibase%3Alabel%20%7B%20bd%3AserviceParam%20wikibase%3Alanguage%20%22en%22.%20%7D%20%7D)
- WikiProject Companies property list confirms: inception P571, headquarters location P159 (with coordinate location P625 on the HQ item), employees P1128, total revenue P2139, net profit P2295, market capitalization P2226, total assets P2403, owned by P127, founder P112, CEO P169, official website P856, logo image P154, stock exchange P414 with ticker symbol P249 qualifier, Crunchbase organization ID P2088, Legal Entity Identifier P1278, OpenCorporates organization ID P1320, Companies House company ID P2622, Central Index Key P5531. The page lists no "total funding", "valuation" or "funding round" property — [Wikidata:WikiProject Companies/Properties](https://www.wikidata.org/wiki/Wikidata:WikiProject_Companies/Properties)
- Note: Wikidata financial values carry no currency/unit in the truthy (`wdt:`) projection; units and point-in-time qualifiers require querying full statements (`p:`/`psv:`), and the OpenAI "total assets 22678253" value is implausible as USD and illustrates data-quality risk — inference from the live result above.

**SEC Form D via EDGAR — GOVERNMENT — VERIFIED LIVE**
- Full-text search with `forms=D` works and returns 124 hits for "Anthropic", but hits are dominated by SPV/feeder vehicles ("Hiive Anthropic Series VII…", "Anthropic Capital Fund, LP") rather than the operating company — [efts.sec.gov](https://efts.sec.gov/LATEST/search-index?q=%22Anthropic%22&forms=D)
- The search index `_source` does not contain offering amounts; those are inside each filing's primary XML document — observed from the field list above (amount fields in Form D XML were not fetched: UNVERIFIED).

**Y Combinator OSS API — COMMUNITY — VERIFIED DOC**
- Endpoints: `https://yc-oss.github.io/api/companies/all.json`, `/companies/top.json`, `/companies/hiring.json`, `/companies/nonprofit.json`, etc. Fields: `id, name, slug, former_names, small_logo_thumb_url, website, all_locations, long_description, one_liner, team_size, highlight_black, highlight_latinx, highlight_women, industry, subindustry, launched_at, tags, top_company, isHiring, nonprofit, batch, status, industries, regions, stage, app_video_public, demo_day_video_public, app_answers, question_answers, url, api`; data fetched "in a GitHub Actions workflow that runs every day" from YC's Algolia index, "does not scrape the Y Combinator website" — [yc-oss/api](https://github.com/yc-oss/api). No LICENSE file found (`/main/LICENSE` 404) — licence UNVERIFIED; YC's own data terms apply.

**Open datasets — COMMUNITY**
- "AI Startup Funding Rounds 2021-2026" (Fliar BI) on Mendeley Data: sample of 5,000 of 8,122 rounds with stage, amount, lead investor; licence CC BY-NC 4.0; also mirrored on Kaggle/Hugging Face/Zenodo — [Mendeley Data](https://data.mendeley.com/datasets/p53tv2j78f). Static snapshot, not auto-refreshing.
- TechCrunch maintains running web lists of US AI startups raising $100M+ (HTML, not an API) — [TechCrunch](https://techcrunch.com/2025/11/26/here-are-the-49-us-ai-startups-that-have-raised-100m-or-more-in-2025/)

### Inferences
- A private terminal can realistically only get round-level valuations by (a) manually curating a small JSON/YAML table of the ~30 labs that matter, seeded from news, or (b) LLM/regex extraction from news RSS items ("raised $X at $Y valuation"), stored as "reported" with the article link as provenance. Both are free and lawful; neither is complete.
- Wikidata is the best free automatic source for investor lists (P1951), headcount (P1128), revenue (P2139) and identifiers, refreshed weekly via one SPARQL query over a VALUES list of QIDs; always fetch statement qualifiers (point in time P585, currency unit) rather than truthy values.
- Form D monitoring is useful as an "a raise happened" alert (Form D is due within 15 days of first sale) but requires an entity-name allowlist to filter out secondary-market SPVs. The signal is strongest for companies that incorporate in the US and actually file; many large AI labs raise under exemptions and their Form D names may differ from brand names.
- Crunchbase/Dealroom/Tracxn/PitchBook should be excluded from the architecture: no free tier, sales-only, and licences that prohibit display beyond the contract.

### Gaps
- No Wikidata property for total funding or valuation was found; a dedicated search of the full property list was not done beyond the WikiProject page.
- Form D XML field names (e.g. `totalOfferingAmount`, `totalAmountSold`) were not verified live.
- PitchBook and CB Insights terms were not fetched.
- The yc-oss repository's licence is unknown (no LICENSE file at the expected path).

---

## Key Question 3: Company metadata (profiles, founding dates, HQ, identifiers, logos, public model counts)

### Takeaway
Wikidata (CC0) + Wikipedia REST summaries (descriptions/thumbnails) + GLEIF (CC0, keyless, verified live, includes HQ addresses) form a free, redistributable metadata core; Companies House is free and keyed for UK entities; OpenCorporates is free only for share-alike "Permitted Users" with strict attribution and is a poor fit for a private terminal. Clearbit's logo API is dead (sunset December 2025); Brandfetch (1M req/month, hotlink-only) or Logo.dev (500k/month, storage allowed) replace it. Hugging Face's public org endpoint returns model/dataset/follower counts without a key.

### Cited Findings

**Wikidata access & limits — COMMUNITY — VERIFIED DOC**
- Access methods: Special:EntityData (JSON/RDF/Turtle/JSON-LD), SPARQL at `query.wikidata.org/sparql` (GET or POST), Action API `wikidata.org/w/api.php` (JSON entity retrieval "limited to up to 50 entities per request"), Wikibase REST API, dumps; licence: structured data in main/Property/Lexeme/EntitySchema namespaces "is available under the Creative Commons CC0 License" — [Wikidata:Data access](https://www.wikidata.org/wiki/Wikidata:Data_access)
- WDQS limits: query deadline "set to 60 seconds"; each client (user agent + IP) gets 60 seconds of processing time per 60 seconds; 30 error queries per minute; "5 parallel queries per IP"; over-limit → HTTP 429 with `Retry-After`; repeat offenders can be temporarily banned; clients without a proper User-Agent "may be blocked completely"; JSON via `format=json` or `Accept: application/sparql-results+json`; GET recommended for small queries (cached), POST for large — [WDQS User Manual](https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual)
- Wikimedia User-Agent policy: format `<client name>/<version> (<contact information>) <library/framework name>/<version>`; generic agents ("curl", "Python-urllib") discouraged; missing/generic UA may "fail with an HTTP 403 error"; scripts without contact "may be blocked without notice" — [WMF User-Agent policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy)

**Wikipedia REST summary — COMMUNITY — VERIFIED LIVE**
- `https://en.wikipedia.org/api/rest_v1/page/summary/OpenAI` returns JSON with `title, displaytitle, wikibase_item ("Q21708200"), thumbnail.source, originalimage.source, description, extract, extract_html, content_urls, timestamp` (no coordinates on this page) — [Wikipedia REST](https://en.wikipedia.org/api/rest_v1/page/summary/OpenAI). Wikipedia article text licence (CC BY-SA) was not fetched in this session — see Wikimedia Terms of Use (UNVERIFIED here).

**GLEIF LEI API — OFFICIAL (non-profit registry) — VERIFIED LIVE**
- `https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]=Anthropic&page[size]=2` returned JSON:API with `meta.pagination {currentPage, perPage, from, to, total (24), lastPage}`; record attributes: `lei; entity.legalName.name/.language; entity.otherNames; entity.legalAddress.{language,addressLines,addressNumber,addressNumberWithinBuilding,mailRouting,city,region,country,postalCode}; entity.headquartersAddress.{same}; entity.registeredAt.id; entity.registeredAs; entity.jurisdiction; entity.category; entity.legalForm.id; entity.status; entity.creationDate; entity.subCategory; registration.{initialRegistrationDate,lastUpdateDate,status,nextRenewalDate,managingLou,corroborationLevel,validatedAt.id,validatedAs}; bic, mic, ocid, qcc, spglobal, permid…`; relationships `managing-lou, lei-issuer, direct-parent, ultimate-parent, isins`. First record legalName "ANTHROPIC, PBC" — [api.gleif.org live](https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]=Anthropic&page[size]=2)
- Terms: "The data available through the Access Service are provided under the CC0 licence"; Access Service is free; users must "refrain from trying to circumvent technical restrictions"; must not imply GLEIF endorsement; liquidated damages "CHF 100'000 for any single case of non-compliance" — [LEI Data Terms of Use](https://www.gleif.org/en/meta/lei-data-terms-of-use)
- Docs link `https://api.gleif.org/docs` redirects to a Postman documenter page that did not render for the fetcher; no official rate limit found. A third-party page claims "60 requests per minute per user" — [aiagentstore.ai](https://aiagentstore.ai/services-for-ai-agents/gleif) — UNVERIFIED.

**Companies House Public Data API (UK) — GOVERNMENT — VERIFIED DOC**
- Base `https://api.company-information.service.gov.uk`; HTTP Basic auth: "the Companies House API takes the username as the API key and ignores the password"; example `curl -u my_api_key: https://api.company-information.service.gov.uk/company/00000006` — [Authorisation guide](https://developer-specs.company-information.service.gov.uk/guides/authorisation)
- "You can make up to 600 requests within a five-minute period"; excess → 429 for the rest of the window; "We reserve the right to ban without notice applications that regularly exceed or attempt to bypass the rate limits" — [Rate limiting](https://developer-specs.company-information.service.gov.uk/guides/rateLimiting); [Developer guidelines](https://developer.company-information.service.gov.uk/developer-guidelines)
- `GET /company/{companyNumber}` → companyProfile fields include `company_name, company_number, company_status, company_status_detail, date_of_creation, date_of_cessation, registered_office_address, sic_codes, type, subtype, jurisdiction, accounts, confirmation_statement, previous_company_names, has_charges, has_insolvency_history, links, etag…` — [companyProfile resource](https://developer-specs.company-information.service.gov.uk/companies-house-public-data-api/resources/companyprofile?v=latest)
- Licence: developer pages only show "© Crown copyright"; Companies House states its material is Crown copyright published under OGL v3.0 "unless stated otherwise", while a 2014 FOI response said the Free Data Product was not OGL — [CH public task & copyright](https://www.gov.uk/government/publications/companies-house-accreditation-to-information-fair-traders-scheme/public-task-copyright-and-crown-copyright); [Disc Log 362 (2014)](https://assets.publishing.service.gov.uk/media/5a7f6e7f40f0b6230268f75c/Disc_Log_362__Enquiry_regarding_Companies_House_Free_Company_Data_Product-ver0.2.pdf). Exact API data licence: unresolved.

**OpenCorporates — AGGREGATOR — VERIFIED DOC**
- API `https://api.opencorporates.com/v0.4/...`, `?api_token=`; "free if you are going to be using the data in an open data project or product"; default "200 requests per month and 50 per day"; endpoints `companies/search?q=`, `companies/:jurisdiction_code/:company_number`, `officers/search`; fields `name, incorporation_date, company_type, current_status, registered_address_in_full, registered_address, officers[]` — [OpenCorporates API reference](https://api.opencorporates.com/documentation/API-Reference)
- Terms: database "licensed under the Open Database License"; "Use of any data must be accompanied by a hyperlink reading 'from OpenCorporates'" linking to the homepage or the record; attribution "no smaller than 70% of the largest font relating to the information or 7px"; share-alike keys "free of charge to Permitted Users" — "journalists, NGOs and academics who are conducting public benefit research"; "All share-alike API keys will require evidence (for example, the URL of the service or website)"; scraping prohibited: "Using any automated system (e.g. scraping) to extract data for any purpose other than search engine indexation" — [OpenCorporates terms of use](https://opencorporates.com/terms-of-use-2/)

**Logos — OFFICIAL vendor docs**
- Clearbit Logo API (`logo.clearbit.com`) sunset: HubSpot changelog gives 8 December 2025; earlier notices said 1 December 2025; HubSpot recommends Logo.dev — [HubSpot changelog](https://developers.hubspot.com/changelog/upcoming-sunset-of-clearbits-free-logo-api); [HubSpot community](https://community.hubspot.com/t/clearbit-logo-api-will-be-sunset-on-december-1-2025/134244)
- Brandfetch Logo API: `https://cdn.brandfetch.io/domain/example.com?c=<clientId>` (plus size/theme path segments); "every request must include your unique client ID"; "completely free up to 1M monthly requests"; "No 'powered by' badge required"; "you must hotlink the logos we serve rather than caching them"; "Logo API is for use within your own product" — [Brandfetch Logo API](https://brandfetch.com/developers/logo-api)
- Logo.dev: free plan 500,000 Logo CDN requests/month, 500/min per account, 100/min per IP; images from `img.logo.dev`; "you can store anything the Logo.dev API returns, logo files included"; attribution "Logos provided by Logo.dev" required only for commercial projects on the free plan ("Personal projects don't") — [Logo.dev pricing](https://www.logo.dev/pricing)
- Google favicon service (`https://www.google.com/s2/favicons?domain=...&sz=128`): no official documentation or terms found; third parties describe it as undocumented/unsupported with no published rate limits; returns PNG, nearest available size, 404+globe when missing — [Logo.dev on Google favicon API](https://www.logo.dev/docs/google-favicon-api); [dev.to](https://dev.to/derlin/get-favicons-from-any-website-using-a-hidden-google-api-3p1e) — UNVERIFIED/unofficial.
- Wikidata P154 logo image gives a Wikimedia Commons filename (e.g. "OpenAI logo 2025 (wordmark).svg") usable via Commons under each file's own licence — from the live SPARQL result above.

**Hugging Face Hub API — OFFICIAL — VERIFIED LIVE**
- `https://huggingface.co/api/organizations/openai/overview` → `{_id, avatarUrl, fullname "OpenAI", name "openai", isVerified true, isFollowing, plan "plus", numUsers 73, numModels 39, numSpaces 6, numDatasets 16, numKernels, numBuckets, numPapers 7, numFollowers 45746}` — [HF org overview](https://huggingface.co/api/organizations/openai/overview)
- `https://huggingface.co/api/models?author=openai&limit=2&sort=downloads&direction=-1` → objects with `_id, id, likes, private, downloads, tags, pipeline_tag, library_name, createdAt, modelId` (top: `openai/clip-vit-base-patch32`). `author=anthropic` returns `[]` (Anthropic hosts no public models) — [HF models list](https://huggingface.co/api/models?author=openai&limit=2&sort=downloads&direction=-1)
- Rate limits (5-minute fixed windows, Sept 2025): Anonymous per IP 500 API / 3,000 resolvers / 100 pages; Free user 1,000 / 5,000 / 200; PRO 2,500 / 12,000 / 400; 429 with `RateLimit` and `RateLimit-Policy` headers — [HF rate limits](https://huggingface.co/docs/hub/rate-limits). API reference moved to the OpenAPI spec at `https://huggingface.co/.well-known/openapi.json` — [HF Hub API](https://huggingface.co/docs/hub/api)

### Inferences
- Metadata pipeline: seed a static list of ~50 AI organisations with their Wikidata QIDs; weekly SPARQL (one query, VALUES block) for P571/P159(+P625 via HQ item)/P1128/P2139/P1951/P112/P169/P856/P154/P1278/P5531/P2088; Wikipedia REST summary nightly for description + thumbnail; GLEIF lookup by P1278 for legal name/HQ address monthly. All CC0 except Wikipedia text (CC BY-SA attribution).
- Logos: use Logo.dev (storage allowed, no attribution for personal projects) or Brandfetch (hotlink only). Do not use logo.clearbit.com — it no longer resolves.
- OpenCorporates is unsuitable: a private hobby terminal is not a "Permitted User" and the 50/day cap plus 7px attribution rule add friction for little gain over GLEIF/Companies House.
- Companies House is only relevant for UK entities (DeepMind Technologies Ltd, Stability AI Ltd, etc.); licence ambiguity is low-risk for private display.

### Gaps
- GLEIF's official rate limit is not published on any page retrieved.
- Companies House API data licence (OGL vs Crown-copyright acceptable-use) is unresolved from primary sources.
- Wikipedia's text licence and the Wikimedia REST API's per-client rate guidance (commonly cited as 200 req/s) were not fetched.
- Google favicon endpoint has no terms; usage is at-risk.

---

## Key Question 4: Investor-relations RSS feeds for the public AI bellwethers

### Takeaway
Several IR sites on the Q4 platform expose a `/rss/pressrelease.aspx` feed (verified live for NVIDIA and Meta; AMD uses `/news-events/press-releases/rss`), Microsoft and Google expose newsroom feeds, Oracle has a corporate press RSS, but Alphabet IR, Amazon, Broadcom and TSMC offered no verifiable RSS. The universal fallback for all nine is the EDGAR per-company Atom feed filtered to 8-K (earnings) and 10-Q/10-K, which is official, free and uniform.

### Cited Findings
- NVIDIA IR press releases: `https://investor.nvidia.com/rss/pressrelease.aspx` — valid RSS 2.0, channel "NVIDIA Corporation Press Releases", 10 items with `title, link, pubDate, description(empty), guid`; latest "NVIDIA Launches Vera Rubin NVL72 Space Computing Platform…" 2026-12-01 — [verified live](https://investor.nvidia.com/rss/pressrelease.aspx). Events feed `https://investor.nvidia.com/rss/event.aspx` and presentations `https://investor.nvidia.com/rss/presentation.aspx` appeared as XML in search results (not fetched; semi-verified) — [search](https://investor.nvidia.com/rss/event.aspx)
- NVIDIA corporate feeds: Press Room `https://nvidianews.nvidia.com/releases.xml`; Blog `https://feeds.feedburner.com/nvidiablog`; Developer Blog `https://developer.nvidia.com/blog/feed`; terms: "NVIDIA provides RSS feeds as a free service for any individual for information purposes only. Use is restricted to non-commercial purposes only" — [NVIDIA RSS home](https://www.nvidia.com/object/rss_home.html)
- Meta IR: `https://investor.atmeta.com/rss/pressrelease.aspx` — valid RSS 2.0 "Meta Press Releases", 10 items; latest "Meta Announces Quarterly Cash Dividend" 2026-12-03 — [verified live](https://investor.atmeta.com/rss/pressrelease.aspx)
- AMD IR: `https://ir.amd.com/news-events/press-releases/rss` — valid RSS 2.0 "Advanced Micro Devices, Inc. (AMD) Press Releases", 10 items; latest 2026-12-08 (dates use two-digit years) — [verified live](https://ir.amd.com/news-events/press-releases/rss)
- Microsoft: newsroom `https://news.microsoft.com/feed/` — valid RSS 2.0 "Stories", 10 items with `title, link, dc:creator, pubDate, category, guid, description, content:encoded` — [verified live](https://news.microsoft.com/feed/). Investor-relations tag feed `https://news.microsoft.com/tag/investor-relations/feed/` parses as RSS but the retrieved document lacked a closing `</rss>` tag and its latest item was 2025-04-30 (stale) — [verified live](https://news.microsoft.com/tag/investor-relations/feed/)
- Oracle: `https://www.oracle.com/corporate/press/rss/rss-pr.xml` ("All Oracle Press Releases") appeared with feed content in search; a direct fetch returned HTTP 403 (bot blocking) — [search result](https://www.oracle.com/corporate/press/rss/rss-pr.xml) — partially verified.
- Google: `https://blog.google/rss/` — valid RSS 2.0 "News from Google", 20 items; latest 2026-12-16 (product news, not IR) — [verified live](https://blog.google/rss/). Alphabet IR (`https://abc.xyz/investor/`) has no RSS; offers email alerts at `/investor/subscriptions/` and pages `https://abc.xyz/investor/Earnings/default.aspx`, `https://abc.xyz/investor/sec-filings/default.aspx` — [verified live](https://abc.xyz/investor/)
- Amazon: `https://press.aboutamazon.com/rss/news-releases.xml` → 404; `https://www.aboutamazon.com/news` exposes no RSS link — [verified live](https://www.aboutamazon.com/news). No feed found.
- Broadcom: `https://investors.broadcom.com/rss/pressrelease.aspx` → 403 (not confirmed either way).
- TSMC: `https://pr.tsmc.com/english/latest-news` has no RSS/Atom link; latest item "TSMC November 2026 Revenue Report" 2026-12-10 — [verified live](https://pr.tsmc.com/english/latest-news)
- SEC fallback for all: per-company Atom feed `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=<CIK>&type=8-K&dateb=&owner=include&count=10&output=atom` (verified live for NVIDIA above) and the "Latest Filings" feed — [SEC RSS feeds](https://www.sec.gov/about/rss-feeds)

### Inferences
- Poll IR feeds every 30–60 minutes and the SEC 8-K Atom feed every 10–15 minutes during US market hours; de-duplicate by accession number / guid. TSMC (foreign private issuer, files 6-K) and Alphabet/Amazon/Broadcom are covered adequately by the SEC feed alone.
- NVIDIA's RSS terms ("non-commercial purposes only") are compatible with a private terminal.

### Gaps
- No RSS could be confirmed for Alphabet IR, Amazon, Broadcom or TSMC; the Q4-pattern URL for Broadcom may exist but was blocked (403).
- Oracle's feed could not be fetched directly; expect bot-blocking unless a browser-like User-Agent is sent (check Oracle's terms before doing so).

---

## Key Question 5: Headcount / employee estimates

### Takeaway
Free, permitted headcount comes from two places: Wikidata P1128 (crowd-sourced, with point-in-time qualifiers; verified value 4500 for OpenAI) and, for public companies, the employee count disclosed in the 10-K "Human Capital"/Item 1 text (not an XBRL tag, so it requires text extraction). Commercial estimates (Crunchbase "employee count", Dealroom "headcount", LinkedIn) are not free or not permitted.

### Cited Findings
- Wikidata `employees (P1128)` is listed under Financials in the WikiProject Companies property guide — [WikiProject Companies/Properties](https://www.wikidata.org/wiki/Wikidata:WikiProject_Companies/Properties); live value for OpenAI: 4500 — [live SPARQL](https://query.wikidata.org/sparql?format=json&query=SELECT%20%3Fp%20%3FpLabel%20%3Fv%20WHERE%20%7B%20VALUES%20%3Fitem%20%7B%20wd%3AQ21708200%20%7D%20%3Fitem%20%3Fprop%20%3Fv%20.%20%3Fp%20wikibase%3AdirectClaim%20%3Fprop%20.%20FILTER(%3Fp%20IN%20(wd%3AP1128))%20SERVICE%20wikibase%3Alabel%20%7B%20bd%3AserviceParam%20wikibase%3Alanguage%20%22en%22.%20%7D%20%7D)
- Crunchbase Core Firmographics includes "employee count" but only under a sales-negotiated licence — [Crunchbase API packages](https://data.crunchbase.com/docs/api-packages-overview.md)
- Dealroom company records include "headcount" (credit-metered, access by request) — [Dealroom API](https://dealroom.co/api)
- YC OSS API exposes `team_size` for YC companies — [yc-oss/api](https://github.com/yc-oss/api)
- SEC XBRL APIs cover only standard-taxonomy facts; employee counts are not among the dei/us-gaap tags listed in the API description — [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) (inference: must be parsed from 10-K text; not verified by fetching a 10-K)

### Inferences
- For public companies, fetch the latest 10-K primary document from the submissions JSON (`primaryDocument` + accession path under `https://www.sec.gov/Archives/edgar/data/<cik>/<accession-no-dashes>/`) once per year and regex/LLM-extract "approximately N full-time employees". For private labs, rely on Wikidata P1128 and manual overrides.

### Gaps
- Did not verify a 10-K document's employee-count wording or the exact Archives URL construction in this session.
- LinkedIn and Glassdoor were not assessed; LinkedIn's ToS prohibits scraping (general knowledge, not fetched here — UNVERIFIED).

---

## Key Question 6: Recommended minimal architecture (single-user Next.js, near-zero recurring cost)

### Takeaway
A server-side cron (Vercel Cron, GitHub Actions, or a local scheduler) that writes normalised JSON/SQLite snapshots, fronted by Next.js route handlers with aggressive caching, covers every source above with zero paid subscriptions; the only secrets are a Companies House key, a Logo.dev/Brandfetch client ID and (optionally) one market-data vendor key.

### Cited Findings
- SEC: keyless, 10 req/s, declared User-Agent, no CORS → server-side only — [SEC Developer Resources](https://www.sec.gov/about/developer-resources); [SEC EDGAR APIs](https://www.sec.gov/search-filings/edgar-application-programming-interfaces)
- Wikidata: CC0, 5 parallel queries/IP, 60 s budget per minute, User-Agent required — [WDQS User Manual](https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual)
- GLEIF: CC0, keyless — [LEI Data Terms](https://www.gleif.org/en/meta/lei-data-terms-of-use)
- Hugging Face: anonymous 500 API calls per 5 min — [HF rate limits](https://huggingface.co/docs/hub/rate-limits)
- Logo.dev allows storing logos; Brandfetch requires hotlinking — [Logo.dev pricing](https://www.logo.dev/pricing); [Brandfetch Logo API](https://brandfetch.com/developers/logo-api)
- Massive Basic 5 calls/min; Alpha Vantage 25/day; FMP 250/day (FMP figure via FMP article) — [Massive pricing](https://massive.com/pricing); [Alpha Vantage support](https://www.alphavantage.co/support/); [FMP limit article](https://site.financialmodelingprep.com/insights/platform/what-happens-when-you-hit-your-fmp-api-limit)

### Inferences
- Suggested refresh cadences: `company_tickers.json` weekly; `submissions` daily + on Atom-feed change; `companyfacts` after each new 10-Q/10-K (poll Atom every 15 min); `frames` quarterly; Wikidata SPARQL weekly; Wikipedia summaries daily; GLEIF monthly; Companies House monthly; HF org overview daily; IR RSS hourly; prices once per trading day after 00:00 ET (Massive Basic exposes the prior day's bars only after midnight ET per its KB).
- Store provenance (source URL, fetched-at, licence tag) on every record so the UI can render "CC0 / personal-use-only / manual" badges, and never expose vendor-licensed price data through a public route.
- Keep a hand-maintained `companies.json` (QID, CIK, LEI, domain, HQ lat/long from Wikidata P625, Companies House number) as the join key across all sources; everything automated hangs off it.

### Gaps
- No single free source gives private-company valuations; this remains a manual/news-extraction field by design.
