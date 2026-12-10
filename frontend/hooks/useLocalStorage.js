"use client";
// Lab 7: custom hook useLocalStorage — works like useState, but the value
// survives a page reload because it is also saved in the browser's localStorage.
import { useEffect, useState } from "react";

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(initialValue);

  // Read the saved value after the first render (localStorage only exists in the browser,
  // not on the server where Next.js pre-renders the page).
  useEffect(() => {
    const saved = localStorage.getItem(key);
    if (saved !== null) setValue(JSON.parse(saved));
  }, [key]);

  function save(newValue) {
    setValue(newValue);
    localStorage.setItem(key, JSON.stringify(newValue));
  }

  return [value, save];
}
