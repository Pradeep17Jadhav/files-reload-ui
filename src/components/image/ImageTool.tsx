import type { ReactNode } from "react";
import type { ImageOutput, Op } from "../../engines/image/types";
import { ALPHA_FORMATS } from "../../engines/image/types";
import type { ImageKind } from "../../lib/fileType";
import { outName } from "../../lib/names";
import { T } from "../../text/en";
import type { ToolMeta } from "../../tools/registry";
import { plainOrigin, runImage, type ImageRequest } from "../../workers/clients";
import { useSettings } from "../hooks";
import type { ImageOrigin } from "../workspace/files";
import { Workspace, type Entry, type OutFile, type StageContext } from "../workspace/Workspace";
import { OUTPUT_DEFAULTS, resolveOutput, type OutputSettings } from "./output";
import { OutputOptions } from "./OutputOptions";
import { EditPreview, PictureView, QualityPreview } from "./Preview";

export interface ImageToolProps {
  tool: ToolMeta;
  runLabel: string;
  /** Goes into the name of the result: `photo-resized.jpg`. */
  suffix: string;
  /** The edits for one picture. */
  ops(entry: Entry): Op[];
  options?: (context: StageContext) => ReactNode;
  preview: "edit" | "quality" | "none";
  /** Takes the place of the preview, such as a cropper. */
  stage?: (context: StageContext) => ReactNode;
  makesClear?: boolean;
  mustChoose?: boolean;
  recompress?: boolean;
  hideQuality?: boolean;
  hideMetadata?: boolean;
  /** Ignores edits by the tool before, for a tool that only looks at the file. */
  usesFile?: boolean;
  adjust?: (output: ImageOutput) => ImageOutput;
  defaults?: Partial<OutputSettings>;
  blocked?: (context: StageContext) => string | null;
  extraKey: string;
}

export function ImageTool(props: ImageToolProps) {
  const { tool, suffix, ops, makesClear = false, recompress = false, adjust = (output) => output } = props;
  const [output, setOutput] = useSettings<OutputSettings>(`${tool.id}-output`, { ...OUTPUT_DEFAULTS, ...props.defaults });
  const optionsKey = `${props.extraKey}|${makesClear}|${JSON.stringify(output)}`;

  const request = (entry: Entry): ImageRequest => {
    const { work, image } = entry;
    const origin = (!props.usesFile && work.origin) || { ...plainOrigin(work), stripped: work.origin?.stripped ?? false };
    return { origin, ops: ops(entry), output: adjust(resolveOutput(work.kind as ImageKind, !!image?.alpha, output, makesClear)), recompress };
  };

  const each = async (entry: Entry, options: { signal: AbortSignal; onProgress(value: number): void }): Promise<OutFile[]> => {
    const job = request(entry);
    const { work, image } = entry;
    let result = await runImage(job, options);
    const { format, background, removeMetadata } = job.output;
    if (recompress && job.origin.ops.length && work.kind === format && result.blob.size >= work.size) {
      // Edited just before, and that result is already the smaller one.
      result = { ...result, blob: work.file, notes: ["kept-original"] };
    }
    const allOps = [...job.origin.ops, ...job.ops];
    const flat = background ?? (ALPHA_FORMATS.includes(format) ? null : "#ffffff");
    const origin: ImageOrigin | null = job.ops.length
      ? { ...job.origin, ops: flat ? [...allOps, { type: "flatten", color: flat }] : allOps, stripped: removeMetadata || job.origin.stripped }
      : null;
    const notes = [...new Set([...(image?.notes ?? []), ...result.notes])].map((note) => T.notes[note]);
    return [{ name: outName(work.name, suffix, format), blob: result.blob, kind: format, before: work.size, notes, ...(origin ? { origin } : {}) }];
  };

  const stage = (context: StageContext) => {
    const { active } = context;
    if (!active?.image) return null;
    if (props.stage) return props.stage(context);
    if (props.preview === "none") return <PictureView key={active.work.id} blob={active.image.preview} name={active.work.name} />;
    const job = request(active);
    const slow = job.output.format === "avif" || (!!job.output.targetBytes && active.image.width * active.image.height > 4_000_000);
    return props.preview === "edit"
      ? <EditPreview key={active.work.id} entry={active} request={job} requestKey={optionsKey} />
      : <QualityPreview key={active.work.id} entry={active} request={job} requestKey={optionsKey} slow={slow} />;
  };

  return (
    <Workspace
      tool={tool}
      runLabel={props.runLabel}
      optionsKey={optionsKey}
      each={each}
      {...(props.blocked ? { blocked: props.blocked } : {})}
      stage={stage}
      options={(context) => (
        <>
          {props.options?.(context)}
          <OutputOptions entries={context.ready} settings={output} onChange={setOutput} makesClear={makesClear}
            mustChoose={!!props.mustChoose} hideQuality={!!props.hideQuality} hideMetadata={!!props.hideMetadata} />
        </>
      )}
    />
  );
}
