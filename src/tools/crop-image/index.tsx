import { useState } from "react";
import { NumberField } from "uireload/components/number-field";
import { Select } from "uireload/components/select";
import { Cropper, fitRatio, FULL, type Area } from "../../components/Cropper";
import { useBlobUrl } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import type { Entry } from "../../components/workspace/Workspace";
import type { ImageInfo } from "../../engines/image/types";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

const RATIOS = ["free", "original", "1:1", "4:3", "3:2", "16:9", "3:4", "2:3", "9:16", "circle"] as const;
type Ratio = (typeof RATIOS)[number];
const START: Area = { x: 0.1, y: 0.1, width: 0.8, height: 0.8 };

const ratioOf = (ratio: Ratio, image: ImageInfo): number | null => {
  if (ratio === "free") return null;
  if (ratio === "circle") return 1;
  if (ratio === "original") return image.width / image.height;
  const [w, h] = ratio.split(":").map(Number);
  return w! / h!;
};

export default function CropImage({ tool }: ToolProps) {
  const [ratio, setRatio] = useState<Ratio>("free");
  const [area, setArea] = useState(START);
  const circle = ratio === "circle";
  const inPixels = (image: ImageInfo) => {
    const x = Math.round(area.x * image.width);
    const y = Math.round(area.y * image.height);
    return {
      x, y,
      width: Math.max(1, Math.min(image.width - x, Math.round(area.width * image.width))),
      height: Math.max(1, Math.min(image.height - y, Math.round(area.height * image.height))),
    };
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={T.tool.cropImage.run}
      suffix="cropped"
      preview="edit"
      makesClear={circle}
      ops={({ image }) => [{ type: "crop", ...inPixels(image!), circle }]}
      extraKey={JSON.stringify([ratio, area])}
      stage={({ active }) => <ImageCropper entry={active!} area={area} onChange={setArea} ratio={ratioOf(ratio, active!.image!)} circle={circle} />}
      options={({ active }) => {
        const image = active!.image!;
        const now = inPixels(image);
        const shape = ratioOf(ratio, image);
        const change = (side: "x" | "y" | "width" | "height", value: number | null) => {
          if (value === null) return;
          const next = { ...now, [side]: value };
          if (shape && side === "width") next.height = Math.max(1, Math.round(value / shape));
          if (shape && side === "height") next.width = Math.max(1, Math.round(value * shape));
          next.width = Math.min(image.width, next.width);
          next.height = Math.min(image.height, next.height);
          next.x = Math.min(next.x, image.width - next.width);
          next.y = Math.min(next.y, image.height - next.height);
          setArea({ x: next.x / image.width, y: next.y / image.height, width: next.width / image.width, height: next.height / image.height });
        };
        const field = (side: "x" | "y" | "width" | "height", max: number) => (
          <NumberField fullWidth size="sm" label={T.crop[side]} min={side === "x" || side === "y" ? 0 : 1} max={max} value={now[side]} endAdornment="px" onValueChange={(value) => change(side, value)} />
        );
        return (
          <>
            <Select fullWidth label={T.crop.ratio} value={ratio}
              options={RATIOS.map((value) => ({ value, label: value === "free" ? T.crop.free : value === "original" ? T.crop.original : value === "circle" ? T.crop.circle : value }))}
              onValueChange={(value: string) => {
                const next = value as Ratio;
                setRatio(next);
                const wanted = ratioOf(next, image);
                if (wanted) setArea(fitRatio(area.width < 0.05 ? FULL : area, wanted, image.width / image.height));
              }} />
            <Pair>{field("width", image.width)}{field("height", image.height)}</Pair>
            <Pair>{field("x", image.width - 1)}{field("y", image.height - 1)}</Pair>
          </>
        );
      }}
    />
  );
}

function ImageCropper({ entry, ...rest }: { entry: Entry; area: Area; onChange(area: Area): void; ratio: number | null; circle: boolean }) {
  const image = entry.image!;
  const src = useBlobUrl(image.preview);
  return <Cropper src={src} imageRatio={image.width / image.height} {...rest} />;
}
