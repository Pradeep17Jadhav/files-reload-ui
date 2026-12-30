import { ImageTool } from "../../components/image/ImageTool";
import { useWatermark } from "../../components/WatermarkOptions";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

export default function WatermarkImage({ tool }: ToolProps) {
  const { mark, missing, options } = useWatermark(tool.id);
  return (
    <ImageTool
      tool={tool}
      runLabel={T.tool.watermark.run}
      suffix="watermarked"
      preview="edit"
      ops={() => (missing ? [] : [{ type: "watermark", ...mark }])}
      settings={mark}
      blocked={() => missing}
      options={() => options}
    />
  );
}
