import { useState } from "react";
import type { PageResize, PageSize } from "../../engines/pdf/types";

/** A page of one of the files. */
export interface PageOf {
  id: string;
  page: number;
}
const pageKey = ({ id, page }: PageOf) => `${id}/${page}`;

/** Sizes that a person gave to pages. They belong to a page of a file, so they go along when files change places. */
export function usePageSizes() {
  const [sizes, setSizes] = useState<Readonly<Record<string, PageSize>>>({});
  return {
    /** Everything that was set, to compare with. */
    all: sizes,
    get: (page: PageOf): PageSize | null => sizes[pageKey(page)] ?? null,
    /** `null` gives a page its own size back. */
    set: (page: PageOf, size: PageSize | null) =>
      setSizes(({ [pageKey(page)]: _, ...rest }) => (size ? { ...rest, [pageKey(page)]: size } : rest)),
    setAll: (pages: readonly PageOf[], size: PageSize) => setSizes(Object.fromEntries(pages.map((page) => [pageKey(page), size]))),
    /** For the engine, by place in the result. */
    list: (pages: readonly PageOf[]): PageResize[] => pages.flatMap((page, at) => {
      const size = sizes[pageKey(page)];
      return size ? [{ page: at, ...size }] : [];
    }),
  };
}
