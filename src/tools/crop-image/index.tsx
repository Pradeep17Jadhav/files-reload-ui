import { useState } from "react";
import { Callout } from "uireload/components/callout";
import { NumberField } from "uireload/components/number-field";
import { Cropper } from "../../components/Cropper";
import { ChoiceList } from "../../components/fields";
import { useBlobUrl } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { Pair } from "../../components/layout";
import type { ImageEntry } from "../../components/workspace/entries";
import { formatBytes } from "../../lib/format";
import { fitRatio, FULL, type Area, type Size } from "../../lib/geometry";
import { clamp } from "../../lib/numbers";
import { findPreset, presetChoices, type PicturePreset } from "../../lib/presets";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.crop;
const START: Area = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };
/** A shape, or the id of a preset, which also has a size in pixels. */
const SHAPES = [
  { value: "free", label: t.free }, { value: "original", label: t.original },
  ...["1:1", "4:3", "3:2", "16:9", "3:4", "2:3", "9:16"].map((ratio) => ({ value: ratio, label: ratio })),
  { value: "circle", label: t.circle },
  ...presetChoices("photo", "social"),
];

/** Width by height, or `null` for any shape. */
const ratioOf = (shape: string, { width, height }: Size): number | null => {
  if (shape === "free") return null;
  if (shape === "circle") return 1;
  if (shape === "original") return width / height;
  const preset = findPreset(shape);
  if (preset) return preset.width / preset.height;
  const [w, h] = shape.split(":").map(Number);
  return w! / h!;
};

const inPixels = (area: Area, { width, height }: Size): Area => {
  const x = Math.round(area.x * width);
  const y = Math.round(area.y * height);
  return { x, y, width: clamp(Math.round(area.width * width), 1, width - x), height: clamp(Math.round(area.height * height), 1, height - y) };
};

export default function CropImage({ tool }: ToolProps) {
  const [shape, setShape] = useState("free");
  const [area, setArea] = useState(START);
  const circle = shape === "circle";
  const preset = findPreset(shape);
  return (
    <ImageTool
      tool={tool}
      runLabel={T.tool.cropImage.run}
      suffix="cropped"
      preview="edit"
      makesClear={circle}
      settings={[shape, area]}
      ops={({ image }) => [
        { type: "crop", ...inPixels(area, image), circle },
        ...(preset ? [{ type: "resize", unit: "px", width: preset.width, height: preset.height, fit: "exact", enlarge: true } as const] : []),
      ]}
      adjust={(output) => ({
        ...output,
        ...(preset?.jpg ? { format: "jpg", background: output.background ?? "#ffffff" } : {}),
        ...(preset?.limit ? { targetBytes: preset.limit, allowSmaller: false } : {}),
      })}
      stage={({ active }) => <ImageCropper entry={active} area={area} onChange={setArea} ratio={ratioOf(shape, active.image)} circle={circle} />}
      options={({ active: { image } }) => {
        const now = inPixels(area, image);
        return (
          <>
            <ChoiceList label={t.ratio} value={shape} options={SHAPES}
              onChange={(next) => {
                setShape(next);
                const ratio = ratioOf(next, image);
                if (ratio) setArea(fitRatio(area.width < 0.05 ? FULL : area, ratio, image.width / image.height));
              }} />
            {preset && <PresetNote preset={preset} tooSmall={now.width < preset.width} />}
            <PixelFields now={now} image={image} ratio={ratioOf(shape, image)} onChange={setArea} />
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
    const width = clamp(Math.round(next.width), 1, image.width);
    const height = clamp(Math.round(next.height), 1, image.height);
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

function ImageCropper({ entry: { image }, ...cropper }: { entry: ImageEntry; area: Area; onChange(area: Area): void; ratio: number | null; circle: boolean }) {
  return <Cropper src={useBlobUrl(image.preview)} imageRatio={image.width / image.height} {...cropper} />;
}
