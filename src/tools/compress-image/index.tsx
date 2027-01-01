import { Switch } from "uireload/components/switch";
import { useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { TargetSize, type TargetSettings } from "../../components/TargetSize";
import { IMAGE_LIMITS, toBytes } from "../../lib/presets";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const DEFAULTS: TargetSettings & { allowSmaller: boolean } = { mode: "quality", size: 100, unit: "KB", allowSmaller: true };

export default function CompressImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { mode, size, unit, allowSmaller } = settings;
  const target = mode === "target";
  return (
    <ImageTool
      tool={tool}
      runLabel={TOOL.compressImage.run}
      suffix="compressed"
      preview="quality"
      recompress
      settings={settings}
      defaults={{ quality: 75 }}
      askQuality={!target}
      blocked={() => (target && !size ? T.compress.limit : null)}
      adjust={(output) => (target && size ? { ...output, targetBytes: toBytes(size, unit), allowSmaller } : output)}
      options={() => (
        <>
          <TargetSize limits={IMAGE_LIMITS} settings={settings} onChange={set} />
          {target && <Switch label={T.compress.allowSmaller} checked={allowSmaller} onCheckedChange={(next) => set({ allowSmaller: next })} />}
        </>
      )}
    />
  );
}
