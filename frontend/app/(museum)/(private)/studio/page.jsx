// Lab 9 (Next.js): a Server Component page. It loads the catalog on the server, then passes it as props (Lab 5) to the Studio client component.
import { getCatalog } from "@/lib/catalog";
import Studio from "@/components/Studio";
export default async function Page({ searchParams }) {
  return <Studio specimens={await getCatalog()} initial={(await searchParams).specimen} />;
}
