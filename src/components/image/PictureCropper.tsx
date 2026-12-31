import type { ReactNode } from "react";
import type { Area } from "../../lib/geometry";
import { Cropper } from "../Cropper";
import { useBlobUrl } from "../hooks";
import type { ImageEntry } from "../workspace/entries";

interface Props {
  entry: ImageEntry;
  area: Area;
  onChange(area: Area): void;
  ratio: number | null;
  circle?: boolean;
  children?: ReactNode;
}

/** A cropper on a picture as it came. */
export function PictureCropper({ entry: { image }, ...cropper }: Props) {
  return <Cropper src={useBlobUrl(image.preview)} imageRatio={image.width / image.height} {...cropper} />;
}
