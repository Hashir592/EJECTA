import { getCatalog } from "@/lib/catalog";
import Studio from "@/components/Studio";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ specimen?: string }>;
}) {
  return (
    <Studio
      specimens={await getCatalog()}
      initial={(await searchParams).specimen}
    />
  );
}
