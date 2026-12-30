import { useCallback, useEffect, useRef, useState } from "react";
import { takeHandoff } from "../../app/session";
import type { Takes } from "../../engines/pdf/types";
import { AppError, errorCode, isAbort } from "../../lib/errors";
import { groupOf } from "../../lib/fileType";
import { svgWidth } from "../../lib/svg";
import { makeWorkFiles, type WorkFile } from "../../lib/workFiles";
import type { ToolMeta } from "../../tools/registry";
import { inspectImage, inspectPdf } from "../../workers/clients";
import type { Entry } from "./entries";

/** Finds out what is in a file. */
async function read(work: WorkFile, takes: Takes | null): Promise<Partial<Entry>> {
  if (work.error) throw new AppError(work.error);
  if (work.kind === "pdf") {
    const pdf = await inspectPdf(work.file, takes);
    return pdf ? { pdf } : {};
  }
  const drawn = work.kind === "svg" && work.svgWidth === null ? { ...work, svgWidth: await svgWidth(work.file) } : work;
  return { work: drawn, image: await inspectImage(drawn) };
}

/** The files of a tool: adding, reading, choosing, ordering and removing them. `onChange` runs when a result no longer fits them. */
export function useFiles(tool: ToolMeta, onChange: () => void) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rejected, setRejected] = useState(0);
  /** The version of each file that was read last. An earlier one can be done later, and must not win. */
  const latest = useRef(new Map<string, WorkFile>());
  const changed = useRef(onChange);
  changed.current = onChange;

  const check = useCallback(async (work: WorkFile) => {
    latest.current.set(work.id, work);
    let found: Partial<Entry>;
    try {
      found = { status: "ready", ...await read(work, tool.takes ?? null) };
    } catch (error) {
      if (isAbort(error)) return;
      found = { status: "error", error: errorCode(error) };
    }
    if (latest.current.get(work.id) !== work) return;
    setEntries((now) => now.map((entry) => (entry.work.id === work.id ? { ...entry, ...found } : entry)));
  }, [tool]);

  const take = useCallback((added: WorkFile[]) => {
    const usable = added.filter((work) => work.error || tool.accepts.includes(groupOf(work.kind)));
    setRejected(added.length - usable.length);
    if (!usable.length) return;
    const chosen = tool.multiple ? usable : usable.slice(0, 1);
    const fresh = chosen.map((work): Entry => ({ work, status: "checking" }));
    setEntries((now) => (tool.multiple ? [...now, ...fresh] : fresh));
    setActiveId((now) => (tool.multiple && now ? now : fresh[0]!.work.id));
    changed.current();
    for (const work of chosen) void check(work);
  }, [check, tool]);

  useEffect(() => {
    const files = takeHandoff();
    if (files.length) take(files);
  }, [take]);

  const ready = entries.filter((entry) => entry.status === "ready");
  return {
    entries,
    ready,
    active: ready.find((entry) => entry.work.id === activeId) ?? ready[0],
    activate: setActiveId,
    add: async (files: File[]) => take(await makeWorkFiles(files)),
    remove: (id: string) => {
      setEntries((now) => now.filter((entry) => entry.work.id !== id));
      changed.current();
    },
    arrange: (ids: string[]) => {
      setEntries((now) => [...ids.flatMap((id) => now.find((entry) => entry.work.id === id) ?? []), ...now.filter((entry) => !ids.includes(entry.work.id))]);
      changed.current();
    },
    /** Another page of a TIFF, or another width of an SVG. */
    change: (id: string, values: Partial<WorkFile>) => {
      const entry = entries.find((candidate) => candidate.work.id === id);
      if (!entry) return;
      const work = { ...entry.work, ...values };
      setEntries((now) => now.map((other) => (other === entry ? { ...entry, work } : other)));
      changed.current();
      void check(work);
    },
    /** How many files were left out, because the tool cannot use them. */
    rejected,
    setRejected,
  };
}
