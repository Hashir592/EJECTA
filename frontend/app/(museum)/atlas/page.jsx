// Lab 9: ISR (Incremental Static Regeneration). The page is built as static HTML,
// then rebuilt in the background at most once every 3600 seconds (1 hour).
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog";
import Atlas from "@/components/Atlas";

export const revalidate = 3600;

export default async function AtlasPage() {
  const specimens = await getCatalog(); // runs on the server (Server Component)
  // <Suspense> is required because <Atlas> reads useSearchParams() on the client.
  return (
    <Suspense fallback={<p className="lead">Loading atlas…</p>}>
      <Atlas specimens={specimens} />
    </Suspense>
  );
}
