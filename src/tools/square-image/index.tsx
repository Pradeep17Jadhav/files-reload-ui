import { useState } from "react";
import { ChoiceList, SliderField } from "../../components/fields";
import { OnNewFiles, useFileState, useSettings } from "../../components/hooks";
import { FrameFields, frameOf, isClear, type FrameSettings } from "../../components/image/FrameFields";
import { CLOSEST, FARTHEST, Framing } from "../../components/image/Framing";
import { ImageTool } from "../../components/image/ImageTool";
import { ShapePicker } from "../../components/ShapePicker";
import { Shortcuts } from "../../components/Shortcuts";
import type { ImageEntry } from "../../components/workspace/entries";
import { sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { fillZoom, MIDDLE, pixelsIn, zoomView, type View } from "../../lib/arrange";
import { scaledSize, type Size } from "../../lib/geometry";
import { ratioOf } from "../../lib/shapes";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.square;
/** `SAME` is the size without any zoom. `REAL` gets smaller with a closer look, so that no pixel is made up. */
const [SAME, REAL] = [0, -1];
const SIDES = [{ value: SAME, label: t.same }, { value: REAL, label: t.real }, ...[400, 800, 1080, 2048, 4096].map((side) => ({ value: side, label: `${side} px` }))];

type Fit = "whole" | "fill";
const FITS: { value: Fit; label: string }[] = [{ value: "whole", label: t.whole }, { value: "fill", label: t.fill }];
const DEFAULTS: Pick<FrameSettings, "fill" | "color"> & { side: number } = { side: SAME, fill: "blur", color: "#ffffff" };
/** Room is only added where the shape needs it: beside a tall picture, or above and below a wide one. More is never remembered, since it would be a surprise. */
const PLAIN: Omit<FrameSettings, "fill" | "color"> = { margin: 0, foot: 0, radius: 0, shadow: false };

export default function SquareImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const [shape, setShape] = useState("1:1");
  const [extra, setExtra] = useState(PLAIN);
  /** For all pictures without a view of their own. It is not remembered, so that every set of files begins with whole pictures. */
  const [fit, setFit] = useState<Fit>("whole");
  /** What a person chose by hand for one picture. */
  const views = useFileState<View | null>(() => null);
  const { side, fill, color } = settings;
  const look: FrameSettings = { ...extra, fill, color };
  const change = ({ fill: nextFill = fill, color: nextColor = color, ...more }: Partial<FrameSettings>) => {
    set({ fill: nextFill, color: nextColor });
    setExtra((now) => ({ ...now, ...more }));
  };

  const ratioFor = (image: Size) => ratioOf(shape, image) ?? 1;
  const frameFor = (entry: ImageEntry, { zoom } = viewOf(entry)) => { const ratio = ratioFor(entry.image); return { ...frameOf(look, ratio), ratio, space: Math.max(1, 1 / zoom) }; };
  const zoomOf = (way: Fit, { image }: ImageEntry) => (way === "fill" ? fillZoom(image, ratioFor(image)) : 1);
  const closest = (entry: ImageEntry) => Math.max(CLOSEST, zoomOf("fill", entry));
  const viewOf = (entry: ImageEntry): View => views.of(entry) ?? { ...MIDDLE, zoom: zoomOf(fit, entry) };
  const ops = (entry: ImageEntry): Op[] => {
    const { image } = entry;
    const view = viewOf(entry);
    const frame: Op = { type: "frame", ...frameFor(entry) };
    const seen = pixelsIn(image, ratioFor(image), view);
    const cut: Op[] = seen.width < image.width || seen.height < image.height ? [{ type: "crop", ...seen, circle: false }] : [];
    const real = sizeAfter(image, [...cut, frame]);
    const wanted = side > 0 ? scaledSize(real, side / Math.max(real.width, real.height))
      : side === SAME || view.zoom < 1 ? sizeAfter(image, [{ type: "frame", ...frameFor(entry, MIDDLE) }]) : real;
    const scale = wanted.width / real.width;
    // Made smaller before the frame is drawn, which takes much less memory.
    const framed: Op[] = [...cut, ...(scale < 1 ? [{ type: "resize", unit: "px", ...scaledSize(seen, scale), fit: "exact", enlarge: false } as const] : []), frame];
    const now = sizeAfter(image, framed);
    return now.width === wanted.width && now.height === wanted.height ? framed : [...framed, { type: "resize", unit: "px", ...wanted, fit: "exact", enlarge: true }];
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={shape === "1:1" ? t.run : t.runShape}
      suffix={shape === "1:1" ? "square" : shape.replace(":", "x")}
      preview="edit"
      makesClear={isClear(look)}
      settings={[settings, shape, extra, fit, views.all]}
      background={({ ready }) => <OnNewFiles entries={ready} run={() => { setExtra(PLAIN); setFit("whole"); }} />}
      ops={ops}
      stage={({ active }) => <Framing entry={active} view={viewOf(active)} most={closest(active)} frame={frameFor(active)} ops={ops(active)} onView={(view) => views.set(active, () => view)} />}
      options={({ active }) => {
        const view = viewOf(active);
        return (
          <>
            <ShapePicker value={shape} onChange={setShape} />
            <Shortcuts label={t.fit} options={FITS} selected={FITS.map(({ value }) => value).filter((value) => Math.abs(zoomOf(value, active) - view.zoom) < 0.001)}
              onPress={(next) => { setFit(next); views.set(active, () => null); }} />
            <SliderField label={t.zoom} min={FARTHEST * 100} max={Math.ceil(closest(active) * 100)} unit="%" value={Math.round(view.zoom * 100)}
              onChange={(percent) => views.set(active, () => zoomView(active.image, ratioFor(active.image), view, percent / 100))} />
            <FrameFields value={look} onChange={change} />
            <ChoiceList label={t.side} value={side} options={SIDES} onChange={(next) => set({ side: next })} />
          </>
        );
      }}
    />
  );
}
