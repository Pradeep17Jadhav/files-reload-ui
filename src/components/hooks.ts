import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Cache } from "../lib/cache";
import { errorCode, isAbort, type ErrorCode } from "../lib/errors";
import { pictureKey } from "../lib/workFiles";
import type { Entry } from "./workspace/entries";

/** Gives an address back a moment later: a picture that was just put on the page may not have begun to load. */
export const releaseUrl = (url: string): void => void setTimeout(() => URL.revokeObjectURL(url), 2000);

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
    return () => releaseUrl(next);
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

const SAVED = "fr-";
/** Removes what every tool remembers, and the presets that were saved. */
export function forgetSettings(): void {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(SAVED)) localStorage.removeItem(key);
  } catch {
    // Nothing can be saved here, so nothing is.
  }
}

/** Options of a tool, remembered in this browser. Files, names and passwords must never go in here. */
export function useSettings<T extends object>(id: string, defaults: T): [T, Update<T>] {
  const key = SAVED + id;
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

/** Whether the window is like this, such as `(width < 48rem)`. Never at first, since the page is written without a window. */
export function useMedia(query: string): boolean {
  const [fits, setFits] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const look = () => setFits(media.matches);
    look();
    media.addEventListener("change", look);
    return () => media.removeEventListener("change", look);
  }, [query]);
  return fits;
}

/** Takes over what was typed in the first text field of `place` while the code of the page was still loading. */
export function useEarlyText(place: RefObject<HTMLElement | null>, take: (text: string) => void): void {
  useEffect(() => {
    const text = place.current?.querySelector<HTMLTextAreaElement | HTMLInputElement>("textarea, input:not([type=file], [type=checkbox], [type=radio])")?.value;
    if (text) take(text);
    // Only once: later, the field tells by itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
  /** Something was set for at least one file. */
  touched: boolean;
  /** Every file begins again. */
  clear(): void;
}

/** Something that each file has its own of, such as its chosen pages, and each picture of a TIFF too. It begins with `start`. */
export function useFileState<T extends object | string | number | null>(start: (entry: Entry) => T): FileState<T> {
  const [all, setAll] = useState<Readonly<Record<string, T>>>({});
  const read = (from: Readonly<Record<string, T>>, entry: Entry): T => {
    const key = pictureKey(entry.work);
    return key in from ? from[key]! : start(entry);
  };
  return {
    all,
    touched: Object.keys(all).length > 0,
    clear: () => setAll({}),
    of: (entry) => read(all, entry),
    set: (entry, next) => setAll((now) => ({ ...now, [pictureKey(entry.work)]: typeof next === "function" ? next(read(now, entry)) : next })),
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

interface Making<T> {
  made: T | null;
  busy: boolean;
  failed: boolean;
  /** Why it failed. */
  error?: ErrorCode;
}
interface MakingOptions<T> {
  active?: boolean;
  /** Looks for one that is there already, and is shown at once. */
  known?(): T | null;
}

/** Something that is made again a moment after `key` changes. What was made before stays until then. */
export function useMade<T>(make: (signal: AbortSignal) => Promise<T>, key: string, { active = true, known }: MakingOptions<T> = {}): Making<T> {
  const [state, setState] = useState<Making<T>>({ made: null, busy: true, failed: false });
  const settled = useDebounced(key, 200);
  const latest = useRef(make);
  latest.current = make;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ready = useMemo(() => known?.() ?? null, [key]);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    setState((now) => ({ ...now, busy: true, failed: false }));
    latest.current(controller.signal).then(
      (made) => { if (!controller.signal.aborted) setState({ made, busy: false, failed: false }); },
      (error: unknown) => { if (!isAbort(error) && !controller.signal.aborted) setState({ made: null, busy: false, failed: true, error: errorCode(error) }); },
    );
    return () => controller.abort();
  }, [settled, active]);
  return ready ? { made: ready, busy: false, failed: false } : state;
}

/** Remembers the last few things that were made. Going back to earlier choices, or saving what the preview showed, does no work twice. */
export function useKept<T>(sizeOf: (made: T) => number): (key: string, make: () => Promise<T>) => Promise<T> {
  const cache = useRef<Cache<T>>(null);
  cache.current ??= new Cache<T>(6, 64_000_000);
  return async (key, make) => {
    const known = cache.current!.get(key);
    if (known !== undefined) return known;
    const made = await make();
    cache.current!.set(key, made, sizeOf(made));
    return made;
  };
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

/** For the `background` of a tool: calls `run` when all files made way for others, so that it can forget what was only meant for those before. */
export function OnNewFiles({ entries, run }: { entries: readonly Entry[]; run(): void }): null {
  const before = useRef<readonly string[]>([]);
  const ids = entries.map(({ work }) => work.id);
  useEffect(() => {
    // Also with the first ones, since nothing is there between the last file that is removed and the next.
    if (!ids.some((id) => before.current.includes(id))) run();
    before.current = ids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join()]);
  return null;
}
