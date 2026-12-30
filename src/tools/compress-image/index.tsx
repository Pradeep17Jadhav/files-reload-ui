import { Switch } from "uireload/components/switch";
import { useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { TargetSize } from "../../components/TargetSize";
import { T } from "../../text/en";
import { toBytes, type ToolProps } from "../shared";

export default function CompressImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { mode: "quality" as "quality" | "target", size: 100 as number | null, unit: "KB" as "KB" | "MB", allowSmaller: true });
  const target = settings.mode === "target";
  return (
    <ImageTool
      tool={tool}
      runLabel={T.tool.compressImage.run}
      suffix="compressed"
      preview="quality"
      recompress
      ops={() => []}
      extraKey={JSON.stringify(settings)}
      defaults={{ quality: 75 }}
      hideQuality={target}
      blocked={() => (target && !settings.size ? T.compress.limit : null)}
      adjust={(output) => (target ? { ...output, targetBytes: toBytes(settings.size ?? 100, settings.unit), allowSmaller: settings.allowSmaller } : output)}
      options={() => (
        <>
          <TargetSize settings={settings} onChange={set} />
          {target && <Switch label={T.compress.allowSmaller} checked={settings.allowSmaller} onCheckedChange={(allowSmaller) => set({ allowSmaller })} />}
        </>
      )}
    />
  );
}
