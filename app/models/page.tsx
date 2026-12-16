import ModelsTable from "@/components/ModelsTable";
import { PageHeader } from "@/components/ui";
import { MAJOR_CREATORS, getModels, timeAgo } from "@/lib/data";

export default function ModelsPage() {
  const { generatedAt, models } = getModels();
  const rows = models
    .filter((m) => (m.kind === "chat" || m.kind === null) && MAJOR_CREATORS.includes(m.creator) && !m.id.includes("@"))
    .sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "") || a.id.localeCompare(b.id));

  return (
    <>
      <PageHeader
        title="Models"
        subtitle={`Chat/reasoning models from ${MAJOR_CREATORS.length} major creators, merged from models.dev, Vercel AI Gateway, OpenRouter and LiteLLM (field precedence in that order). ${models.length.toLocaleString()} ids in total across all kinds and creators.`}
        right={generatedAt ? <span>merged {timeAgo(generatedAt)}</span> : null}
      />
      <ModelsTable rows={rows} />
      <p className="mt-3 text-xs text-muted">
        Model metadata from models.dev (MIT) and BerriAI/litellm (MIT); additional metadata via OpenRouter and Vercel AI Gateway public APIs. Release dates are as reported by each catalogue, not independently verified.
      </p>
    </>
  );
}
