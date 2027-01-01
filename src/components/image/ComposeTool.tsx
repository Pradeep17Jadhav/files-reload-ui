import type { ReactNode } from "react";
import { Text } from "uireload/components/text";
import type { Composition } from "../../engines/image/compose";
import { originOf } from "../../lib/workFiles";
import { T } from "../../text/en";
import { runComposition } from "../../workers/clients";
import { useSettings } from "../hooks";
import { StageFigure } from "../Stage";
import { joinedName, type ImageEntry } from "../workspace/entries";
import { Workspace, type StageContext, type ToolParts } from "../workspace/Workspace";
import { Composed } from "./Composed";
import { OUTPUT_DEFAULTS, resolveOutput, type OutputSettings } from "./output";
import { OutputOptions } from "./OutputOptions";

interface Props extends ToolParts<ImageEntry> {
  /** Name of the result. */
  name: string;
  /** What can be done on the pictures, in words. */
  hint?: string;
  /** Where each picture goes. */
  compose(entries: readonly ImageEntry[]): Composition;
  /** Takes the place of the plain preview, for a tool with something to do on the pictures. */
  draw?(context: StageContext<ImageEntry>, composition: Composition): ReactNode;
}

/** A tool that makes one picture out of several. Behind them is a color, or nothing. */
export function ComposeTool({ name, hint, compose, draw, settings, options, blocked, ...parts }: Props) {
  const [output, setOutput] = useSettings<OutputSettings>(`${parts.tool.id}-output`, { ...OUTPUT_DEFAULTS, format: "jpg", background: "solid" });
  // The engine lays the color behind the pictures at the end, and the page does the same here.
  const back = output.background === "solid" ? output.color : null;
  const allowed = (context: StageContext<ImageEntry>) => blocked?.(context) ?? null;
  return (
    <Workspace<ImageEntry>
      {...parts}
      reorder
      blocked={allowed}
      settings={[settings, output]}
      stage={(context) => {
        if (allowed(context)) return null;
        const composition = { ...compose(context.ready), color: back };
        return (
          <StageFigure caption={<><span className="quick-size">{T.compose.size(composition.width, composition.height)}</span>{hint && <Text as="span" size="sm" tone="muted">{hint}</Text>}</>}>
            {draw?.(context, composition) ?? <Composed entries={context.ready} composition={composition} />}
          </StageFigure>
        );
      }}
      options={(context) => (
        <>
          {options?.(context)}
          <OutputOptions entries={context.ready.slice(0, 1)} settings={output} onChange={setOutput} makesClear mustChoose hide={["metadata"]} />
        </>
      )}
      all={async (entries, run) => {
        const written = resolveOutput("jpg", false, output, true);
        const [origins, composition] = [entries.map(({ work }) => originOf(work)), compose(entries)];
        const { blob } = await runComposition(origins, composition, written, run);
        return [{
          name: `${joinedName(entries, name)}.${written.format}`, blob, kind: written.format,
          ...(written.format === "png" ? {} : { lossless: async () => (await runComposition(origins, composition, { ...written, format: "png" }, {})).blob }),
        }];
      }}
    />
  );
}
