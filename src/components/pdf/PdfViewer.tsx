import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { ImageViewer } from "uireload/components/image-viewer";
import { Pagination } from "uireload/components/pagination";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import OpenFull from "uireload/icons/OpenFull";
import type { PageSize } from "../../engines/pdf/types";
import { toUnit } from "../../lib/pageSize";
import { T } from "../../text/en";
import { useBlobUrl } from "../hooks";
import { PagePicture, PageTile, usePictures } from "./PageGrid";

interface Props {
  file: Blob;
  sizes: PageSize[];
  /** The page shown, when the tool wants to know it. */
  page?: number;
  onPage?(page: number): void;
  busy?: boolean;
  /** Something to say about the picture, such as that it could not be made. */
  note?: ReactNode;
}

/** A PDF to look through: one page large, and all of them small at the side. */
export function PdfViewer({ file, sizes, page, onPage, busy = false, note }: Props) {
  const [own, setOwn] = useState(0);
  const [large, setLarge] = useState<Blob | null>(null);
  const strip = useRef<HTMLUListElement>(null);
  const pictures = usePictures(file);
  // A new version of the file can have fewer pages than the one before.
  const now = Math.min(page ?? own, sizes.length - 1);
  const size = sizes[now]!;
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
        <ul ref={strip} className="page-strip" aria-label={T.pages.grid}>
          {sizes.map((small, i) => (
            <li key={i}>
              <PageTile name={T.pages.page(i + 1)} pictures={pictures} page={i} size={small} width={160} selected={i === now} onPress={() => go(i)} />
            </li>
          ))}
        </ul>
      )}
      <div className="preview-box paper">
        <PagePicture pictures={pictures} page={now} size={size} width={900} label={T.pages.page(now + 1)} />
        {busy && <Spinner className="preview-spinner" size="sm" />}
      </div>
      <Stack as="figcaption" direction="row" wrap spacing={1.5} alignItems="center" justifyContent="center">
        {note}
        {sizes.length > 1 && <Pagination size="sm" pageCount={sizes.length} layout="compact" page={now} onPageChange={go} />}
        <Text as="span" size="sm" tone="muted" tabularNums>{T.pages.size(toUnit(size.width, "mm"), toUnit(size.height, "mm"))}</Text>
        <Button size="sm" variant="ghost" startIcon={<OpenFull />} disabled={!pictures} onClick={() => void pictures?.get(now, 1800, size).then(setLarge, () => {})}>{T.preview.large}</Button>
      </Stack>
      {large && <Large blob={large} name={T.pages.page(now + 1)} onClose={() => setLarge(null)} />}
    </figure>
  );
}

/** A picture over the whole window, to zoom into. */
export function Large({ blob, name, onClose }: { blob: Blob; name: string; onClose(): void }) {
  const src = useBlobUrl(blob);
  if (!src) return null;
  return <ImageViewer layout="none" actions={["zoom", "reset"]} images={[{ src, alt: name }]} open onOpenChange={(open) => { if (!open) onClose(); }} />;
}
