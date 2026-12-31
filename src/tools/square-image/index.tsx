import { Text } from "uireload/components/text";
import { ChoiceList, SliderField } from "../../components/fields";
import { useFileState, useSettings } from "../../components/hooks";
import { FrameFields, frameOf, isClear, type FrameSettings } from "../../components/image/FrameFields";
import { CLOSEST, Framing } from "../../components/image/Framing";
import { ImageTool } from "../../components/image/ImageTool";
import { ShapePicker } from "../../components/ShapePicker";
import { Shortcuts } from "../../components/Shortcuts";
import type { ImageEntry } from "../../components/workspace/entries";
import { sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { fillZoom, MIDDLE, pixelsIn, zoomView, type View } from "../../lib/arrange";
import { scaledSize } from "../../lib/geometry";
import { ratioOf } from "../../lib/shapes";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.tool.square;
const SIDES = [0, 400, 800, 1080, 2048].map((side) => ({ value: side, label: side ? `${side} px` : T.quick.same }));

type Fit = "whole" | "fill";
const FITS: { value: Fit; label: string }[] = [{ value: "whole", label: t.whole }, { value: "fill", label: t.fill }];
const DEFAULTS: FrameSettings & { shape: string; side: number; fit: Fit } = { shape: "1:1", side: 0, fit: "whole", margin: 0, foot: 0, fill: "blur", color: "#ffffff", radius: 0, shadow: false };

export default function SquareImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  /** What a person chose by hand for one picture. All others follow `fit`. */
  const views = useFileState<View | null>(() => null);
  const { shape, side, fit, ...look } = settings;

  const frameFor = ({ image }: ImageEntry) => { const ratio = ratioOf(shape, image) ?? 1; return { ...frameOf(look, ratio), ratio }; };
  const zoomOf = (way: Fit, entry: ImageEntry) => (way === "fill" ? fillZoom(entry.image, frameFor(entry).ratio) : 1);
  const closest = (entry: ImageEntry) => Math.max(CLOSEST, zoomOf("fill", entry));
  const viewOf = (entry: ImageEntry): View => views.of(entry) ?? { ...MIDDLE, zoom: zoomOf(fit, entry) };
  const ops = (entry: ImageEntry): Op[] => {
    const frame = frameFor(entry);
    const seen = pixelsIn(entry.image, frame.ratio, viewOf(entry));
    const cut = seen.width < entry.image.width || seen.height < entry.image.height;
    const framed: Op[] = [...(cut ? [{ type: "crop", ...seen, circle: false } as const] : []), { type: "frame", ...frame }];
    if (!side) return framed;
    const whole = sizeAfter(entry.image, framed);
    return [...framed, { type: "resize", unit: "px", ...scaledSize(whole, side / Math.max(whole.width, whole.height)), fit: "exact", enlarge: true }];
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={shape === "1:1" ? t.run : t.runShape}
      suffix={shape === "1:1" ? "square" : shape.replace(":", "x")}
      preview="edit"
      makesClear={isClear(look)}
      settings={[settings, views.all]}
      ops={ops}
      stage={({ active }) => <Framing entry={active} view={viewOf(active)} most={closest(active)} frame={frameFor(active)} ops={ops(active)} onView={(view) => views.set(active, () => view)} />}
      options={({ active }) => {
        const view = viewOf(active);
        return (
          <>
            <ShapePicker value={shape} onChange={(next) => set({ shape: next })} />
            <Shortcuts label={t.fit} options={FITS} selected={FITS.map(({ value }) => value).filter((value) => Math.abs(zoomOf(value, active) - view.zoom) < 0.001)}
              onPress={(next) => { set({ fit: next }); views.set(active, () => null); }} />
            <SliderField label={t.zoom} min={100} max={Math.ceil(closest(active) * 100)} unit="%" value={Math.round(view.zoom * 100)}
              onChange={(percent) => views.set(active, () => zoomView(active.image, frameFor(active).ratio, view, percent / 100))} />
            <Text size="sm" tone="muted">{t.hint}</Text>
            <FrameFields value={look} onChange={set} />
            <ChoiceList label={t.side} value={side} options={SIDES} onChange={(next) => set({ side: next })} />
          </>
        );
      }}
    />
  );
}
