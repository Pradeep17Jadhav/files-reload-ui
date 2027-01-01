import { useState } from "react";
import { Switch } from "uireload/components/switch";
import { Textbox } from "uireload/components/textbox";
import type { Anchor } from "../lib/geometry";
import { T } from "../text/en";
import { AnchorPicker } from "./AnchorPicker";
import { ChoiceButtons, ColorField, SliderField } from "./fields";
import { useSettings, type Update } from "./hooks";
import { Pair } from "./layout";
import { PictureUpload } from "./PictureUpload";

const t = T.watermark;

/** What is remembered between visits. The words and the picture are not. */
interface WatermarkSettings {
  kind: "text" | "image";
  color: string;
  size: number;
  opacity: number;
  angle: number;
  tiled: boolean;
  anchor: Anchor;
}
const DEFAULTS: WatermarkSettings = { kind: "text", color: "#808080", size: 40, opacity: 50, angle: 0, tiled: false, anchor: "br" };

interface WatermarkContent {
  text: string;
  image: Blob | null;
}

/** The choices for a watermark, for pictures as well as for pages. */
export function useWatermark(id: string, defaults: Partial<WatermarkSettings> = {}) {
  const [settings, update] = useSettings(id, { ...DEFAULTS, ...defaults });
  const [content, setContent] = useState<WatermarkContent>({ text: "", image: null });
  const isText = settings.kind === "text";
  return {
    /** The mark for the engines. */
    mark: { ...settings, text: content.text, image: isText ? null : content.image },
    /** What has to be done first, in words, or `null`. */
    missing: isText ? (content.text.trim() ? null : t.missingText) : content.image ? null : t.missingImage,
    options: <WatermarkOptions settings={settings} onSettings={update} content={content} onContent={(patch) => setContent((now) => ({ ...now, ...patch }))} />,
  };
}

interface Props {
  settings: WatermarkSettings;
  onSettings: Update<WatermarkSettings>;
  content: WatermarkContent;
  onContent: Update<WatermarkContent>;
}

function WatermarkOptions({ settings, onSettings, content, onContent }: Props) {
  return (
    <>
      <ChoiceButtons label={t.kind} value={settings.kind} options={[{ value: "text", label: t.text }, { value: "image", label: t.image }]} onChange={(kind) => onSettings({ kind })} />
      {settings.kind === "text" ? (
        <>
          <Textbox fullWidth label={t.words} placeholder={t.placeholder} maxLength={120} value={content.text} onValueChange={(text) => onContent({ text })} />
          <ColorField value={settings.color} onChange={(color) => onSettings({ color })} />
        </>
      ) : <PictureUpload onPicture={(image) => onContent({ image })} />}
      <Pair>
        <SliderField label={t.size} min={5} max={100} unit="%" value={settings.size} onChange={(size) => onSettings({ size })} />
        <SliderField label={t.opacity} min={5} max={100} unit="%" value={settings.opacity} onChange={(opacity) => onSettings({ opacity })} />
      </Pair>
      <SliderField label={t.angle} min={-90} max={90} unit="°" value={settings.angle} onChange={(angle) => onSettings({ angle })} />
      <Switch label={t.tiled} checked={settings.tiled} onCheckedChange={(tiled) => onSettings({ tiled })} />
      {!settings.tiled && <AnchorPicker value={settings.anchor} onChange={(anchor) => onSettings({ anchor })} />}
    </>
  );
}
