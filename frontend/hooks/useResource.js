"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
export function useResource(path) {
  const [data, setData] = useState(null),
    [error, fail] = useState("");
  const tracker = useRef(0);
  const reload = useCallback(async () => {
    const id = ++tracker.current;
    fail("");
    try {
      const data = await api(path);
      if (id === tracker.current) setData(data);
    } catch (e) {
      if (id === tracker.current) fail(e.message);
    }
  }, [path]);
  useEffect(() => {
    void reload();
    return () => {
      tracker.current++;
    };
  }, [reload]);
  return { data, error, reload };
}
