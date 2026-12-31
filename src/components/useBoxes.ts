import { useState } from "react";
import { areasOf, newBoxId, type Box } from "./BoxEditor";
import { useFileState } from "./hooks";
import type { Entry } from "./workspace/entries";

/** The boxes that a person puts on each file, for `EditedBoxes`, `PageBoxes` and `BoxButtons`. `usePageBoxes` also knows the page. */
export function useBoxes<B extends Box = Box>(start: (entry: Entry) => B[] = () => []) {
  const { all, of, set } = useFileState<B[]>(start);
  const [selected, select] = useState<number | null>(null);
  return {
    /** Changes with everything that a person did here. */
    all,
    of,
    set,
    /** The one that is selected on this file. */
    chosen: (entry: Entry): B | undefined => of(entry).find(({ id }) => id === selected),
    select,
    /** Puts one more on the file, and selects it. */
    add: (entry: Entry, box: Omit<B, "id">): void => {
      const id = newBoxId();
      set(entry, (now) => [...now, { ...box, id } as B]);
      select(id);
    },
    /** For the engines. */
    areas: (entry: Entry): Omit<B, "id">[] => areasOf(of(entry)),
    /** What an editor and its buttons have to know. */
    editing: (entry: Entry) => ({ boxes: of(entry), onBoxes: (boxes: B[]) => set(entry, boxes), selected, onSelect: select }),
  };
}
