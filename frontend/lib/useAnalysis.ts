"use client";
import { useState, useRef, useEffect } from "react";
import { api, type Prediction } from "./client";
export function useAnalysis() {
  const [result, setResult] = useState<Prediction | null>(null),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const seq = useRef(0);
  function reset() {
    seq.current++;
    setResult(null);
    wait(false);
    fail("");
  }
  useEffect(
    () => () => {
      seq.current++;
    },
    [],
  );
  async function analyze(specimen_id: string, guess: string) {
    const id = ++seq.current;
    wait(true);
    fail("");
    setResult(null);
    try {
      const r = await api<Prediction>("predict", {
        method: "POST",
        body: JSON.stringify({ specimen_id, guess: guess || null }),
      });
      if (seq.current === id) setResult(r);
    } catch (e) {
      if (seq.current === id) fail((e as Error).message);
    } finally {
      if (seq.current === id) wait(false);
    }
  }
  return { result, busy, error, reset, analyze };
}
