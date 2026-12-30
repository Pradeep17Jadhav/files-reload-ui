import { useState } from "react";
import type { PageResize, PageSize } from "../../engines/pdf/types";
import type { Entry } from "../workspace/Workspace";

/** Sizes that a person gave to pages. They belong to a page of a file, so they go along when files change places. */
export function usePageSizes() {
  const [sizes, setSizes] = useState<Record<string, PageSize>>({});
  const keyOf = (id: string, page: number) => `${id}/${page}`;
  return {
    /** Changes whenever a size does. */
    key: JSON.stringify(sizes),
    get: (id: string, page: number): PageSize | null => sizes[keyOf(id, page)] ?? null,
    set: (id: string, page: number, size: PageSize | null) =>
      setSizes(({ [keyOf(id, page)]: _, ...rest }) => (size ? { ...rest, [keyOf(id, page)]: size } : rest)),
    setAll: (entries: Entry[], pagesIn: (entry: Entry) => number, size: PageSize) =>
      setSizes(Object.fromEntries(entries.flatMap((entry) => Array.from({ length: pagesIn(entry) }, (_, page) => [keyOf(entry.work.id, page), size])))),
    /** By page of the joined file. */
    list: (entries: Entry[], pagesIn: (entry: Entry) => number): PageResize[] => {
      const result: PageResize[] = [];
      let at = 0;
      for (const entry of entries) {
        for (let page = 0; page < pagesIn(entry); page++, at++) {
          const size = sizes[keyOf(entry.work.id, page)];
          if (size) result.push({ page: at, ...size });
        }
      }
      return result;
    },
  };
}
