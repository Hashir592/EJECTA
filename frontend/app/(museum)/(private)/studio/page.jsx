import { getCatalog } from "@/lib/catalog";
import Studio from "@/components/Studio";
export default async function Page({ searchParams }) {
  return (
    <Studio
      specimens={await getCatalog()}
      initial={(await searchParams).specimen}
    />
  );
}
