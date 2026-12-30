import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { Avatar } from "uireload/components/avatar";
import { Button } from "uireload/components/button";
import { FileUpload } from "uireload/components/file-upload";
import { Loader } from "uireload/components/loader";
import { PageHeader } from "uireload/components/page-header";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import { ToggleButton } from "uireload/components/toggle-button";
import { ToggleButtonGroup } from "uireload/components/toggle-button-group";
import { setUnsaved, takeHandoff } from "../../app/session";
import type { ImageInfo } from "../../engines/image/types";
import type { PdfInfo } from "../../engines/pdf/types";
import { errorCode, isAbort, type ErrorCode } from "../../lib/errors";
import { ACCEPT_IMAGE, ACCEPT_PDF } from "../../lib/fileType";
import { svgWidth } from "../../lib/svg";
import { T } from "../../text/en";
import type { ToolMeta } from "../../tools/registry";
import { inspectImage, inspectPdf } from "../../workers/clients";
import { FileList } from "./FileList";
import { makeWorkFiles, type WorkFile } from "./files";
import { ResultPreview } from "./ResultPreview";
import { Results, type OutFile } from "./Results";

export type { OutFile };

export interface Entry {
  work: WorkFile;
  status: "checking" | "ready" | "error";
  image?: ImageInfo;
  pdf?: PdfInfo;
  error?: ErrorCode;
}

export interface RunContext {
  signal: AbortSignal;
  onProgress(value: number): void;
}

export interface StageContext {
  /** The files that can be used, in order. */
  ready: Entry[];
  active: Entry | undefined;
  /** Makes another file the active one. */
  activate(id: string): void;
}

interface WorkspaceProps {
  tool: ToolMeta;
  runLabel: string;
  /** The choices of this tool. */
  options?: (context: StageContext) => ReactNode;
  /** What is shown large: a preview, a page grid, a cropper. */
  stage: (context: StageContext) => ReactNode;
  /** Handles one file at a time, so that one bad file never stops the others. */
  each?: (entry: Entry, context: RunContext) => Promise<OutFile[]>;
  /** Handles all files together. */
  all?: (entries: Entry[], context: RunContext) => Promise<OutFile[]>;
  reorder?: boolean;
  minFiles?: number;
  /** Why it cannot start yet, in words, or `null`. */
  blocked?: (context: StageContext) => string | null;
  /** For Unlock PDF, which wants the files that every other tool turns away. */
  wantsProtected?: boolean;
  /** Changes with the options, to say when a result is out of date. */
  optionsKey: string;
}

interface Run {
  done: number;
  total: number;
  progress: Record<string, number>;
}

