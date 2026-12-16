import { Badge, Empty, Ext, PageHeader, Panel } from "@/components/ui";
import { getNews, timeAgo, type NewsItem } from "@/lib/data";

function List({ items }: { items: NewsItem[] }) {
  if (!items.length) return <Empty>Nothing here yet.</Empty>;
  return (
    <ul className="divide-y divide-line/60">
      {items.map((n) => (
        <li key={n.id} className="py-2">
          <div className="flex items-start gap-3">
            <span className="tnum w-14 shrink-0 pt-0.5 font-mono text-[0.6875rem] text-muted">{timeAgo(n.publishedAt)}</span>
            <div className="min-w-0 flex-1">
              <Ext href={n.link} className="text-sm text-ink hover:text-accent">
                {n.title}
              </Ext>
              {n.summary ? <p className="mt-0.5 line-clamp-2 text-xs text-muted">{n.summary}</p> : null}
              <div className="mt-1">
                <Badge>{n.publisher}</Badge>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function NewsPage() {
  const { generatedAt, items } = getNews();
  const by = (cat: string, n: number) => items.filter((i) => i.category === cat).slice(0, n);
  return (
    <>
      <PageHeader
        title="News"
        subtitle="Headlines and links only, from official lab feeds, changelogs, press and newsletters. Article bodies are not stored or summarised; follow the link to the publisher."
        right={generatedAt ? <span>{items.length.toLocaleString()} items · updated {timeAgo(generatedAt)}</span> : null}
      />
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="News" className="xl:col-span-1">
          <List items={by("news", 80)} />
        </Panel>
        <Panel title="Releases & changelogs">
          <List items={by("releases", 60)} />
        </Panel>
        <Panel title="Research">
          <List items={by("research", 60)} />
        </Panel>
      </div>
      <p className="mt-3 text-xs text-muted">Press feeds are used under each publisher&apos;s personal, non-commercial terms with attribution and link-back. arXiv metadata CC0 (thank you to arXiv for use of its open access interoperability).</p>
    </>
  );
}
