import { useSyncExternalStore } from "react";
import type { WorkFile } from "../lib/workFiles";

/** What outlives a change of page, but never the tab. */
let handoff: WorkFile[] | null = null;
let unsaved = false;

/** Files for the tool that opens next. */
export function handOver(files: WorkFile[]): void {
  handoff = files;
}
export const hasHandoff = (): boolean => handoff !== null;
export function takeHandoff(): WorkFile[] {
  const files = handoff ?? [];
  handoff = null;
  return files;
}

const warn = (event: BeforeUnloadEvent) => event.preventDefault();

export function setUnsaved(value: boolean): void {
  if (value === unsaved) return;
  unsaved = value;
  if (value) window.addEventListener("beforeunload", warn);
  else window.removeEventListener("beforeunload", warn);
}
export const hasUnsaved = (): boolean => unsaved;

/** Whether somebody works with the tool on the page. Then its guide makes room, and the page has nothing to scroll to. */
let inUse = false;
const watchers = new Set<() => void>();
export function setInUse(value: boolean): void {
  if (value === inUse) return;
  inUse = value;
  for (const watcher of watchers) watcher();
}
const watch = (watcher: () => void) => {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
};
export const useInUse = (): boolean => useSyncExternalStore(watch, () => inUse, () => false);
