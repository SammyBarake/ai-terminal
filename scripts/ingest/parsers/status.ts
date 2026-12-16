import { StatusSnapshot } from "../normalize/schemas.ts";
import type { Parser } from "../types.ts";

/**
 * Atlassian Statuspage and incident.io both expose /api/v2/summary.json with
 * the same top-level shape: page, status{indicator, description}, components[],
 * incidents[]. One parser covers status.claude.com, status.openai.com,
 * status.mistral.ai, status.cohere.com, status.deepseek.com, status.perplexity.com.
 */
interface SummaryJson {
  page?: { name?: string; url?: string; updated_at?: string };
  status?: { indicator?: string; description?: string };
  components?: Array<{ name: string; status: string; group?: boolean; only_show_if_degraded?: boolean }>;
  incidents?: Array<{
    name: string;
    status: string;
    impact?: string;
    created_at?: string;
    updated_at?: string;
    shortlink?: string;
    url?: string;
  }>;
}

export const statusSummary: Parser = async ({ source, primary, fetchedAt }) => {
  const j = primary!.json<SummaryJson>();
  const snapshot = StatusSnapshot.parse({
    id: source.id,
    name: (source.params?.displayName as string) ?? j.page?.name ?? source.name,
    url: j.page?.url ?? source.homepage ?? source.url,
    indicator: j.status?.indicator ?? null,
    description: j.status?.description ?? null,
    components: (j.components ?? [])
      .filter((c) => !c.group)
      .map((c) => ({ name: c.name, status: c.status })),
    incidents: (j.incidents ?? []).map((i) => ({
      name: i.name,
      status: i.status,
      impact: i.impact ?? null,
      createdAt: i.created_at ?? null,
      updatedAt: i.updated_at ?? null,
      url: i.shortlink ?? i.url ?? null,
    })),
    updatedAt: j.page?.updated_at ?? null,
    fetchedAt,
  });
  return {
    summary: `${snapshot.description ?? snapshot.indicator ?? "?"}; ${snapshot.components.length} components, ${snapshot.incidents.length} open incidents`,
    status: snapshot,
  };
};
