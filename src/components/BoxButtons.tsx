import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import { T } from "../text/en";
import type { Box } from "./BoxEditor";

interface Props<B extends Box> {
  boxes: readonly B[];
  selected: number | null;
  onBoxes(boxes: B[]): void;
  onSelect(id: number | null): void;
  addLabel?: string;
  onAdd(): void;
  /** Puts the selected box on the other pages too. Left out where there are none. */
  onEveryPage?: ((box: B) => void) | undefined;
}

/** What can be done with boxes without dragging, for `BoxEditor`. */
export function BoxButtons<B extends Box>({ boxes, selected, onBoxes, onSelect, addLabel = T.boxes.add, onAdd, onEveryPage }: Props<B>) {
  const chosen = boxes.find(({ id }) => id === selected);
  const keep = (kept: B[]) => {
    onBoxes(kept);
    onSelect(null);
  };
  return (
    <Stack direction="row" spacing={1} wrap>
      <Button size="sm" onClick={onAdd}>{addLabel}</Button>
      {chosen && onEveryPage && <Button size="sm" onClick={() => onEveryPage(chosen)}>{T.boxes.everyPage}</Button>}
      {chosen && <Button size="sm" onClick={() => keep(boxes.filter((box) => box !== chosen))}>{T.boxes.remove}</Button>}
      {boxes.length > 1 && <Button size="sm" onClick={() => keep([])}>{T.boxes.removeAll}</Button>}
    </Stack>
  );
}
