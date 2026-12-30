import { useEffect, useState } from "react";

/** An address for a blob, given back when the blob changes or the component goes. */
export function useBlobUrl(blob: Blob | null | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) {
      setUrl(undefined);
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

/** Options of a tool, remembered in this browser. Files, names and passwords must never go in here. */
export function useSettings<T extends object>(id: string, defaults: T): [T, (patch: Partial<T>) => void] {
  const key = `fr-${id}`;
  const [value, setValue] = useState(defaults);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<T> | null;
      if (saved) setValue((now) => ({ ...now, ...saved }));
    } catch {
      // Nothing saved, or saving is turned off.
    }
  }, [key]);
  const update = (patch: Partial<T>) =>
    setValue((now) => {
      const merged = { ...now, ...patch };
      try {
        localStorage.setItem(key, JSON.stringify(merged));
      } catch {
        // Works without it.
      }
      return merged;
    });
  return [value, update];
}

export function useDebounced<T>(value: T, ms: number): T {
  const [late, setLate] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setLate(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return late;
}
