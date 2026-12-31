import type { Op } from "../../engines/image/types";
import { BoxEditor, type Box, type BoxEditorProps } from "../BoxEditor";
import { StageFigure } from "../Stage";
import type { ImageEntry } from "../workspace/entries";
import { useEditedPicture } from "./Preview";

interface Props extends Pick<BoxEditorProps, "look" | "draw" | "selected" | "onSelect"> {
  entry: ImageEntry;
  /** Edits that are shown under the boxes. They must not change the shape of the picture. */
  ops: Op[];
  boxes: readonly Box[];
  onBoxes(boxes: Box[]): void;
}

/** The picture after some edits, with boxes over it. `useBoxes` keeps them. */
export function EditedBoxes({ entry, ops, onBoxes, ...editor }: Props) {
  const { src, busy } = useEditedPicture(entry, ops);
  return (
    <StageFigure busy={busy}>
      <BoxEditor src={src} imageRatio={entry.image.width / entry.image.height} onChange={onBoxes} {...editor} />
    </StageFigure>
  );
}
