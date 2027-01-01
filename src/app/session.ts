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
