import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "uireload/components/button";
import { CopyButton } from "uireload/components/copy-button";
import { Text } from "uireload/components/text";
import { ChoiceButtons, ChoiceList, choicesOf, SliderField } from "../../components/fields";
import { useFileState, useSettings } from "../../components/hooks";
import { useSharp } from "../../components/image/Preview";
import { OptionGroup } from "../../components/layout";
import { PictureFrame, useFramePoint } from "../../components/PictureFrame";
import { arrowStep, isMainPress } from "../../components/pointer";
import { StageFigure } from "../../components/Stage";
import { joinedName, type ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { clamp } from "../../lib/numbers";
import { hexOf, mainColors, writeColor, type ColorFormat, type Rgb } from "../../lib/palette";
import { pixelsOf } from "../../lib/pictures";
import { originOf, pictureKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runImage } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.colors;
interface Settings {
  count: number;
  format: ColorFormat;
  output: keyof typeof t.outputs;
}
const FORMATS = [{ value: "hex", label: "HEX" }, { value: "rgb", label: "RGB" }, { value: "hsl", label: "HSL" }] as const;

/** Large enough to find every detail, and small enough for the memory of a phone. */
const MOST = 2000;

/** The true colors. A small preview can be a JPG, which changes them a little. */
async function truePixels({ work, image }: ImageEntry): Promise<ImageData> {
  const small = { type: "resize", unit: "px", width: MOST, height: MOST, fit: "inside", enlarge: false } as const;
  const exact = await runImage({ origin: originOf(work), ops: [small], output: { format: "png", quality: 100, background: null, removeMetadata: true, fast: true } }).catch(() => null);
  return pixelsOf(exact?.blob ?? image.preview);
}

/** The colors as a file. */
function fileOf(colors: readonly Rgb[], { format, output }: Settings): string {
  const lines = colors.map((color) => writeColor(color, format));
  if (output === "css") return `:root {\n${lines.map((line, i) => `  --color-${i + 1}: ${line};`).join("\n")}\n}\n`;
  if (output === "json") return `${JSON.stringify(colors.map((color) => ({ hex: hexOf(color), rgb: color, hsl: writeColor(color, "hsl") })), null, 2)}\n`;
  return `${lines.join("\n")}\n`;
}

export default function ImageColorPicker({ tool }: ToolProps) {
  const [settings, set] = useSettings<Settings>(tool.id, { count: 6, format: "hex", output: "txt" });
  const picked = useFileState<Rgb[]>(() => []);
  const pictures = useFileState<ImageData | null>(() => null);
  const { count, format, output } = settings;
  const palette = (entry: ImageEntry): Rgb[] => { const image = pictures.of(entry); return image ? mainColors(image.data, count) : []; };
  /** Those that a person picked, or else the main ones. */
  const saved = (entry: ImageEntry) => (picked.of(entry).length ? picked.of(entry) : palette(entry));
  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      settings={[settings, picked.all]}
      blocked={({ active }) => (pictures.of(active) ? null : T.files.waiting)}
      stage={({ active }) => (
        <Picker key={pictureKey(active.work)} entry={active} image={pictures.of(active)} onImage={(image) => pictures.set(active, () => image)}
          onPick={(color) => picked.set(active, (now) => (now.some((other) => hexOf(other) === hexOf(color)) ? now : [...now, color]))} />
      )}
      options={({ active }) => (
        <>
          <ChoiceButtons size="sm" label={t.format} value={format} options={FORMATS} onChange={(next) => set({ format: next })} />
          <OptionGroup title={t.picked}>
            {picked.of(active).length ? <Swatches colors={picked.of(active)} format={format} /> : <Text size="sm" tone="muted">{t.none}</Text>}
            {picked.of(active).length > 0 && <Button size="sm" onClick={() => picked.set(active, () => [])}>{t.clear}</Button>}
          </OptionGroup>
          <Palette key={pictureKey(active.work)} image={pictures.of(active)} count={count} format={format} onCount={(next) => set({ count: next })} />
          <ChoiceList label={t.output} value={output} options={choicesOf(t.outputs)} onChange={(next) => set({ output: next })} />
        </>
      )}
      all={async (entries) => {
        const kind = output === "json" ? "json" : "txt";
        const blob = new Blob([fileOf(saved(entries[0]!), settings)], { type: kind === "json" ? "application/json" : "text/plain" });
        return [{ name: `${joinedName(entries, t.name)}-${t.name}.${kind}`, blob, kind }];
      }}
    />
  );
}

