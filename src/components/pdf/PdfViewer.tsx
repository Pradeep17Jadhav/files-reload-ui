import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconButton } from "uireload/components/icon-button";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import OpenFull from "uireload/icons/OpenFull";
import type { PageSize } from "../../engines/pdf/types";
import { countTo, moveItem } from "../../lib/lists";
import { toUnit } from "../../lib/pageSize";
import { T } from "../../text/en";
import type { PdfPictures } from "../../workers/clients";
import { LargePicture } from "../LargePicture";
import { MoveButtons } from "../MoveButtons";
import { Sortable } from "../Sortable";
import { Pager } from "../Stage";
import { ZoomBar } from "../Zoom";
import { PageTile, PageView } from "./PageGrid";
import { usePictures } from "./usePagePicture";

interface Props {
  file: Blob;
  sizes: PageSize[];
  /** The page shown, when the tool wants to know it. */
  page?: number;
  onPage?(page: number): void;
  /** The pages in another order than in the file, until a file in that order is made. */
  order?: number[] | null;
  /** Pages can be moved. Gets the pages, as they are shown now, in their new order. */
  onOrder?: ((order: number[]) => void) | undefined;
  /** Takes the place of the large page, for tools that work on it. */
  work?: ((pictures: PdfPictures | null, page: number) => ReactNode) | undefined;
  busy?: boolean;
  /** Something to say about the picture, such as that it could not be made. */
  note?: ReactNode;
}

/** A PDF to look through: one page large, and all of them small at the side. */
export function PdfViewer({ file, sizes, page, onPage, order, onOrder, work, busy = false, note }: Props) {
  const [own, setOwn] = useState(0);
  const [large, setLarge] = useState<Blob | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  const pictures = usePictures(file);
  // A new version of the file can have fewer pages than the one before.
  const now = Math.min(page ?? own, sizes.length - 1);
  const inFile = order?.length === sizes.length ? order : countTo(sizes.length);
  const size = sizes[inFile[now]!]!;
  const go = (next: number) => {
    setOwn(next);
    onPage?.(next);
  };
  useEffect(() => {
    // Only the strip moves. scrollIntoView would move the whole page along on a phone.
    const list = strip.current;
    const item = list?.children[now] as HTMLElement | undefined;
    if (!list || !item) return;
    const box = list.getBoundingClientRect();
    const at = item.getBoundingClientRect();
    if (at.top < box.top || at.bottom > box.bottom) list.scrollTop += at.top - box.top - (box.height - at.height) / 2;
    if (at.left < box.left || at.right > box.right) list.scrollLeft += at.left - box.left - (box.width - at.width) / 2;
  }, [now, sizes.length]);
  return (
    <figure className="preview viewer" aria-busy={busy} data-strip={sizes.length > 1 || undefined}>
      {sizes.length > 1 && (
        <Sortable listRef={strip} className="page-strip" label={T.pages.grid} items={inFile} keyOf={(of) => of} nameOf={(of) => T.pages.page(inFile.indexOf(of) + 1)}
          onOrder={onOrder && ((next) => {
            const shown = inFile[now]!;
            onOrder(next.map((of) => inFile.indexOf(of)));
            go(next.indexOf(shown));
          })}>
          {(of, i) => <PageTile name={T.pages.page(i + 1)} pictures={pictures} page={of} size={sizes[of]!} width={160} selected={i === now} onPress={() => go(i)} />}
        </Sortable>
      )}
      {work ? work(pictures, inFile[now]!) : (
        <PageView pictures={pictures} page={inFile[now]!} size={size} label={T.pages.page(now + 1)} />
      )}
      {busy && !work && <Spinner className="preview-spinner" size="sm" />}
      <Stack as="figcaption" direction="row" wrap spacing={1.5} alignItems="center" justifyContent="center">
        {note}
        {sizes.length > 1 && <Pager count={sizes.length} page={now} onPage={go} />}
        {onOrder && sizes.length > 1 && (
          <span>
            <MoveButtons name={T.pages.page(now + 1)} index={now} count={sizes.length} onMove={(to) => { onOrder(moveItem(countTo(sizes.length), now, to)); go(to); }} />
          </span>
        )}
        <Text as="span" size="sm" tone="muted" tabularNums>{T.pages.size(toUnit(size.width, "mm"), toUnit(size.height, "mm"))}</Text>
        <ZoomBar />
        <IconButton size="sm" variant="ghost" aria-label={T.preview.large} title={T.preview.large} disabled={!pictures} onClick={() => void pictures?.get(inFile[now]!, 1800, size).then(setLarge, () => {})}><OpenFull /></IconButton>
      </Stack>
      {large && <LargePicture blob={large} name={T.pages.page(now + 1)} onClose={() => setLarge(null)} />}
    </figure>
  );
}
