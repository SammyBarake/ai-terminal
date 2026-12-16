import type { Parser } from "../types.ts";
import { aider, epochZip, lmarena, swebench } from "./benchmarks.ts";
import { litellm, modelsDev, openrouter, vercelGateway } from "./catalogs.ts";
import { awsPricelist, azureRetail } from "./cloud-pricing.ts";
import { feed, hfDailyPapers } from "./feeds.ts";
import { secEdgar } from "./sec.ts";
import { statusSummary } from "./status.ts";
import { planWatchlist } from "./watch.ts";

export const parsers: Record<string, Parser> = {
  "models-dev": modelsDev,
  litellm,
  openrouter,
  "vercel-gateway": vercelGateway,
  "aws-pricelist": awsPricelist,
  "azure-retail": azureRetail,
  lmarena,
  swebench,
  aider,
  "epoch-zip": epochZip,
  feed,
  "hf-daily-papers": hfDailyPapers,
  "status-summary": statusSummary,
  "sec-edgar": secEdgar,
  "plan-watchlist": planWatchlist,
};
