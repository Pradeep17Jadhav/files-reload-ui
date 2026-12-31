import type { ReactNode } from "react";
import type { Area } from "../../lib/geometry";
import { T } from "../../text/en";
import { Cropper } from "../Cropper";
import { StageFigure } from "../Stage";
import { ZoomHint } from "../Zoom";
import type { ImageEntry } from "../workspace/entries";
import { useSharp } from "./Preview";

interface Props {
  entry: ImageEntry;
  area: Area;
  onChange(area: Area): void;
  ratio: number | null;
  circle?: boolean;
  children?: ReactNode;
}

/** A cropper on a picture as it came. */
export function PictureCropper({ entry, ...cropper }: Props) {
  return (
    <StageFigure caption={<ZoomHint>{T.zoom.crop}</ZoomHint>}>
      <Cropper src={useSharp(entry)} size={entry.image} {...cropper} />
    </StageFigure>
  );
}