export function Workspace(props: WorkspaceProps) {
  const { tool, each, all, wantsProtected = false, minFiles = 1, optionsKey } = props;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [failures, setFailures] = useState<Record<string, ErrorCode>>({});
  const [outcome, setOutcome] = useState<{ files: OutFile[]; key: string; failed: number } | null>(null);
  const [view, setView] = useState<"edit" | "result">("edit");
  const [picked, setPicked] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [message, setMessage] = useState("");
  const abort = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLElement>(null);

  const patch = useCallback((id: string, change: Partial<Entry>) => {
    setEntries((now) => now.map((entry) => (entry.work.id === id ? { ...entry, ...change } : entry)));
  }, []);

  const check = useCallback(async (work: WorkFile) => {
    try {
      if (work.error) throw Object.assign(new Error(), { code: work.error });
      if (work.kind === "pdf") {
        const pdf = await inspectPdf(work.file, wantsProtected);
        patch(work.id, { status: "ready", ...(pdf ? { pdf } : {}) });
      } else {
        const drawn = work.kind === "svg" && work.svgWidth === null ? { ...work, svgWidth: await svgWidth(work.file) } : work;
        const image = await inspectImage(drawn);
        // A width typed meanwhile starts a check of its own, which wins.
        patch(work.id, { status: "ready", image, work: drawn });
      }
    } catch (error) {
      if (!isAbort(error)) patch(work.id, { status: "error", error: work.error ?? errorCode(error) });
    }
  }, [patch, wantsProtected]);

  const take = useCallback((added: WorkFile[]) => {
    const usable = added.filter((work) => work.error || tool.accepts.includes(work.kind === "pdf" ? "pdf" : "image"));
    setRejected(added.length - usable.length);
    if (!usable.length) return;
    const chosen = tool.multiple ? usable : usable.slice(0, 1);
    const fresh = chosen.map((work): Entry => ({ work, status: "checking" }));
    setEntries((now) => (tool.multiple ? [...now, ...fresh] : fresh));
    setActiveId((now) => (tool.multiple && now ? now : fresh[0]!.work.id));
    setOutcome(null);
    setFailures({});
    for (const work of chosen) void check(work);
  }, [check, tool]);

  const add = useCallback(async (files: File[]) => take(await makeWorkFiles(files)), [take]);

  useEffect(() => {
    const files = takeHandoff();
    if (files.length) take(files);
  }, [take]);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length && !event.defaultPrevented && !abort.current) void add(files);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, [add]);

  useEffect(() => () => {
    abort.current?.abort();
    setUnsaved(false);
  }, []);

  useEffect(() => {
    if (!outcome) return;
    resultsRef.current?.focus({ preventScroll: true });
    // At once, not gliding: a click on a button that is still moving gets lost.
    resultsRef.current?.scrollIntoView({ block: "start" });
  }, [outcome]);

  const ready = entries.filter((entry) => entry.status === "ready");
  const active = ready.find((entry) => entry.work.id === activeId) ?? ready[0];
  const context: StageContext = { ready, active, activate: setActiveId };
  const checking = entries.some((entry) => entry.status === "checking");
  const reason = checking ? T.files.waiting
    : !ready.length ? T.files.noneReady
    : ready.length < minFiles ? T.files.needMore(minFiles)
    : (props.blocked?.(context) ?? null);

  const start = async () => {
    const controller = new AbortController();
    abort.current = controller;
    const { signal } = controller;
    const total = each ? ready.length : 1;
    setOutcome(null);
    setUnsaved(false);
    setFailures({});
    setView("edit");
    setMessage(T.run.working);
    setRun({ done: 0, total, progress: {} });
    const progressOf = (id: string) => (value: number) =>
      setRun((now) => now && { ...now, progress: { ...now.progress, [id]: Math.max(now.progress[id] ?? 0, value) } });

    const failed: Record<string, ErrorCode> = {};
    let files: OutFile[] = [];
    if (each) {
      const parts = await Promise.all(ready.map(async (entry) => {
        const { id } = entry.work;
        try {
          const out = await each(entry, { signal, onProgress: progressOf(id) });
          setRun((now) => now && { ...now, done: now.done + 1, progress: { ...now.progress, [id]: 1 } });
          return out;
        } catch (error) {
          if (!isAbort(error)) {
            failed[id] = errorCode(error);
            setRun((now) => now && { ...now, done: now.done + 1 });
          }
          return [];
        }
      }));
      files = parts.flat();
    } else if (all) {
      try {
        files = await all(ready, { signal, onProgress: progressOf("all") });
      } catch (error) {
        if (!isAbort(error)) failed["all"] = errorCode(error);
      }
    }
    if (abort.current !== controller) return;
    abort.current = null;
    setRun(null);
    if (signal.aborted) {
      setMessage(T.run.cancelled);
      return;
    }
    setFailures(failed);
    const bad = Object.keys(failed).length;
    if (files.length) {
      setOutcome({ files, key: optionsKey, failed: bad });
      setPicked(0);
      setView("result");
      setUnsaved(true);
      setMessage(bad ? T.run.doneSome(files.length, bad) : T.run.done(files.length));
    } else setMessage(T.run.failed);
  };

  const cancel = () => {
    const controller = abort.current;
    controller?.abort();
  };

  const change = (id: string, values: Partial<WorkFile>) => {
    const entry = entries.find((candidate) => candidate.work.id === id);
    if (!entry) return;
    const work = { ...entry.work, ...values };
    patch(id, { work });
    setOutcome(null);
    void check(work);
  };

  const accept = tool.accepts.map((group) => (group === "pdf" ? ACCEPT_PDF : ACCEPT_IMAGE)).join(",");
  const upload = (
    <FileUpload
      className={entries.length ? "add-more" : "first-drop"}
      size={entries.length ? "sm" : "lg"}
      multiple={tool.multiple}
      value={[]}
      showList={false}
      disabled={run !== null}
      accept={accept}
      variant={entries.length ? "button" : "dropzone"}
      prompt={entries.length
        ? (tool.multiple ? T.files.add : T.files.another)
        : T.files.prompt(tool.accepts.includes("image"), tool.accepts.includes("pdf"), tool.multiple)}
      {...(entries.length ? {} : { hint: T.files.local })}
      onFilesAdd={(files) => void add(files)}
      onReject={(files) => setRejected(files.length)}
    />
  );

  const values = run ? Object.values(run.progress) : [];
  const portion = run ? values.reduce((sum, value) => sum + value, 0) / run.total : 0;
  const signed = ready.some((entry) => entry.pdf?.signed);

  const result = view === "result" ? outcome : null;
  const tabs = outcome && (
    <ToggleButtonGroup fullWidth size="sm" label={T.results.view} value={view} onValueChange={(next) => next && setView(next as typeof view)}>
      <ToggleButton value="edit">{T.results.edit}</ToggleButton>
      <ToggleButton value="result">{T.results.title}</ToggleButton>
    </ToggleButtonGroup>
  );

  return (
    <div className="page tool-page">
      <PageHeader
        className="tool-head"
        size="sm"
        media={<Avatar shape="rounded" size="sm" tone={tool.group === "pdf" ? "primary" : "secondary"} aria-hidden="true">{tool.icon}</Avatar>}
        title={tool.name}
        description={tool.description}
      />
      <p className="sr-only" role="status">{message}</p>
      {rejected > 0 && <Alert tone="warning" size="sm" dismissible onDismiss={() => setRejected(0)}>{T.files.rejected(rejected)}</Alert>}

      {!entries.length ? upload : (
        <div className="workspace" data-view={result ? "result" : "edit"} data-many={tool.multiple || undefined}>
          <FileList
            entries={entries}
            activeId={tool.multiple ? active?.work.id : undefined}
            onActivate={(id) => { setActiveId(id); setView("edit"); }}
            failures={failures}
            progress={run?.progress}
            reorder={!!props.reorder && !run}
            single={!tool.multiple}
            locked={run !== null}
            onOrder={(ids) => {
              setEntries((now) => ids.map((id) => now.find((entry) => entry.work.id === id)!));
              setView("edit");
              setOutcome(null);
              setUnsaved(false);
            }}
            onRemove={(id) => {
              setEntries((now) => now.filter((entry) => entry.work.id !== id));
              setOutcome(null);
              setUnsaved(false);
            }}
            onChange={change}
            action={upload}
          />
          <div className="stage">
            {failures["all"] && <Alert size="sm" tone="danger" title={T.run.failed}>{T.errors[failures["all"]]}</Alert>}
            {signed && <Alert size="sm" tone="warning">{T.files.signed}</Alert>}
            {result
              ? <ResultPreview key={picked} file={result.files[picked]!} />
              : active && props.stage(context)}
          </div>
          {result ? (
            <Results sectionRef={resultsRef} tabs={tabs} tool={tool} files={result.files} failed={result.failed} stale={result.key !== optionsKey} picked={picked} onPick={setPicked} />
          ) : (
            <Tile
              as="aside"
              className="panel"
              maxHeight="100%"
              aria-label={tool.name}
              {...(tabs ? { header: tabs } : {})}
              footer={
                <Stack spacing={1} className="run">
                  {run ? (
                    <>
                      <Loader
                        label={T.run.working}
                        {...(portion > 0 ? { value: Math.min(99, Math.round(portion * 100)), showValue: true } : {})}
                        striped
                      />
                      <Text size="sm" tone="muted">{run.total > 1 ? T.run.fileOf(Math.min(run.total, run.done + 1), run.total) : T.run.working}</Text>
                      <Button fullWidth onClick={cancel}>{T.run.cancel}</Button>
                    </>
                  ) : (
                    <>
                      {reason && <Text id="why-not" size="sm" tone="muted">{reason}</Text>}
                      <Button
                        fullWidth size="lg" variant="solid" tone="primary" disabled={reason !== null}
                        {...(reason ? { "aria-describedby": "why-not" } : {})}
                        onClick={() => void start()}
                      >
                        {props.runLabel}
                      </Button>
                    </>
                  )}
                </Stack>
              }
            >
              {active && props.options
                ? <fieldset disabled={run !== null} className="options">{props.options(context)}</fieldset>
                : <Text size="sm" tone="muted">{T.files.noOptions}</Text>}
            </Tile>
          )}
        </div>
      )}
    </div>
  );
}
