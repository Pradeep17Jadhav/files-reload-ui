import { ChoiceList } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { FrameFields, frameOf, isClear, type FrameSettings } from "../../components/image/FrameFields";
import { ImageTool } from "../../components/image/ImageTool";
import { ShapePicker } from "../../components/ShapePicker";
import type { ImageEntry } from "../../components/workspace/entries";
import { sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { scaledSize } from "../../lib/geometry";
import { ratioOf } from "../../lib/shapes";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.tool.square;
const SIDES = [0, 400, 800, 1080, 2048].map((side) => ({ value: side, label: side ? `${side} px` : T.quick.same }));

const DEFAULTS: FrameSettings & { shape: string; side: number } = { shape: "1:1", side: 0, margin: 0, foot: 0, fill: "blur", color: "#ffffff", radius: 0, shadow: false };

export default function SquareImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { shape, side, ...frame } = settings;
  const ops = ({ image }: ImageEntry): Op[] => {
    const framed: Op = { type: "frame", ...frameOf(frame, ratioOf(shape, image)) };
    if (!side) return [framed];
    const whole = sizeAfter(image, [framed]);
    return [framed, { type: "resize", unit: "px", ...scaledSize(whole, side / Math.max(whole.width, whole.height)), fit: "exact", enlarge: true }];
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={shape === "1:1" ? t.run : t.runShape}
      suffix={shape === "1:1" ? "square" : shape.replace(":", "x")}
      preview="edit"
      makesClear={isClear(frame)}
      settings={settings}
      ops={ops}
      options={() => (
        <>
          <ShapePicker value={shape} onChange={(next) => set({ shape: next })} />
          <FrameFields value={frame} onChange={set} />
          <ChoiceList label={t.side} value={side} options={SIDES} onChange={(next) => set({ side: next })} />
        </>
      )}
    />
  );
}
