"use client";

import { useEffect, useRef, useState } from "react";
import "./opening-screen.css";

export default function OpeningScreen() {
  const kernel = useRef<HTMLImageElement>(null);
  const [phase, setPhase] = useState<"opening" | "leaving" | "closed">("opening");

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const close = () => setPhase("closed");

    if (reducedMotion) {
      close();
      return;
    }

    let cancelled = false;
    const leave = () => {
      if (cancelled) return;
      setPhase((current) => (current === "opening" ? "leaving" : current));
    };
    const deadline = window.setTimeout(leave, 1600);
    let minimumTimer = 0;
    const minimum = new Promise<void>((resolve) => {
      minimumTimer = window.setTimeout(resolve, 900);
    });
    const image = kernel.current?.decode().catch(() => {});
    void Promise.all([minimum, image]).then(leave);

    // A keyboard user who reaches the page can interact with it immediately.
    window.addEventListener("focusin", close, { once: true });
    return () => {
      cancelled = true;
      clearTimeout(minimumTimer);
      clearTimeout(deadline);
      window.removeEventListener("focusin", close);
    };
  }, []);

  if (phase === "closed") return null;

  return (
    <div
      className="ejecta-opening"
      data-phase={phase}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setPhase("closed");
      }}
    >
      <div className="ejecta-opening-frame" aria-hidden="true" />
      <div className="ejecta-opening-content">
        <div className="ejecta-opening-optic" aria-hidden="true">
          <div className="ejecta-opening-dial" />
          <img ref={kernel} src="/exhibition/hero.webp" alt="" decoding="async" />
          <div className="ejecta-opening-sweep" />
        </div>
        <div className="ejecta-opening-title" aria-hidden="true">EJECTA</div>
        <p className="ejecta-opening-status" role="status">Opening exhibition</p>
        <div className="ejecta-opening-track" aria-hidden="true"><i /></div>
      </div>
    </div>
  );
}
