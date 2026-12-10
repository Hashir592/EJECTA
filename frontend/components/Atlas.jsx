"use client";
// Lab 7 + TaskFlow: useSearchParams keeps the filter in the URL (/atlas?volcano=Merapi),
// so a filtered view can be bookmarked or shared. useMemo avoids recomputing lists
// on every render — they are recalculated only when their inputs change.
import { useMemo } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import SpecimenCard from "./SpecimenCard";

const ALL = "All volcanoes";

export default function Atlas({ specimens }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const volcano = searchParams.get("volcano") || ALL;

  // Unique volcano names for the dropdown (Set removes duplicates).
  const volcanoes = useMemo(() => [ALL, ...new Set(specimens.map((s) => s.volcano))], [specimens]);

  // Only the specimens that match the selected volcano.
  const rows = useMemo(
    () => specimens.filter((s) => volcano === ALL || s.volcano === volcano),
    [specimens, volcano],
  );

  function selectVolcano(value) {
    // router.replace changes the URL without adding a new history entry.
    router.replace(value === ALL ? pathname : `${pathname}?volcano=${encodeURIComponent(value)}`);
  }

  return (
    <>
      <p className="kicker">Public collection</p>
      <h1>Specimen atlas.</h1>
      <div className="toolbar">
        <p className="lead">A closer look at ash from the held-out eruptions.</p>
        <select
          aria-label="Filter by volcano"
          value={volcano}
          onChange={(e) => selectVolcano(e.target.value)}
        >
          {volcanoes.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <p>
        Showing {rows.length} of {specimens.length} specimens
      </p>
      <div className="spec-grid">
        {rows.map((s) => (
          <SpecimenCard key={s.id} specimen={s} />
        ))}
      </div>
      {rows.length === 0 && <p>No specimens in this selection.</p>}
    </>
  );
}
