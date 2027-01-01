import { Switch } from "uireload/components/switch";
import { SliderField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { FrameFields, frameOf, isClear, type FrameSettings } from "../../components/image/FrameFields";
import { ImageTool } from "../../components/image/ImageTool";
import { Shortcuts } from "../../components/Shortcuts";
import { keyOf } from "../../lib/keyOf";
import { Pair } from "../../components/layout";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.border;
type Style = keyof typeof t.styles;

const THIN: FrameSettings = { margin: 3, foot: 0, fill: "color", color: "#ffffff", radius: 0, shadow: false };
const STYLES: Readonly<Record<Style, FrameSettings>> = {
  thin: THIN,
  wide: { ...THIN, margin: 12 },
  dark: { ...THIN, margin: 5, color: "#000000" },
  instant: { ...THIN, margin: 6, foot: 16, color: "#fdfcf8" },
  card: { ...THIN, margin: 12, fill: "blur", radius: 5, shadow: true },
};

export default function AddBorder({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, THIN);
  const chosen = (Object.keys(STYLES) as Style[]).filter((style) => keyOf(STYLES[style]) === keyOf(settings));
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="border"
      preview="edit"
      makesClear={isClear(settings)}
      settings={settings}
      ops={() => [{ type: "frame", ...frameOf(settings, null) }]}
      options={() => (
        <>
          <Shortcuts label={t.style} options={(Object.entries(t.styles) as [Style, string][]).map(([value, label]) => ({ value, label }))} selected={chosen} onPress={(style) => set(STYLES[style])} />
          <FrameFields value={settings} onChange={set} />
          <Pair>
            <SliderField label={t.foot} min={0} max={50} unit="%" value={settings.foot} onChange={(foot) => set({ foot })} />
            <Switch label={t.shadow} checked={settings.shadow} onCheckedChange={(shadow) => set({ shadow })} />
          </Pair>
        </>
      )}
    />
  );
}
