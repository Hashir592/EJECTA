"use client";
import { useState } from "react";
import Link from "next/link";
import type { Specimen } from "@/lib/catalog";
export default function Atlas({ specimens }: { specimens: Specimen[] }) {
  const [volcano, select] = useState("All volcanoes");
  const rows = specimens.filter(
    (s) => volcano === "All volcanoes" || s.volcano === volcano,
  );
  return (
    <>
      <p className="kicker">Public collection</p>
      <h1>Specimen atlas.</h1>
      <div className="toolbar">
        <p className="lead">
          A closer look at ash from the held-out eruptions.
        </p>
        <select
          aria-label="Filter by volcano"
          value={volcano}
          onChange={(e) => select(e.target.value)}
        >
          {["All volcanoes", ...new Set(specimens.map((s) => s.volcano))].map(
            (v) => (
              <option key={v}>{v}</option>
            ),
          )}
        </select>
      </div>
      <div className="spec-grid">
        {rows.map((s) => (
          <Link
            className="spec-card"
            href={"/studio?specimen=" + s.id}
            key={s.id}
          >
            <div className="slide">
              <img
                loading="lazy"
                src={s.image}
                alt={"Microscope photograph from " + s.volcano}
              />
            </div>
            <small>{s.id}</small>
            <h2>{s.volcano}</h2>
            <span>Examine specimen ↗</span>
          </Link>
        ))}
      </div>
      {!rows.length && <p>No specimens in this selection.</p>}
    </>
  );
}
