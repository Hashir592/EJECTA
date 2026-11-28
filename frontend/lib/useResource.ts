"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./client";
export function useResource<T>(path: string) {
  const [data, setData] = useState<T | null>(null),
    [error, fail] = useState("");
  const tracker = useRef(0);
  const reload = useCallback(async () => {
    const id = ++tracker.current;
    fail("");
    try {
      const data = await api<T>(path);
      if (id === tracker.current) setData(data);
    } catch (e) {
      if (id === tracker.current) fail((e as Error).message);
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
