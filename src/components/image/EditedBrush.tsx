import type { Line } from "../../engines/image/stroke";
import type { Op } from "../../engines/image/types";
import { useBlobUrl } from "../hooks";
import { StageFigure } from "../Stage";
import type { ImageEntry } from "../workspace/entries";
import { Brush } from "./Brush";
import { useEditedPicture } from "./Preview";

interface Props {
  entry: ImageEntry;
  /** Edits that are shown under the brush, with all lines from before. They must not change the shape of the picture. */
  ops: Op[];
  /** Width of the brush in percent of the picture. */
  size: number;
  /** Brings back parts of the picture, which are shown faintly. */
  back?: boolean;
  onLine(line: Line): void;
}

/** The picture after some edits, to paint on. */
export function EditedBrush({ entry, ops, size, back = false, onLine }: Props) {
  const { src, busy } = useEditedPicture(entry, ops);
  const whole = useBlobUrl(entry.image.preview);
  return (
    <StageFigure busy={busy}>
      <Brush src={src} ghost={back ? whole : undefined} ratio={entry.image.width / entry.image.height} size={size / 100} tint={back ? "back" : "away"} onLine={onLine} />
    </StageFigure>
  );
}
