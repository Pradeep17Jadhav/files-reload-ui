import { Fragment, type ReactNode } from "react";
import { ALPHA_FORMATS, type ImageOutput, type Op } from "../../engines/image/types";
import type { ImageKind } from "../../lib/fileType";
import { keyOf } from "../../lib/keyOf";
import { outName } from "../../lib/names";
import { plainOrigin, type ImageOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { runImage, type ImageRequest } from "../../workers/clients";
import { useSettings } from "../hooks";
import type { ImageEntry, OutFile } from "../workspace/entries";
import type { RunContext } from "../workspace/useRun";
import { Workspace, type StageContext, type ToolParts } from "../workspace/Workspace";
import { OUTPUT_DEFAULTS, resolveOutput, type OutputSettings } from "./output";
import { OutputOptions } from "./OutputOptions";
import { EditPreview, PictureView, QualityPreview } from "./Preview";

export interface ImageToolProps extends ToolParts<ImageEntry> {
  /** Goes into the name of the result: `photo-resized.jpg`. */
  suffix: string;
  /** The edits for one picture. Without any, it is only written in another way. */
  ops?(entry: ImageEntry): Op[];
  /** The picture after the edits, the real file beside the original, or the picture as it came. */
  preview: "edit" | "quality" | "none";
  /** Takes the place of the preview, such as a cropper. */
  stage?(context: StageContext<ImageEntry>): ReactNode;
  /** Leaves clear areas behind, such as round corners. */
  makesClear?: boolean;
  /** Leaves out "Same as the original", for a tool that is about the format. */
  mustChoose?: boolean;
  /** Writes the picture again even without edits, to make it smaller. */
  recompress?: boolean;
  /** Choices about the file that this tool makes itself. */
  hide?: readonly ("quality" | "metadata")[];
  /** Ignores edits by the tool before, for a tool that only looks at the file. */
  usesFile?: boolean;
  adjust?(output: ImageOutput): ImageOutput;
  defaults?: Partial<OutputSettings>;
}

/** A tool that makes one picture out of each picture. It brings the choices about the format, the preview and the run. */
export function ImageTool({
  suffix, ops = () => [], preview, stage, makesClear = false, mustChoose = false, recompress = false, hide = [], usesFile = false,
  adjust = (output) => output, defaults, settings, options, ...parts
}: ImageToolProps) {
  const [output, setOutput] = useSettings<OutputSettings>(`${parts.tool.id}-output`, { ...OUTPUT_DEFAULTS, ...defaults });
  const allSettings = [settings, makesClear, output];

  const request = (entry: ImageEntry): ImageRequest => {
    const { work, image } = entry;
    const origin = (!usesFile && work.origin) || { ...plainOrigin(work), stripped: work.origin?.stripped ?? false };
    return { origin, ops: ops(entry), output: adjust(resolveOutput(work.kind as ImageKind, image.alpha, output, makesClear)), recompress };
  };

  const each = async (entry: ImageEntry, context: RunContext): Promise<OutFile[]> => {
    const { work, image } = entry;
    const job = request(entry);
    const { format } = job.output;
    let result = await runImage(job, context);
    if (recompress && job.origin.ops.length && work.kind === format && result.blob.size >= work.size) {
      // Edited just before, and that result is already the smaller one.
      result = { ...result, blob: work.file, notes: ["kept-original"] };
    }
    const notes = [...new Set([...image.notes, ...result.notes])].map((note) => T.notes[note]);
    const origin = job.ops.length ? { origin: originAfter(job) } : {};
    return [{ name: outName(work.name, suffix, format), blob: result.blob, kind: format, before: work.size, notes, ...origin }];
  };

  const show = (context: StageContext<ImageEntry>): ReactNode => {
    const { active } = context;
    if (stage) return stage(context);
    if (preview === "none") return <PictureView blob={active.image.preview} name={active.work.name} />;
    const Preview = preview === "edit" ? EditPreview : QualityPreview;
    return <Preview entry={active} request={request(active)} requestKey={keyOf(allSettings)} />;
  };

  return (
    <Workspace<ImageEntry>
      {...parts}
      settings={allSettings}
      each={each}
      // Another picture starts over with its preview or its cropper.
      stage={(context) => <Fragment key={context.active.work.id}>{show(context)}</Fragment>}
      options={(context) => (
        <>
          {options?.(context)}
          <OutputOptions entries={context.ready} settings={output} onChange={setOutput} makesClear={makesClear} mustChoose={mustChoose} hide={hide} />
        </>
      )}
    />
  );
}

/** What the next tool needs to do its edits on the same pixels. */
function originAfter({ origin, ops, output }: ImageRequest): ImageOrigin {
  const flat = output.background ?? (ALPHA_FORMATS.includes(output.format) ? null : "#ffffff");
  return {
    ...origin,
    ops: [...origin.ops, ...ops, ...(flat ? [{ type: "flatten", color: flat } as const] : [])],
    stripped: output.removeMetadata || origin.stripped,
  };
}
