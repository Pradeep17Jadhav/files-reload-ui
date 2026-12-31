import { Fragment, type ReactNode } from "react";
import type { PdfOutput } from "../../engines/pdf/types";
import { keyOf } from "../../lib/keyOf";
import { workKey } from "../../lib/workFiles";
import { useKept } from "../hooks";
import { pdfOut, type OutFile, type PdfEntry } from "../workspace/entries";
import type { RunContext } from "../workspace/useRun";
import { Workspace, type StageContext, type ToolParts } from "../workspace/Workspace";
import type { RunOptions } from "../../workers/pool";
import { PdfPreview } from "./PdfPreview";
import { PdfViewer } from "./PdfViewer";

type Making =
  | {
      /** Makes one PDF out of each PDF. */
      make(entry: PdfEntry, options: RunOptions): Promise<Blob | PdfOutput>;
      /** Goes into the name of the result: `letter-signed.pdf`. */
      suffix: string;
      /** Says how much smaller the result is. */
      compare?: boolean;
      /** Shows the result while the choices change, instead of the file as it came. */
      preview?: boolean;
      /** The result has other pages than the file, so it is read again. */
      newPages?: boolean;
      each?: never;
    }
  | {
      /** For results that are several files, or not PDFs. */
      each(entry: PdfEntry, context: RunContext): Promise<OutFile[]>;
      make?: never;
    };

export type PdfToolProps = ToolParts<PdfEntry> & Making & {
  /** What is shown large instead of the pages, such as a grid to choose from. */
  stage?(context: StageContext<PdfEntry>): ReactNode;
};

const asOutput = (made: Blob | PdfOutput): PdfOutput => (made instanceof Blob ? { blob: made, notes: [] } : made);

/** A tool that works on one PDF after the other. It brings the pages to look at, the preview and the run. */
export function PdfTool(props: PdfToolProps) {
  const { tool, runLabel, settings, options, background, blocked } = props;
  const once = useKept<PdfOutput>(({ blob }) => blob.size);
  // Only results with a preview are kept, since what they depend on is all in the settings. A password never is.
  const make = props.make && ((entry: PdfEntry, run: RunOptions): Promise<PdfOutput> => {
    const fresh = async () => asOutput(await props.make(entry, run));
    return props.preview ? once(keyOf([workKey(entry.work), settings]), fresh) : fresh();
  });
  const each: (entry: PdfEntry, context: RunContext) => Promise<OutFile[]> = make
    ? async (entry: PdfEntry, context: RunContext) => {
        const { blob, notes } = await make(entry, context);
        return [pdfOut(entry, props.suffix, blob, notes, props.compare)];
      }
    : props.each!;

  const show = (context: StageContext<PdfEntry>): ReactNode => {
    if (props.stage) return props.stage(context);
    const { active } = context;
    const { file, size } = active.work;
    const { sizes } = active.pdf;
    if (!make || !props.preview) return <PdfViewer file={file} sizes={sizes} />;
    return (
      <PdfPreview start={{ file, sizes }} bytes={size} previewKey={keyOf(settings)}
        newPages={props.newPages ?? false} make={blocked?.(context) ? null : async (run) => (await make(active, run)).blob} />
    );
  };

  return (
    <Workspace<PdfEntry> tool={tool} runLabel={runLabel} settings={settings} options={options} background={background} blocked={blocked} each={each}
      // Another file starts over with its first page.
      stage={(context) => <Fragment key={context.active.work.id}>{show(context)}</Fragment>} />
  );
}
