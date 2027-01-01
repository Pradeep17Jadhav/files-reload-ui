import { Fragment, type ReactNode } from "react";
import type { ImageOutput, Op } from "../../engines/image/types";
import type { ImageKind } from "../../lib/fileType";
import { keyOf } from "../../lib/keyOf";
import { outName } from "../../lib/names";
import { cameAs, originOf, plainOrigin, type ImageOrigin } from "../../lib/workFiles";
import { T } from "../../text/en";
import { flatColor, runImage, runVersions, type ImageRequest } from "../../workers/clients";
import { useSettings } from "../hooks";
import { noteOnFirst, type ImageEntry, type OutFile } from "../workspace/entries";
import type { RunContext } from "../workspace/useRun";
import { Workspace, type StageContext, type ToolParts } from "../workspace/Workspace";
import { OUTPUT_DEFAULTS, resolveOutput, type OutputSettings } from "./output";
import { OutputOptions } from "./OutputOptions";
import { ComparePreview, EditPreview, PictureView, QualityPreview } from "./Preview";

export interface Version {
  /** Takes the place of the `suffix` of the tool. */
  suffix: string;
  /** What is done after the edits that all versions share. */
  ops: Op[];
}

export interface ImageToolProps extends ToolParts<ImageEntry> {
  /** Goes into the name of the result: `photo-resized.jpg`. */
  suffix: string;
  /** The edits for one picture. Without any, it is only written in another way. */
  ops?(entry: ImageEntry): Op[];
  /** The picture after the edits, the same beside the original, the real file beside the original, or the picture as it came. */
  preview: "edit" | "compare" | "quality" | "none";
  /** Takes the place of the preview, such as a cropper. With `null`, the preview stays. */
  stage?(context: StageContext<ImageEntry>): ReactNode;
  /** Leaves clear areas behind, such as round corners. */
  makesClear?: boolean;
  /** Leaves out "Same as the original", for a tool that is about the format. */
  mustChoose?: boolean;
  /** Writes the picture again even without edits, to make it smaller. */
  recompress?: boolean;
  /** Choices about the file that this tool makes itself. */
  hide?: readonly "metadata"[];
  /** Lets a person lower the quality, for a smaller file. */
  askQuality?: boolean;
  /** Ignores edits by the tool before, for a tool that only looks at the file. */
  usesFile?: boolean;
  /** Several results for each picture, such as sizes, in the place of one. */
  versions?: ((entry: ImageEntry) => Version[] | null) | undefined;
  adjust?(output: ImageOutput): ImageOutput;
  defaults?: Partial<OutputSettings>;
}

/** A tool that makes one picture out of each picture. It brings the choices about the format, the preview and the run. */
export function ImageTool({
  suffix, ops = () => [], preview, stage, makesClear = false, mustChoose = false, recompress = false, hide = [], askQuality = false, usesFile = false, versions,
  adjust = (output) => output, defaults, settings, options, ...parts
}: ImageToolProps) {
  const [output, setOutput] = useSettings<OutputSettings>(`${parts.tool.id}-output`, { ...OUTPUT_DEFAULTS, ...defaults });
  const allSettings = [settings, makesClear, output];

  const request = (entry: ImageEntry): ImageRequest => {
    const { work, image } = entry;
    const origin = usesFile ? { ...plainOrigin(work), stripped: work.origin?.stripped ?? false } : originOf(work);
    return { origin, ops: ops(entry), output: adjust(resolveOutput(cameAs(work).kind as ImageKind, image.alpha, output, makesClear, askQuality ? output.quality : 100)), recompress };
  };

  const several = async ({ work, image }: ImageEntry, job: ImageRequest, wanted: Version[], context: RunContext): Promise<OutFile[]> => {
    const { format } = job.output;
    const results = await runVersions(job, wanted.map((version) => version.ops), context);
    const notes = [...image.notes, ...(image.frames > 1 ? ["first-frame" as const] : [])].map((note) => T.notes[note]);
    return noteOnFirst(results.map(({ blob }, i) => ({
      name: outName(work.name, wanted[i]!.suffix, format), blob, kind: format, origin: originAfter({ ...job, ops: [...job.ops, ...wanted[i]!.ops] }),
    })), notes);
  };

  const each = async (entry: ImageEntry, context: RunContext): Promise<OutFile[]> => {
    const { work, image } = entry;
    const job = request(entry);
    const { format } = job.output;
    const wanted = versions?.(entry);
    if (wanted) return several(entry, job, wanted, context);
    let result = await runImage(job, context);
    if (recompress && job.origin.ops.length && work.kind === format && result.blob.size >= work.file.size) {
      // Edited just before, and that result is already the smaller one.
      result = { ...result, blob: work.file, notes: ["kept-original"] };
    }
    const notes = [...new Set([...image.notes, ...result.notes])].map((note) => T.notes[note]);
    const origin = job.ops.length ? { origin: originAfter(job) } : {};
    return [{ name: outName(work.name, suffix, format), blob: result.blob, kind: format, before: cameAs(work).size, notes, ...origin }];
  };

  const show = (context: StageContext<ImageEntry>): ReactNode => {
    const { active } = context;
    const own = stage?.(context);
    if (own) return own;
    if (preview === "none") return <PictureView blob={active.image.preview} name={active.work.name} />;
    const Preview = preview === "edit" ? EditPreview : preview === "compare" ? ComparePreview : QualityPreview;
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
          <OutputOptions entries={context.ready} settings={output} onChange={setOutput} makesClear={makesClear} mustChoose={mustChoose} hide={hide} askQuality={askQuality} />
        </>
      )}
    />
  );
}

/** What the next tool needs to do its edits on the same pixels. */
function originAfter({ origin, ops, output }: ImageRequest): ImageOrigin {
  const flat = flatColor(output);
  return {
    ...origin,
    ops: [...origin.ops, ...ops, ...(flat ? [{ type: "flatten", color: flat } as const] : [])],
    stripped: output.removeMetadata || origin.stripped,
  };
}
