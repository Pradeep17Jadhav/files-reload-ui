import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import { Tile } from "uireload/components/tile";
import type { PageSize } from "../../engines/pdf/types";
import { countTo } from "../../lib/lists";
import { clamp } from "../../lib/numbers";
import { pageOnScreen } from "../../lib/pageSize";
import { T } from "../../text/en";
import type { PdfPictures } from "../../workers/clients";
import { releaseUrl } from "../hooks";
import { Sortable } from "../Sortable";
import { usePinch } from "../usePinch";
import { ZoomBox, ZoomButtons } from "../Zoom";
import { useDrawnWidth, usePictures } from "./usePagePicture";

const WIDTH = 320;

interface PagePictureProps {
  pictures: PdfPictures | null;
  page: number | null;
  size: PageSize;
  /** Another size that the page gets, with its content fitted into it. */
  paper?: PageSize | undefined;
  turn?: number;
  width?: number;
  label?: string;
  /** What lies over the page, placed by `areaStyle`. */
  children?: ReactNode;
}

/** A picture of one page, drawn when it comes near the screen and let go when it is far from it. */
export function PagePicture({ pictures, page, size, paper = size, turn = 0, width = WIDTH, label = "", children }: PagePictureProps) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  const [url, setUrl] = useState<string>();
  const held = useRef<{ url: string; of: string } | null>(null);
  useEffect(() => {
    const options = { rootMargin: "600px", scrollMargin: "600px" }; // The second one is for lists that scroll by themselves.
    const observer = new IntersectionObserver(([entry]) => setNear(entry!.isIntersecting), options);
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  const { width: pageWidth, height: pageHeight } = size;
  useEffect(() => {
    const show = (next: { url: string; of: string } | null) => {
      if (held.current) releaseUrl(held.current.url);
      held.current = next;
      setUrl(next?.url);
    };
    const of = `${page}|${pageWidth}|${pageHeight}`;
    // The picture before stays until the new one is there, unless it is of something else.
    if (held.current && (!near || held.current.of !== of)) show(null);
    if (!near || !pictures || page === null) return;
    let gone = false;
    pictures.get(page, width, { width: pageWidth, height: pageHeight }).then((blob) => {
      if (!gone) show({ url: URL.createObjectURL(blob), of });
    }, () => {});
    return () => {
      gone = true;
      pictures.forget(page, width);
    };
  }, [near, pictures, page, pageWidth, pageHeight, width]);
  useEffect(() => () => {
    if (held.current) releaseUrl(held.current.url);
    held.current = null;
  }, []);
  const sideways = turn % 180 !== 0;
  const ratio = paper.width / paper.height;
  return (
    <span ref={box} className="page-picture">
      <span className="sheet" style={{ aspectRatio: ratio, "--ratio": ratio, width: `${Math.min(1, sideways ? Math.min(1, ratio) : ratio) * 100}%`, transform: turn ? `rotate(${turn}deg)` : undefined } as CSSProperties}>
        {url && <img src={url} alt={label} draggable={false} />}
        {children}
      </span>
    </span>
  );
}

/** One page to look at, which can be zoomed. */
export function PageView({ size, ...picture }: Omit<PagePictureProps, "width" | "paper" | "turn">) {
  return (
    <ZoomBox className="preview-box paper" real={pageOnScreen(size)} pan>
      <PagePicture size={size} width={useDrawnWidth(900, size)} {...picture} />
    </ZoomBox>
  );
}

interface PageTileProps extends PagePictureProps {
  name: string;
  selected: boolean;
  removing?: boolean;
  onPress(event: MouseEvent<HTMLElement>): void;
}

/** A page as a tile that can be chosen. */
export function PageTile({ name, selected, removing = false, onPress, ...picture }: PageTileProps) {
  return (
    <Tile interactive selected={selected} padding="none" className="page-card"
      data-removing={(removing && selected) || undefined} onClick={onPress}>
      <PagePicture {...picture} />
      <span className="page-label">{name}</span>
    </Tile>
  );
}

interface SelectGridProps {
  file: Blob;
  sizes: PageSize[];
  selected: ReadonlySet<number>;
  onSelect(selected: Set<number>): void;
  /** Marks chosen pages as going away instead of being kept. */
  removing?: boolean;
  /** How far chosen pages are turned. */
  turn?: number;
  toolbar?: ReactNode;
  /** The pages in another order, when they can be moved. */
  order?: number[] | undefined;
  onOrder?: ((order: number[]) => void) | undefined;
}

const TILE = 8.5;

/** All pages of a file, to choose from. Shift and a click choose everything in between. */
export function SelectGrid({ file, sizes, selected, onSelect, removing = false, turn = 0, toolbar, order, onOrder }: SelectGridProps) {
  const pictures = usePictures(file);
  const pages = order ?? countTo(sizes.length);
  /** How large the pages are, in rem. */
  const [tile, setTile] = useState(TILE);
  const section = useRef<HTMLElement>(null);
  const zoom = (factor: number) => setTile((now) => clamp(now * factor, 5, 32));
  usePinch(section, zoom);
  const last = useRef(0);
  const toggle = (page: number, range: boolean) => {
    const next = new Set(selected);
    const on = !selected.has(page);
    // Everything in between as it is seen, not by number.
    const ends = [pages.indexOf(range ? last.current : page), pages.indexOf(page)];
    for (const each of pages.slice(Math.max(0, Math.min(...ends)), Math.max(...ends) + 1)) {
      if (on) next.add(each);
      else next.delete(each);
    }
    last.current = page;
    onSelect(next);
  };
  return (
    <section ref={section} className="page-stage zoom-box" aria-label={T.pages.grid} style={{ "--tile": `${tile}rem` } as CSSProperties}>
      <Stack direction="row" spacing={1} alignItems="center" wrap className="grid-bar">
        <Text as="span" size="sm" tone="muted" tabularNums role="status">{T.pages.selected(selected.size, sizes.length)}</Text>
        {toolbar}
        <ZoomButtons inLabel={T.zoom.larger} outLabel={T.zoom.smaller} onOut={() => zoom(1 / 1.3)} onIn={() => zoom(1.3)} />
      </Stack>
      <Sortable className="page-grid" items={pages} keyOf={(page) => page} nameOf={(page) => T.pages.page(page + 1)} onOrder={onOrder}
        together={(page) => selected.has(page)}>
        {(page) => (
          <PageTile name={T.pages.page(page + 1)} pictures={pictures} page={page} size={sizes[page]!} width={tile > TILE * 1.5 ? 900 : WIDTH} selected={selected.has(page)} removing={removing}
            turn={selected.has(page) ? turn : 0} onPress={(event) => toggle(page, event.shiftKey)} />
        )}
      </Sortable>
    </section>
  );
}
