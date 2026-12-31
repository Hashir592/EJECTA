// Lab 9 (Next.js): server-side data loading with fetch() and revalidate (ISR). Reads the specimen catalog.
import { readFile } from "node:fs/promises";
import path from "node:path";
export async function getCatalog() {
  try {
    const response = await fetch(
      (process.env.CATALOG_URL || "http://localhost:4001") + "/specimens",
      { next: { revalidate: 3600 }, signal: AbortSignal.timeout(2500) },
    );
    if (response.ok) return await response.json();
  } catch {}
  return JSON.parse(
    await readFile(path.join(process.cwd(), "public/specimens/catalog.json"), "utf8"),
  );
}