function Palette({ image, count, format, onCount }: { image: ImageData | null; count: number; format: ColorFormat; onCount(count: number): void }) {
  const colors = useMemo(() => (image ? mainColors(image.data, count) : []), [image, count]);
  return (
    <OptionGroup title={t.palette}>
      <Swatches colors={colors} format={format} />
      <SliderField label={t.count} min={2} max={12} value={count} onChange={onCount} />
    </OptionGroup>
  );
}

function Swatches({ colors, format }: { colors: readonly Rgb[]; format: ColorFormat }) {
  return (
    <ul className="swatches">
      {colors.map((color) => {
        const text = writeColor(color, format);
        return (
          <li key={text}>
            <span className="swatch" style={{ background: hexOf(color) }} />
            <code>{text}</code>
            <CopyButton size="sm" value={text} aria-label={t.copy(text)} />
          </li>
        );
      })}
    </ul>
  );
}

interface PickerProps {
  entry: ImageEntry;
  image: ImageData | null;
  onImage(image: ImageData): void;
  onPick(color: Rgb): void;
}

/** The picture with a marker that shows the color under it. */
function Picker({ entry, image, onImage, onPick }: PickerProps) {
  const { image: info } = entry;
  const { frameRef, pointAt } = useFramePoint();
  const src = useSharp(entry);
  const pressed = useRef(false);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { let gone = false; if (!image) void truePixels(entry).then((data) => { if (!gone) onImage(data); }); return () => { gone = true; }; }, []);
  const colorAt = ({ x, y }: { x: number; y: number }): Rgb | null => {
    if (!image) return null;
    const i = (clamp(Math.floor(y * image.height), 0, image.height - 1) * image.width + clamp(Math.floor(x * image.width), 0, image.width - 1)) * 4;
    // Nothing is there to pick in a clear part.
    return image.data[i + 3]! < 128 ? null : [image.data[i]!, image.data[i + 1]!, image.data[i + 2]!];
  };
  const pick = (spot: { x: number; y: number }) => { const color = colorAt(spot); if (color) onPick(color); };
  const key = (event: KeyboardEvent) => {
    const now = at ?? { x: 0.5, y: 0.5 };
    const step = arrowStep(event, 0.01);
    if (step) return setAt({ x: clamp(now.x + step[0], 0, 1), y: clamp(now.y + step[1], 0, 1) });
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    pick(now);
  };
  const color = at && colorAt(at);
  return (
    <StageFigure busy={!image}>
      <PictureFrame src={src} size={info} frameRef={frameRef} className="picker" role="application" tabIndex={0} aria-label={t.area}
        onPointerMove={(event: PointerEvent) => setAt(pointAt(event))} onPointerLeave={() => setAt(null)}
        onPointerDown={(event) => { pressed.current = isMainPress(event); if (pressed.current) setAt(pointAt(event)); }}
        // Not before the finger is lifted, since a second one may follow to zoom.
        onPointerUp={(event) => { if (pressed.current) pick(pointAt(event)); pressed.current = false; }} onPointerCancel={() => { pressed.current = false; }}
        onFocus={() => setAt((now) => now ?? { x: 0.5, y: 0.5 })} onBlur={() => setAt(null)} onKeyDown={key}>
        {at && color && (
          <span className="marker" style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}>
            <span className="swatch" style={{ background: hexOf(color) }} />
            <span className="compare-tag">{hexOf(color)}</span>
          </span>
        )}
      </PictureFrame>
    </StageFigure>
  );
}
