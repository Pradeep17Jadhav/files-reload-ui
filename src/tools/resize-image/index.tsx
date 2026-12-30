import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons, ChoiceList, SliderField } from "../../components/fields";
import { useSettings, type Update } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { Pair } from "../../components/layout";
import type { Op } from "../../engines/image/types";
import type { Size } from "../../lib/geometry";
import { findPreset, presetChoices } from "../../lib/presets";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.tool.resize;
const PRESETS = presetChoices("screen", "social");

interface Settings {
  mode: "px" | "percent" | "preset";
  width: number | null;
  height: number | null;
  percent: number;
  preset: string;
  /** Keeps the proportions. */
  lock: boolean;
  enlarge: boolean;
}
const DEFAULTS: Settings = { mode: "px", width: null, height: null, percent: 50, preset: "1920x1080", lock: true, enlarge: false };

function resizeOp({ mode, width, height, percent, preset, lock, enlarge }: Settings): Op {
  if (mode === "percent") return { type: "resize", unit: "percent", width: percent, height: percent, fit: "inside", enlarge: true };
  const size = mode === "preset" ? findPreset(preset) : { width, height };
  return { type: "resize", unit: "px", width: size?.width ?? null, height: size?.height ?? null, fit: mode === "px" && !lock ? "exact" : "inside", enlarge };
}

export default function ResizeImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { mode, width, height } = settings;
  const missing = mode === "px" && !width && !height;
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="resized"
      preview="edit"
      ops={() => (missing ? [] : [resizeOp(settings)])}
      settings={settings}
      blocked={() => (missing ? t.missing : null)}
      options={({ active, ready }) => (
        <>
          <ChoiceButtons label={t.mode} value={mode} onChange={(next) => set({ mode: next })}
            options={[{ value: "px", label: t.pixels }, { value: "percent", label: t.percent }, { value: "preset", label: t.preset }]} />
          {mode === "px" && <PixelFields settings={settings} onChange={set} only={ready.length === 1 ? active.image : null} />}
          {mode === "percent" && <SliderField label={t.scale} min={1} max={200} unit="%" value={settings.percent} onChange={(percent) => set({ percent })} />}
          {mode === "preset" && <ChoiceList label={t.preset} value={settings.preset} options={PRESETS} helperText={t.presetHelp} onChange={(preset) => set({ preset })} />}
          {mode !== "percent" && <Switch label={t.enlarge} checked={settings.enlarge} onCheckedChange={(enlarge) => set({ enlarge })} />}
        </>
      )}
    />
  );
}

/** Both sides can be shown for the only picture. Several pictures each keep their own proportions inside the box. */
function PixelFields({ settings, onChange, only }: { settings: Settings; onChange: Update<Settings>; only: Size | null }) {
  const setSide = (side: "width" | "height", value: number | null) => {
    if (!only || !settings.lock) return onChange({ [side]: value });
    if (!value) return onChange({ width: null, height: null });
    const ratio = only.width / only.height;
    onChange(side === "width"
      ? { width: value, height: Math.max(1, Math.round(value / ratio)) }
      : { height: value, width: Math.max(1, Math.round(value * ratio)) });
  };
  const field = (side: "width" | "height") => (
    <NumberField fullWidth label={t[side]} min={1} max={32767} placeholder={only ? String(only[side]) : t.auto} value={settings[side]} endAdornment="px" onValueChange={(value) => setSide(side, value)} />
  );
  return (
    <>
      <Pair>{field("width")}{field("height")}</Pair>
      <Switch label={t.lock} checked={settings.lock} onCheckedChange={(lock) => onChange({ lock })} />
    </>
  );
}
