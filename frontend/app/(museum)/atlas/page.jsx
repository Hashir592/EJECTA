import { getCatalog } from "@/lib/catalog";
import Atlas from "@/components/Atlas";
export const revalidate = 3600;
export default async function AtlasPage() {
  return <Atlas specimens={await getCatalog()} />;
}
