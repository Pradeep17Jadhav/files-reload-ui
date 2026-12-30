import { useEffect, useRef, useState } from "react";
import { isAbort } from "../lib/errors";
import type { Entry } from "./workspace/entries";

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

export type Update<T> = (patch: Partial<T>) => void;

/** What still fits, since an older version of the site can have saved it. */
const usable = <T extends object>(saved: Partial<T>, defaults: T): Partial<T> =>
  Object.fromEntries(Object.entries(saved).filter(([key, value]) => {
    if (!(key in defaults)) return false;
    const usual = defaults[key as keyof T];
    return usual === null || value === null || (typeof value === typeof usual && Array.isArray(value) === Array.isArray(usual));
  })) as Partial<T>;

/** Options of a tool, remembered in this browser. Files, names and passwords must never go in here. */
export function useSettings<T extends object>(id: string, defaults: T): [T, Update<T>] {
  const key = `fr-${id}`;
  const [value, setValue] = useState(defaults);
  const latest = useRef(value);
  const show = (next: T) => {
    latest.current = next;
    setValue(next);
  };
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<T> | null;
      if (saved) show({ ...latest.current, ...usable(saved, defaults) });
    } catch {
      // Nothing saved, or saving is turned off.
    }
  }, [key]);
  const update = (patch: Partial<T>) => {
    show({ ...latest.current, ...patch });
    try {
      localStorage.setItem(key, JSON.stringify(latest.current));
    } catch {
      // Works without it.
    }
  };
  return [value, update];
}

/** A password. `version` stands for it where settings are compared, since the password itself stays out of every key and record. */
export function useSecret() {
  const [{ value, version }, setState] = useState({ value: "", version: 0 });
  return { value, version, set: (next: string) => setState((now) => ({ value: next, version: now.version + 1 })) };
}

export function useDebounced<T>(value: T, ms: number): T {
  const [late, setLate] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setLate(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return late;
}

export interface FileState<T> {
  /** What belongs to this file. */
  of(entry: Entry): T;
  set(entry: Entry, next: T | ((now: T) => T)): void;
  /** Everything that was set, by file, to compare with. */
  all: Readonly<Record<string, T>>;
}

/** Something that each file has its own of, such as its chosen pages. A new file begins with `start`. */
export function useFileState<T extends object | number | null>(start: (entry: Entry) => T): FileState<T> {
  const [all, setAll] = useState<Readonly<Record<string, T>>>({});
  const read = (from: Readonly<Record<string, T>>, entry: Entry): T => (entry.work.id in from ? from[entry.work.id]! : start(entry));
  return {
    all,
    of: (entry) => read(all, entry),
    set: (entry, next) => setAll((now) => ({ ...now, [entry.work.id]: typeof next === "function" ? next(read(now, entry)) : next })),
  };
}

/** For work that a button starts: a new start, or leaving the page, ends the one before. */
export function useRestart(): () => AbortSignal {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  return () => {
    controller.current?.abort();
    controller.current = new AbortController();
    return controller.current.signal;
  };
}

/** Something that is made again a moment after `key` changes. What was made before stays until then. */
export function useMade<T>(make: (signal: AbortSignal) => Promise<T>, key: string, active = true): { made: T | null; busy: boolean; failed: boolean } {
  const [state, setState] = useState<{ made: T | null; busy: boolean; failed: boolean }>({ made: null, busy: true, failed: false });
  const settled = useDebounced(key, 200);
  const latest = useRef(make);
  latest.current = make;
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setState((now) => ({ ...now, busy: true, failed: false }));
    latest.current(controller.signal).then(
      (made) => { if (!controller.signal.aborted) setState({ made, busy: false, failed: false }); },
      (error: unknown) => { if (!isAbort(error) && !controller.signal.aborted) setState({ made: null, busy: false, failed: true }); },
    );
    return () => controller.abort();
  }, [settled, active]);
  return state;
}

/** Files that are pasted anywhere on the page. */
export function usePastedFiles(onFiles: (files: File[]) => void): void {
  const latest = useRef(onFiles);
  latest.current = onFiles;
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length && !event.defaultPrevented) latest.current(files);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, []);
}
