import { useState } from "react";
import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons, ChoiceList, choicesOf, SliderField } from "../../components/fields";
import { OnNewFiles, useSettings, type Update } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { useSharp } from "../../components/image/Preview";
import { Pair } from "../../components/layout";
import { Shortcuts } from "../../components/Shortcuts";
import { SizeFrame } from "../../components/SizeFrame";
import { StageFigure } from "../../components/Stage";
import { ZoomHint } from "../../components/Zoom";
import type { ImageEntry } from "../../components/workspace/entries";
import { boxOps, sizeAfter, type BoxFit } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import type { Size } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { findPreset, presetChoices } from "../../lib/presets";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.resize;
const PRESETS = presetChoices("screen", "social");
const WIDTHS = [320, 640, 800, 1080, 1280, 1920, 3840].map((width) => ({ value: width, label: String(width) }));
const PERCENTS = [25, 50, 75, 150, 200].map((percent) => ({ value: percent, label: `${percent}%` }));
const LARGEST = 32767;

interface Settings {
  mode: "px" | "percent" | "preset";
  width: number | null;
  height: number | null;
  percent: number;
  preset: string;
  /** Keeps the proportions. */
  lock: boolean;
  /** What happens to a picture of another shape than the common size. */
  fit: BoxFit;
  enlarge: boolean;
}
/** Every picture begins with the size it has. Only how it is resized is remembered, and not the size. */
const SAME: Pick<Settings, "mode" | "width" | "height" | "percent" | "fit"> = { mode: "px", width: null, height: null, percent: 100, fit: "inside" };
const DEFAULTS = { preset: "1920x1080", lock: true, enlarge: false };

function resizeOps({ mode, width, height, percent, preset, lock, fit, enlarge }: Settings, size: Size): Op[] {
  if (mode === "percent") return [{ type: "resize", unit: "percent", width: percent, height: percent, fit: "inside", enlarge: true }];
  if (mode === "px") return width || height ? [{ type: "resize", unit: "px", width, height, fit: lock ? "inside" : "exact", enlarge }] : [];
  const box = findPreset(preset)!;
  if (fit === "cover" || fit === "pad") return boxOps(size, box, fit);
  return [{ type: "resize", unit: "px", width: box.width, height: box.height, fit, enlarge }];
}

export default function ResizeImage({ tool }: ToolProps) {
  const [saved, save] = useSettings(tool.id, DEFAULTS);
  const [chosen, choose] = useState(SAME);
  const settings: Settings = { ...saved, ...chosen };
  const set: Update<Settings> = ({ preset = saved.preset, lock = saved.lock, enlarge = saved.enlarge, ...size }) => {
    save({ preset, lock, enlarge });
    choose((now) => ({ ...now, ...size }));
  };
  const { mode, width, height, percent, preset, fit } = settings;
  const missing = mode === "px" && !width && !height;
  const shaped = mode === "preset" && (fit === "cover" || fit === "pad");

  const drag = ({ image }: ImageEntry, size: Size) => {
    if (mode === "percent") return set({ percent: clamp(Math.round((size.width / image.width) * 100), 1, 200) });
    const next = { width: clamp(Math.round(size.width), 1, LARGEST), height: clamp(Math.round(size.height), 1, LARGEST) };
    set({ mode: "px", ...next, ...(next.width > image.width || next.height > image.height ? { enlarge: true } : {}) });
  };

  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="resized"
      preview="edit"
      makesClear={shaped && fit === "pad"}
      ops={({ image }) => resizeOps(settings, image)}
      settings={settings}
      background={({ ready }) => <OnNewFiles entries={ready} run={() => choose(SAME)} />}
      blocked={() => (missing ? t.missing : mode === "percent" && percent === 100 ? t.same : null)}
      stage={({ active }) => (shaped ? null : (
        <ResizeStage entry={active} size={sizeAfter(active.image, resizeOps(settings, active.image))} lock={mode !== "px" || settings.lock} onChange={(size) => drag(active, size)} />
      ))}
      options={({ active, ready }) => (
        <>
          <ChoiceButtons label={t.mode} value={mode} onChange={(next) => set({ mode: next })}
            options={[{ value: "px", label: t.pixels }, { value: "percent", label: t.percent }, { value: "preset", label: t.preset }]} />
          {mode === "px" && <PixelFields settings={settings} onChange={set} only={ready.length === 1 ? active.image : null} />}
          {mode === "percent" && (
            <>
              <SliderField label={t.scale} min={1} max={200} unit="%" value={percent} onChange={(next) => set({ percent: next })} />
              <Shortcuts label={t.common} options={PERCENTS} selected={[percent]} onPress={(next) => set({ percent: next })} />
            </>
          )}
          {mode === "preset" && (
            <>
              <ChoiceList label={t.preset} value={preset} options={PRESETS} onChange={(next) => set({ preset: next })} />
              <ChoiceList label={t.fit} value={fit} options={choicesOf(t.fits)} onChange={(next) => set({ fit: next })} />
            </>
          )}
          {mode !== "percent" && !shaped && <Switch label={t.enlarge} checked={settings.enlarge} onCheckedChange={(enlarge) => set({ enlarge })} />}
        </>
      )}
    />
  );
}

/** Shows the new size at once, since a browser can draw it without making the file. */
function ResizeStage({ entry, size, ...frame }: { entry: ImageEntry; size: Size; lock: boolean; onChange(size: Size): void }) {
  const { image } = entry;
  return (
    <StageFigure caption={<ZoomHint>{T.zoom.size}</ZoomHint>}>
      <SizeFrame actual src={useSharp(entry)} original={image} size={size} label={T.quick.result(image.width, image.height, size.width, size.height)} {...frame} />
    </StageFigure>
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
    <NumberField fullWidth label={t[side]} min={1} max={LARGEST} placeholder={only ? String(only[side]) : t.auto} value={settings[side]} endAdornment="px" onValueChange={(value) => setSide(side, value)} />
  );
  return (
    <>
      <Pair>{field("width")}{field("height")}</Pair>
      <Shortcuts label={t.widths} options={WIDTHS} selected={settings.width ? [settings.width] : []}
        onPress={(width) => (only ? setSide("width", width) : onChange({ width, ...(settings.lock ? { height: null } : {}) }))} />
      <Switch label={t.lock} checked={settings.lock} onCheckedChange={(lock) => onChange({ lock })} />
    </>
  );
}
