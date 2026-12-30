import type { Op } from "../../engines/image/types";
import { keyOf } from "../../lib/keyOf";
import { plainOrigin } from "../../lib/workFiles";
import { BoxEditor, type Box, type BoxEditorProps } from "../BoxEditor";
import type { ImageEntry } from "../workspace/entries";
import { useEdited } from "./Preview";

interface Props extends Pick<BoxEditorProps, "look" | "draw" | "selected" | "onSelect"> {
  entry: ImageEntry;
  /** Edits that are shown under the boxes. They must not change the shape of the picture. */
  ops: Op[];
  boxes: readonly Box[];
  onBoxes(boxes: Box[]): void;
}

/** The picture after some edits, with boxes over it. */
export function EditedBoxes({ entry, ops, onBoxes, ...editor }: Props) {
  const { work, image } = entry;
  const output = { format: "png", quality: 90, background: null, removeMetadata: true } as const;
  const { src, busy } = useEdited({ entry, request: { origin: work.origin ?? plainOrigin(work), ops, output }, requestKey: keyOf(ops) });
  return (
    <figure className="preview" aria-busy={busy}>
      <BoxEditor src={src} imageRatio={image.width / image.height} onChange={onBoxes} {...editor} />
    </figure>
  );
}
