import { ImageTool } from "../../components/image/ImageTool";
import { useWatermark } from "../../components/WatermarkOptions";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

export default function WatermarkImage({ tool }: ToolProps) {
  const { mark, missing, options } = useWatermark(tool.id);
  return (
    <ImageTool
      tool={tool}
      runLabel={TOOL.watermark.run}
      suffix="watermarked"
      preview="edit"
      ops={() => (missing ? [] : [{ type: "watermark", ...mark }])}
      settings={mark}
      blocked={() => missing}
      options={() => options}
    />
  );
}
