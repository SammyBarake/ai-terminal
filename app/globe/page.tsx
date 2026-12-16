import GlobeClient from "@/components/GlobeClient";
import { PageHeader } from "@/components/ui";
import { getGeoSummary, hasTexture, timeAgo } from "@/lib/data";

export default function GlobePage() {
  const geo = getGeoSummary();
  const texture = hasTexture() ? "/textures/earth-night-4k.jpg" : null;
  return (
    <>
      <PageHeader
        title="Globe"
        subtitle="AI lab and company headquarters (Wikidata), AI data centres (Epoch AI, geocoded once via Nominatim), academic conference venues (ai-deadlines) and hand-maintained industry events. Drag to rotate, scroll to zoom, click a point for details."
        right={geo.generatedAt ? <span>{geo.features} points · built {timeAgo(geo.generatedAt)}</span> : <span>not built yet</span>}
      />
      <GlobeClient textureUrl={texture} />
    </>
  );
}
