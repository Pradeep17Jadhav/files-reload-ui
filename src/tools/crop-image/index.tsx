import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { ChoiceList } from "../../components/fields";
import { ImageTool, type Version } from "../../components/image/ImageTool";
import { PictureCropper } from "../../components/image/PictureCropper";
import { Pair } from "../../components/layout";
import { ShapePicker } from "../../components/ShapePicker";
import { SizePicker } from "../../components/SizePicker";
import type { ImageEntry } from "../../components/workspace/entries";
import { sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { formatBytes } from "../../lib/format";
import { areaInPixels, fitRatio, FULL, type Area, type Size } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { findPreset, presetChoices, type PicturePreset } from "../../lib/presets";
import { ratioOf } from "../../lib/shapes";
import { sizeName, sizeNamed } from "../../lib/sizes";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = T.crop;
const START: Area = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
const PRESETS = [{ value: "", label: t.noPreset }, ...presetChoices("photo", "social")];

/** Width by height, or `null` for any shape. `shape` can also be the id of a preset, which has a size in pixels too. */
const ratioFor = (shape: string, image: Size): number | null => {
  const preset = findPreset(shape);
  return preset ? preset.width / preset.height : ratioOf(shape, image);
};

export default function CropImage({ tool }: ToolProps) {
  const [shape, setShape] = useState("free");
  const [area, setArea] = useState(START);
  const circle = shape === "circle";
  const [several, setSeveral] = useState(false);
  const [sizes, setSizes] = useState(["32x32", "128x128", "512x512"]);
  const preset = findPreset(shape);
  const versions = ({ image }: ImageEntry): Version[] => sizes.map((name) => {
    const op: Op = { type: "resize", unit: "px", ...sizeNamed(name), fit: "inside", enlarge: true };
    return { suffix: sizeName(sizeAfter(areaInPixels(area, image), [op])), ops: [op] };
  });
  const pick = (next: string, image: Size) => {
    setShape(next);
    const ratio = ratioFor(next, image);
    if (ratio) setArea(fitRatio(area.width < 0.05 ? FULL : area, ratio, image.width / image.height));
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={TOOL.cropImage.run}
      suffix="cropped"
      preview="edit"
      makesClear={circle}
      settings={[shape, area, several && sizes]}
      versions={several && !preset ? versions : undefined}
      blocked={() => (several && !preset && !sizes.length ? TOOL.sizes.none : null)}
      ops={({ image }) => [
        { type: "crop", ...areaInPixels(area, image), circle },
        ...(preset ? [{ type: "resize", unit: "px", width: preset.width, height: preset.height, fit: "exact", enlarge: true } as const] : []),
      ]}
      adjust={(output) => ({
        ...output,
        ...(preset?.jpg ? { format: "jpg", background: output.background ?? "#ffffff" } : {}),
        ...(preset?.limit ? { targetBytes: preset.limit, allowSmaller: false } : {}),
      })}
      stage={({ active }) => <PictureCropper entry={active} area={area} onChange={setArea} ratio={ratioFor(shape, active.image)} circle={circle} />}
      options={({ active: { image } }) => {
        const now = areaInPixels(area, image);
        return (
          <>
            <ShapePicker value={shape} first={["free", "original"]} last={["circle"]} onChange={(next) => pick(next, image)} />
            <ChoiceList label={t.preset} value={preset ? shape : ""} options={PRESETS} onChange={(next) => pick(next || "free", image)} />
            {preset && <PresetNote preset={preset} tooSmall={now.width < preset.width} />}
            <PixelFields now={now} image={image} ratio={ratioFor(shape, image)} onChange={setArea} />
            {!preset && <Switch label={t.several} helperText={t.severalHelp} checked={several} onCheckedChange={setSeveral} />}
            {several && !preset && <SizePicker value={sizes} onChange={setSizes} />}
          </>
        );
      }}
    />
  );
}

function PresetNote({ preset, tooSmall }: { preset: PicturePreset; tooSmall: boolean }) {
  const { width, height, jpg = false, limit, group } = preset;
  return (
    <Callout {...(tooSmall ? { tone: "warning" } : {})}>
      {[t.saved(width, height, jpg, limit ? formatBytes(limit) : null), tooSmall && t.tooSmall, group === "photo" && t.rules].filter(Boolean).join(" ")}
    </Callout>
  );
}

/** The area in pixels, to type. */
function PixelFields({ now, image, ratio, onChange }: { now: Area; image: Size; ratio: number | null; onChange(area: Area): void }) {
  const change = (side: keyof Area, value: number | null) => {
    if (value === null) return;
    const next = { ...now, [side]: value };
    if (ratio && side === "width") next.height = value / ratio;
    if (ratio && side === "height") next.width = value * ratio;
    // With a shape to keep, both sides stop growing where the first of them reaches the edge.
    const scale = ratio ? Math.min(1, image.width / next.width, image.height / next.height) : 1;
    const width = clamp(Math.round(next.width * scale), 1, image.width);
    const height = clamp(Math.round(next.height * scale), 1, image.height);
    onChange({
      x: Math.min(next.x, image.width - width) / image.width, y: Math.min(next.y, image.height - height) / image.height,
      width: width / image.width, height: height / image.height,
    });
  };
  const field = (side: keyof Area, min: number, max: number) => (
    <NumberField fullWidth size="sm" label={t[side]} min={min} max={max} value={now[side]} endAdornment="px" onValueChange={(value) => change(side, value)} />
  );
  return (
    <>
      <Pair>{field("width", 1, image.width)}{field("height", 1, image.height)}</Pair>
      <Pair>{field("x", 0, image.width - 1)}{field("y", 0, image.height - 1)}</Pair>
    </>
  );
}
