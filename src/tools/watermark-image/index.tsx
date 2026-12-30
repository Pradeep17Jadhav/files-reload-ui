import { useState } from "react";
import { useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { WATERMARK_DEFAULTS, watermarkMissing, WatermarkOptions, type WatermarkContent } from "../../components/WatermarkOptions";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

export default function WatermarkImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, WATERMARK_DEFAULTS);
  const [content, setContent] = useState<WatermarkContent>({ text: "", image: null });
  const missing = watermarkMissing(settings, content);
  return (
    <ImageTool
      tool={tool}
      runLabel={T.tool.watermark.run}
      suffix="watermarked"
      preview="edit"
      ops={() => (missing ? [] : [{ type: "watermark", ...settings, text: content.text, image: settings.kind === "image" ? content.image : null }])}
      extraKey={JSON.stringify([settings, content.text, content.image?.size])}
      blocked={() => missing}
      options={() => <WatermarkOptions settings={settings} onSettings={set} content={content} onContent={setContent} />}
    />
  );
}
