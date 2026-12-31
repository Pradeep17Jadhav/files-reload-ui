import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import { T } from "../text/en";

/** Takes back the last of some things that were drawn, or all of them. */
export function UndoButtons<Item>({ items, onItems, clearLabel }: { items: readonly Item[]; onItems(items: Item[]): void; clearLabel: string }) {
  return (
    <Stack direction="row" spacing={1}>
      <Button size="sm" disabled={!items.length} onClick={() => onItems(items.slice(0, -1))}>{T.undo}</Button>
      <Button size="sm" disabled={!items.length} onClick={() => onItems([])}>{clearLabel}</Button>
    </Stack>
  );
}
