import { NumberField } from "uireload/components/number-field";
import { Select } from "uireload/components/select";
import { Slider } from "uireload/components/slider";
import { Switch } from "uireload/components/switch";
import { ToggleButton } from "uireload/components/toggle-button";
import { ToggleButtonGroup } from "uireload/components/toggle-button-group";
import { useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import type { Op } from "../../engines/image/types";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

const t = T.tool.resize;
type Mode = "px" | "percent" | "preset";

export default function ResizeImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, {
    mode: "px" as Mode, width: null as number | null, height: null as number | null, percent: 50, preset: "1920x1080", lock: true, enlarge: false,
  });
  const op = (): Op => {
    if (settings.mode === "percent") return { type: "resize", unit: "percent", width: settings.percent, height: settings.percent, fit: "inside", enlarge: true };
    const [width, height] = settings.mode === "preset" ? settings.preset.split("x").map(Number) : [settings.width, settings.height];
    return { type: "resize", unit: "px", width: width ?? null, height: height ?? null, fit: settings.mode === "px" && !settings.lock ? "exact" : "inside", enlarge: settings.enlarge };
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="resized"
      preview="edit"
      ops={() => (settings.mode === "px" && !settings.width && !settings.height ? [] : [op()])}
      extraKey={JSON.stringify(settings)}
      blocked={() => (settings.mode === "px" && !settings.width && !settings.height ? t.missing : null)}
      options={({ active, ready }) => {
        const image = active!.image!;
        // With one picture both numbers can be shown. With several, each keeps its own proportions inside the box.
        const linked = settings.lock && ready.length === 1;
        const setSide = (side: "width" | "height", value: number | null) => {
          if (!linked || !value) return set({ [side]: value, ...(linked ? { width: null, height: null } : {}) });
          const ratio = image.width / image.height;
          set(side === "width" ? { width: value, height: Math.max(1, Math.round(value / ratio)) } : { height: value, width: Math.max(1, Math.round(value * ratio)) });
        };
        return (
          <>
            <ToggleButtonGroup fullWidth label={t.mode} value={settings.mode} onValueChange={(mode) => mode && set({ mode: mode as Mode })}>
              <ToggleButton value="px">{t.pixels}</ToggleButton>
              <ToggleButton value="percent">{t.percent}</ToggleButton>
              <ToggleButton value="preset">{t.preset}</ToggleButton>
            </ToggleButtonGroup>
            {settings.mode === "px" && (
              <>
                <Pair>
                  <NumberField fullWidth label={t.width} min={1} max={32767} placeholder={ready.length === 1 ? String(image.width) : t.auto} value={settings.width} endAdornment="px" onValueChange={(value) => setSide("width", value)} />
                  <NumberField fullWidth label={t.height} min={1} max={32767} placeholder={ready.length === 1 ? String(image.height) : t.auto} value={settings.height} endAdornment="px" onValueChange={(value) => setSide("height", value)} />
                </Pair>
                <Switch label={t.lock} checked={settings.lock} onCheckedChange={(lock) => set({ lock })} />
              </>
            )}
            {settings.mode === "percent" && <Slider label={t.scale} min={1} max={200} value={[settings.percent]} getAriaValueText={(value) => `${value}%`} onValueChange={([percent]) => set({ percent: percent! })} />}
            {settings.mode === "preset" && (
              <Select fullWidth label={t.preset} value={settings.preset} onValueChange={(preset: string) => set({ preset })}
                options={Object.entries(t.presets).map(([value, label]) => ({ value, label }))} />
            )}
            {settings.mode !== "percent" && <Switch label={t.enlarge} checked={settings.enlarge} onCheckedChange={(enlarge) => set({ enlarge })} />}
          </>
        );
      }}
    />
  );
}
