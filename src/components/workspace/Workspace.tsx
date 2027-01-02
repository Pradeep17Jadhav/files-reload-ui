import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "uireload/components/alert";
import { Button } from "uireload/components/button";
import { FileUpload } from "uireload/components/file-upload";
import { Link } from "uireload/components/link";
import CameraOutlined from "uireload/icons/CameraOutlined";
import { RouterLink } from "../../app/RouterLink";
import { setInUse } from "../../app/session";
import { ACCEPT } from "../../lib/fileType";
import { keyOf } from "../../lib/keyOf";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolMeta } from "../../tools/registry";
import { forgetMade } from "../../workers/clients";
import { ChoiceButtons } from "../fields";
import { usePastedFiles } from "../hooks";
import { ZoomScope } from "../Zoom";
import { ToolHead } from "../ToolHead";
import type { Entry } from "./entries";
import { FileList } from "./FileList";
import { ResultPreview } from "./ResultPreview";
import { Results } from "./Results";
import { RunPanel } from "./RunPanel";
import { useFiles } from "./useFiles";
import { TOGETHER, useRun, type Work } from "./useRun";

/** What a tool knows when it draws its parts. There is always at least one file that can be used. */
export interface StageContext<E extends Entry = Entry> {
  /** The files that can be used, in order. */
  ready: E[];
  active: E;
  /** Makes another file the active one. */
  activate(id: string): void;
  /** Puts the files that can be used into another order. */
  arrange(ids: string[]): void;
}

export interface ToolParts<E extends Entry> {
  tool: ToolMeta;
  /** Words on the main button. */
  runLabel: string;
  /** Everything that the result depends on besides the files, to say when it is out of date. Never a password. */
  settings: unknown;
  /** The choices of this tool. */
  options?: ((context: StageContext<E>) => ReactNode) | undefined;
  /** Every `Task` that looks into the files by itself. They go on when another file becomes the active one. */
  background?: ((context: StageContext<E>) => ReactNode) | undefined;
  /** Why it cannot start yet, in words, or `null`. */
  blocked?: ((context: StageContext<E>) => string | null) | undefined;
  /** People can put the files in another order. */
  reorder?: boolean;
  minFiles?: number;
  /** Another way to get files, such as a recording. `first` while there are none. */
  source?: ((add: (files: File[]) => void, first: boolean, disabled: boolean) => ReactNode) | undefined;
}
export type WorkspaceProps<E extends Entry> = ToolParts<E> & Work<E> & {
  /** What is shown large: a preview, a page grid, a cropper. */
  stage(context: StageContext<E>): ReactNode;
};

/**
 * The page of every tool: its files, its choices, the run and the results. Tools for one kind of file start from
 * `PdfTool` or `ImageTool`, which are built on this. `E` says what is known about the files, given what the tool accepts.
 */
