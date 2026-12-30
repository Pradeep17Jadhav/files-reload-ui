import { useState } from "react";
import { ColorPicker } from "uireload/components/color-picker";
import { FileUpload, type FileUploadItem } from "uireload/components/file-upload";
import { Slider } from "uireload/components/slider";
import { Switch } from "uireload/components/switch";
import { Textbox } from "uireload/components/textbox";
import { ToggleButton } from "uireload/components/toggle-button";
import { ToggleButtonGroup } from "uireload/components/toggle-button-group";
import type { Anchor } from "../engines/image/types";
import { ACCEPT_IMAGE, detect } from "../lib/fileType";
import { errorCode, type ErrorCode } from "../lib/errors";
import { drawSvg } from "../lib/svg";
import { T } from "../text/en";
import { AnchorPicker } from "./AnchorPicker";

/** What is remembered between visits. The words and the picture are not. */
export interface WatermarkSettings {
  kind: "text" | "image";
  color: string;
  size: number;
  opacity: number;
  angle: number;
  tiled: boolean;
  anchor: Anchor;
}
export const WATERMARK_DEFAULTS: WatermarkSettings = {
  kind: "text", color: "#808080", size: 40, opacity: 50, angle: 0, tiled: false, anchor: "br",
};
export interface WatermarkContent {
  text: string;
  image: Blob | null;
}

export const watermarkMissing = (settings: WatermarkSettings, content: WatermarkContent): string | null =>
  settings.kind === "text" ? (content.text.trim() ? null : T.watermark.missingText) : content.image ? null : T.watermark.missingImage;

/** Something a worker can read: an SVG is drawn first. */
async function prepare(file: File): Promise<Blob> {
  const kind = await detect(file);
  if (kind !== "svg") {
    (await createImageBitmap(file)).close();
    return file;
  }
  const bitmap = await drawSvg(file, 1500);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error())), "image/png"));
}

interface Props {
  settings: WatermarkSettings;
  onSettings(patch: Partial<WatermarkSettings>): void;
  content: WatermarkContent;
  onContent(content: WatermarkContent): void;
}

export function WatermarkOptions({ settings, onSettings, content, onContent }: Props) {
  const [chosen, setChosen] = useState<FileUploadItem[]>([]);
  const [error, setError] = useState<ErrorCode | null>(null);
  const choose = async (file: File) => {
    try {
      onContent({ ...content, image: await prepare(file) });
      setChosen([{ id: "logo", name: file.name, file, size: file.size, type: file.type }]);
      setError(null);
    } catch (problem) {
      const code = errorCode(problem);
      setError(code === "internal" ? "damaged" : code);
    }
  };
  const slider = (key: "size" | "opacity" | "angle", label: string, min: number, max: number, unit: string) => (
    <Slider label={label} min={min} max={max} value={[settings[key]]} onValueChange={([value]) => onSettings({ [key]: value! })} getAriaValueText={(value) => `${value}${unit}`} />
  );
  return (
    <>
      <ToggleButtonGroup fullWidth label={T.watermark.kind} value={settings.kind} onValueChange={(kind) => kind && onSettings({ kind: kind as "text" | "image" })}>
        <ToggleButton value="text">{T.watermark.text}</ToggleButton>
        <ToggleButton value="image">{T.watermark.image}</ToggleButton>
      </ToggleButtonGroup>
      {settings.kind === "text" ? (
        <>
          <Textbox fullWidth label={T.watermark.words} placeholder={T.watermark.placeholder} maxLength={120} value={content.text} onValueChange={(text) => onContent({ ...content, text })} />
          <ColorPicker label={T.watermark.color} value={settings.color} onValueChange={(color) => color && onSettings({ color })} />
        </>
      ) : (
        <FileUpload variant="button" value={chosen} accept={ACCEPT_IMAGE} prompt={T.watermark.choose}
          invalid={!!error} helperText={error ? T.errors[error] : undefined}
          onRemove={() => { setChosen([]); onContent({ ...content, image: null }); }} onFilesAdd={(files) => void choose(files[0]!)} />
      )}
      {slider("size", T.watermark.size, 5, 100, "%")}
      {slider("opacity", T.watermark.opacity, 5, 100, "%")}
      {slider("angle", T.watermark.angle, -90, 90, "°")}
      <Switch label={T.watermark.tiled} checked={settings.tiled} onCheckedChange={(tiled) => onSettings({ tiled })} />
      {!settings.tiled && <AnchorPicker value={settings.anchor} onChange={(anchor) => onSettings({ anchor })} />}
    </>
  );
}
