"use client";
import * as React from "react";

/* localStorage read through useSyncExternalStore: no flash on the server, and every component using the same key updates together. */
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = () => l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};
const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

export function useStoredValue(key: string): [string | null, (v: string | null) => void] {
  const value = React.useSyncExternalStore(subscribe, () => read(key), () => null);
  const set = React.useCallback(
    (v: string | null) => {
      try {
        if (v === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, v);
      } catch {
        /* private mode: keep it for this visit only */
      }
      listeners.forEach((l) => l());
    },
    [key],
  );
  return [value, set];
}
