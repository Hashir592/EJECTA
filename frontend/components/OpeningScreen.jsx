"use client";
// Opening animation. Lab 7: useState + useEffect that adds an event listener and removes it in the cleanup function.
import { useEffect, useState } from "react";
import "./opening-screen.css";
export default function OpeningScreen() {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const close = () => setClosed(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      close();
      return;
    }
    // A keyboard user who reaches the page can interact with it immediately.
    window.addEventListener("focusin", close, { once: true });
    return () => window.removeEventListener("focusin", close);
  }, []);
  if (closed) return null;
  return (
    <div
      className="ejecta-opening"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) setClosed(true);
      }}
    >
      <div className="ejecta-opening-frame" aria-hidden="true" />
      <div className="ejecta-opening-content">
        <div className="ejecta-opening-optic" aria-hidden="true">
          <div className="ejecta-opening-dial" />
          <img
            src="/exhibition/opening-caldera.webp"
            alt=""
            decoding="async"
            fetchPriority="high"
          />
          <div className="ejecta-opening-sweep" />
        </div>
        <div className="ejecta-opening-title" aria-hidden="true">
          {Array.from("EJECTA", (letter, index) => (
            <span className="ejecta-opening-letter" key={index}>
              <span style={{ animationDelay: `${220 + index * 102}ms` }}>{letter}</span>
            </span>
          ))}
        </div>
        <p className="ejecta-opening-status" role="status">
          Opening exhibition
        </p>
      </div>
    </div>
  );
}
