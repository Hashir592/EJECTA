"use client";
// Lab 7: custom hook. Sends the specimen to POST /predict (Lab 12) and keeps loading/result/error in state.
import { useState, useRef, useEffect } from "react";
import { api } from "@/lib/client";
export function useAnalysis() {
  const [result, setResult] = useState(null),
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
  async function analyze(specimen_id, guess) {
    const id = ++seq.current;
    wait(true);
    fail("");
    setResult(null);
    try {
      const r = await api("predict", {
        method: "POST",
        body: JSON.stringify({ specimen_id, guess: guess || null }),
      });
      if (seq.current === id) setResult(r);
    } catch (e) {
      if (seq.current === id) fail(e.message);
    } finally {
      if (seq.current === id) wait(false);
    }
  }
  return { result, busy, error, reset, analyze };
}