export function Workspace<E extends Entry = Entry>(props: WorkspaceProps<E>) {
  const { tool, minFiles = 1 } = props;
  const settingsKey = keyOf(props.settings);
  const run = useRun<E>(props);
  const [view, setView] = useState<"edit" | "result">("edit");
  const [picked, setPicked] = useState(0);
  const files = useFiles(tool, () => {
    run.forget();
    setView("edit");
  });
  const { entries } = files;
  const running = run.progress !== null;
  const empty = !entries.length;
  // Before the first picture of the new layout, so that the page does not jump.
  useLayoutEffect(() => setInUse(!empty), [empty]);
  const resultsRef = useRef<HTMLElement>(null);
  usePastedFiles((pasted) => { if (!running) void files.add(pasted); });

  const { outcome } = run;
  // What was made for this tool is of no use to the next one.
  useEffect(() => forgetMade, []);
  useEffect(() => {
    if (!outcome) return;
    resultsRef.current?.focus({ preventScroll: true });
    // At once, not gliding: a click on a button that is still moving gets lost.
    resultsRef.current?.scrollIntoView({ block: "start" });
  }, [outcome]);

  const ready = files.ready as E[];
  const active = files.active as E | undefined;
  const context: StageContext<E> | null = active ? { ready, active, activate: files.activate, arrange: files.arrange } : null;
  const reason = entries.some((entry) => entry.status === "checking" || entry.next) ? T.files.waiting
    : !context ? T.files.noneReady
    : ready.length < minFiles ? T.files.needMore(minFiles)
    : (props.blocked?.(context) ?? null);
  const start = async () => {
    setView("edit");
    if (await run.start(ready, settingsKey)) {
      setPicked(0);
      setView("result");
    }
  };

  const result = view === "result" ? outcome : null;
  const tabs = outcome && (
    <ChoiceButtons size="sm" label={T.results.view} value={view} onChange={setView}
      options={[{ value: "edit", label: T.results.edit }, { value: "result", label: T.results.title }]} />
  );
  const source = props.source?.((added) => void files.add(added), !entries.length, running);
  const upload = <>{source}<AddFiles tool={tool} first={!entries.length} small={!!source} disabled={running} onFiles={(added, more) => void files.add(added, more)} onReject={files.setRejected} /></>;

  return (
    <div className="page tool-page">
      <ToolHead tool={tool} />
      <p className="sr-only" role="status">{run.message}</p>
      {context && props.background?.(context)}
      {files.rejected > 0 && <Alert tone="warning" size="sm" dismissible onDismiss={() => files.setRejected(0)}>
        {T.files.rejected(files.rejected)}{tool.otherwise && <>{" "}<Link as={RouterLink} href={`/${tool.otherwise}/`}>{TOOL.extractAudio.insteadLink}</Link></>}
      </Alert>}

      {files.tooMany && <Alert tone="info" size="sm" dismissible onDismiss={() => files.setTooMany(false)}>{T.files.onlyOne}</Alert>}
      {!entries.length ? upload : (
        <div className="workspace" data-view={result ? "result" : "edit"} data-many={tool.multiple || undefined}>
          <FileList
            entries={entries}
            activeId={tool.multiple ? active?.work.id : undefined}
            onActivate={(id) => { files.activate(id); setView("edit"); }}
            failures={run.failures}
            progress={run.progress?.byFile}
            reorder={!!props.reorder && !running}
            single={!tool.multiple}
            locked={running}
            onOrder={files.arrange}
            onRemove={files.remove}
            onRemoveAll={files.removeAll}
            onChange={files.change}
            editable={!tool.asIs}
            action={upload}
          />
          <div className="stage">
            {run.failures[TOGETHER] && <Alert size="sm" tone="danger" title={T.run.failed}>{T.errors[run.failures[TOGETHER]]}</Alert>}
            {ready.some((entry) => entry.pdf?.signed) && <Alert size="sm" tone="warning">{T.files.signed}</Alert>}
            {result
              ? <ZoomScope key={`result ${picked}`}><ResultPreview file={result.files[picked]!} /></ZoomScope>
              : context && <ZoomScope key="edit">{props.stage(context)}</ZoomScope>}
          </div>
          {result
            ? <Results sectionRef={resultsRef} tabs={tabs} tool={tool} files={result.files} failed={result.failed} stale={result.key !== settingsKey} picked={picked} onPick={setPicked} />
            : <RunPanel name={tool.name} tabs={tabs} options={context && props.options?.(context)} progress={run.progress} reason={reason} runLabel={props.runLabel} onStart={() => void start()} onCancel={run.cancel} />}
        </div>
      )}
    </div>
  );
}

interface AddFilesProps {
  tool: ToolMeta;
  /** No file is there yet. */
  first: boolean;
  /** There is another way to begin, which is the usual one. */
  small: boolean;
  disabled: boolean;
  /** `more` when several were dropped on a tool for one. */
  onFiles(files: File[], more?: boolean): void;
  onReject(count: number): void;
}

/** A large place to drop files on, or a small button once there are some. */
function AddFiles({ tool, first, small, disabled, onFiles, onReject }: AddFilesProps) {
  const camera = useRef<HTMLInputElement>(null);
  /** The field only hands on the first of several files, so they are counted before it sees them. */
  const more = useRef(false);
  const upload = (
    <div className="drop-place" onDropCapture={(event) => { more.current = event.dataTransfer.files.length > 1; }}><FileUpload
      multiple={tool.multiple}
      value={[]}
      showList={false}
      disabled={disabled}
      accept={tool.accepts.map((group) => ACCEPT[group]).join(",")}
      onFilesAdd={(files) => { onFiles(files, more.current); more.current = false; }}
      onReject={(files) => onReject(files.length)}
      {...(first
        ? { className: small ? "first-drop small" : "first-drop", size: small ? "sm" : "lg", variant: "dropzone", hint: T.files.local, prompt: T.files.prompt(tool.accepts, tool.multiple, tool.only?.includes("mp4")) }
        : { className: "add-more", size: "sm", variant: "button", prompt: tool.multiple ? T.files.add : T.files.another })}
    /></div>
  );
  if (!tool.camera) return upload;
  return (
    <>
      {upload}
      <Button className="camera" size={first ? "lg" : "sm"} startIcon={<CameraOutlined />} disabled={disabled} onClick={() => camera.current?.click()}>{T.files.camera}</Button>
      {/* The system opens its own camera, so this site never asks to use it. */}
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" aria-label={T.files.camera}
        onChange={({ target }) => { if (target.files?.length) onFiles([...target.files]); target.value = ""; }} />
    </>
  );
}
