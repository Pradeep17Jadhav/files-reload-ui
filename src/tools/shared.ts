import type { ToolMeta } from "./registry";
import type { PdfNote } from "../engines/pdf/types";
import { outName } from "../lib/names";
import { T } from "../text/en";
import type { Entry, OutFile } from "../components/workspace/Workspace";

export interface ToolProps {
  tool: ToolMeta;
}

export const pdfOut = (entry: Entry, suffix: string, blob: Blob, notes: readonly PdfNote[] = [], compare = false): OutFile => ({
  name: outName(entry.work.name, suffix, "pdf"),
  blob,
  kind: "pdf",
  notes: notes.map((note) => T.notes[note]),
  ...(compare ? { before: entry.work.size } : {}),
});

/** Bytes for a size typed by a person. */
export const toBytes = (size: number, unit: "KB" | "MB"): number => Math.round(size * (unit === "KB" ? 1000 : 1_000_000));
