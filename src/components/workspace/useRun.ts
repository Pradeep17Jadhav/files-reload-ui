import { useEffect, useRef, useState } from "react";
import { setUnsaved } from "../../app/session";
import { errorCode, isAbort, type ErrorCode } from "../../lib/errors";
import { sum } from "../../lib/numbers";
import { T } from "../../text/en";
import type { Entry, OutFile } from "./entries";

export interface RunContext {
  signal: AbortSignal;
  onProgress(value: number): void;
}
/** Work on one file at a time, so that one bad file never stops the others, or on all of them together. */
export type Work<E extends Entry> =
  | { each(entry: E, context: RunContext): Promise<OutFile[]>; all?: never }
  | { all(entries: E[], context: RunContext): Promise<OutFile[]>; each?: never };

interface Progress {
  done: number;
  total: number;
  byFile: Record<string, number>;
}
interface Outcome {
  files: OutFile[];
  /** The settings it was made with. */
  key: string;
  failed: number;
}

/** Stands for all files in the progress and the failures of a tool that joins them. */
export const TOGETHER = "all";

/** One run of a tool at a time, with its progress and its outcome. */
export function useRun<E extends Entry>(work: Work<E>) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [failures, setFailures] = useState<Record<string, ErrorCode>>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [message, setMessage] = useState("");
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => {
    controller.current?.abort();
    setUnsaved(false);
  }, []);

  /** Forgets the result, when it no longer fits the files. */
  const forget = () => {
    setOutcome(null);
    setFailures({});
    setUnsaved(false);
  };

  const start = async (entries: E[], key: string): Promise<boolean> => {
    const own = new AbortController();
    controller.current = own;
    const { signal } = own;
    forget();
    setMessage(T.run.working);
    setProgress({ done: 0, total: work.each ? entries.length : 1, byFile: {} });

    const failed: Record<string, ErrorCode> = {};
    const attempt = async (id: string, job: (context: RunContext) => Promise<OutFile[]>): Promise<OutFile[]> => {
      const report = (value: number, done = 0) =>
        setProgress((now) => now && { ...now, done: now.done + done, byFile: { ...now.byFile, [id]: Math.max(now.byFile[id] ?? 0, value) } });
      try {
        const files = await job({ signal, onProgress: report });
        report(1, 1);
        return files;
      } catch (error) {
        if (isAbort(error)) return [];
        failed[id] = errorCode(error);
        report(1, 1);
        return [];
      }
    };
    const { each, all } = work;
    const files = each
      ? (await Promise.all(entries.map((entry) => attempt(entry.work.id, (context) => each(entry, context))))).flat()
      : await attempt(TOGETHER, (context) => all(entries, context));

    if (controller.current !== own) return false;
    controller.current = null;
    setProgress(null);
    if (signal.aborted) {
      setMessage(T.run.cancelled);
      return false;
    }
    setFailures(failed);
    const bad = Object.keys(failed).length;
    if (!files.length) {
      setMessage(T.run.failed);
      return false;
    }
    setOutcome({ files, key, failed: bad });
    setUnsaved(true);
    setMessage(bad ? T.run.doneSome(files.length, bad) : T.run.done(files.length));
    return true;
  };

  return {
    /** `null` while nothing runs. */
    progress: progress && { ...progress, portion: sum(Object.values(progress.byFile)) / progress.total },
    failures,
    outcome,
    /** The last thing to tell people who cannot see the page. */
    message,
    start,
    cancel: () => controller.current?.abort(),
    forget,
  };
}
