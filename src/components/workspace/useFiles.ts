import { useCallback, useEffect, useRef, useState } from "react";
import { takeHandoff } from "../../app/session";
import { AppError, errorCode, isAbort } from "../../lib/errors";
import { isSound } from "../../lib/fileType";
import { mostMedia } from "../../lib/limits";
import { svgWidth } from "../../lib/svg";
import { makeWorkFiles, type WorkFile } from "../../lib/workFiles";
import { canOpen, type ToolMeta } from "../../tools/registry";
import { inspectImage, inspectPdf, writeEdited } from "../../workers/clients";
import type { Entry } from "./entries";

/** Finds out what is in a file. */
async function read(work: WorkFile, { takes, video, copiesLong }: ToolMeta): Promise<Partial<Entry>> {
  if (work.error) throw new AppError(work.error);
  if (work.kind === "pdf") {
    const pdf = await inspectPdf(work.file, takes ?? null);
    return pdf ? { pdf } : {};
  }
  // Before anything is read, so that even the largest file is turned away at once.
  if (isSound(work.kind) && work.size > mostMedia()) throw new AppError("large-video");
  if (video) return { video: await (await import("../../workers/video")).inspectVideo(work.file, work.kind) };
  if (isSound(work.kind)) return { sound: await (await import("../../workers/sound")).inspectSound(work, !!copiesLong) };
  const drawn = work.unwritten ? await writeEdited(work)
    : work.kind === "svg" && work.svgWidth === null ? { ...work, svgWidth: await svgWidth(work.file) }
    : work;
  return { work: drawn, image: await inspectImage(drawn) };
}

/** The files of a tool: adding, reading, choosing, ordering and removing them. `onChange` runs when a result no longer fits them. */
export function useFiles(tool: ToolMeta, onChange: () => void) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [rejected, setRejected] = useState(0);
  /** More files came at once than the tool works on. */
  const [tooMany, setTooMany] = useState(false);
  /** The version of each file that was read last. An earlier one can be done later, and must not win. */
  const latest = useRef(new Map<string, WorkFile>());
  const changed = useRef(onChange);
  changed.current = onChange;

  const check = useCallback(async (work: WorkFile) => {
    latest.current.set(work.id, work);
    let found: Partial<Entry>;
    try {
      found = { status: "ready", ...await read(work, tool) };
    } catch (error) {
      if (isAbort(error)) return;
      found = { status: "error", error: errorCode(error) };
    }
    if (latest.current.get(work.id) !== work) return;
    setEntries((now) => now.map((entry) => (entry.work.id === work.id ? { ...entry, work, next: undefined, error: undefined, ...found } : entry)));
  }, [tool]);

  const take = useCallback((added: WorkFile[], more = false) => {
    const usable = added.filter((work) => work.error || canOpen(tool, work.kind));
    setRejected(added.length - usable.length);
    setTooMany(!tool.multiple && (more || usable.length > 1));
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
    /** `more` says that others came with them, which were left out already. */
    add: async (files: File[], more = false) => take(await makeWorkFiles(files), more),
    remove: (id: string) => {
      setEntries((now) => now.filter((entry) => entry.work.id !== id));
      changed.current();
    },
    removeAll: () => {
      setEntries([]);
      changed.current();
    },
    arrange: (ids: string[]) => {
      setEntries((now) => [...ids.flatMap((id) => now.find((entry) => entry.work.id === id) ?? []), ...now.filter((entry) => !ids.includes(entry.work.id))]);
      changed.current();
    },
    /** Other versions of some files: another page of a TIFF, another width of an SVG, or a quick edit. */
    change: (versions: WorkFile[]) => {
      const byId = new Map(versions.map((work) => [work.id, work]));
      setEntries((now) => now.map((entry) => (byId.has(entry.work.id) ? { ...entry, next: byId.get(entry.work.id) } : entry)));
      changed.current();
      for (const work of versions) void check(work);
    },
    /** How many files were left out, because the tool cannot use them. */
    rejected,
    setRejected,
    tooMany,
    setTooMany,
  };
}
