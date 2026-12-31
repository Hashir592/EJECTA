// Lab 7: React.memo — the card only re-renders when its props (specimen) change,
// not every time the parent Atlas re-renders (e.g. when the filter changes).
import { memo } from "react";
import Link from "next/link";

function SpecimenCard({ specimen }) {
  return (
    <Link className="spec-card" href={`/atlas/${specimen.id}`}>
      <div className="slide">
        <img
          loading="lazy"
          src={specimen.image}
          alt={`Microscope photograph from ${specimen.volcano}`}
        />
      </div>
      <small>{specimen.id}</small>
      <h2>{specimen.volcano}</h2>
      <span>View specimen ↗</span>
    </Link>
  );
}

export default memo(SpecimenCard);
