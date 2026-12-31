import { useEffect, useRef, useState } from "react";
import type { PageSize } from "../../engines/pdf/types";
import { pageOnScreen } from "../../lib/pageSize";
import { enoughOf } from "../../lib/zoom";
import { PdfPictures } from "../../workers/clients";
import { useBlobUrl } from "../hooks";
import { useZoomedWidth } from "../Zoom";

/** Opens a PDF for its page pictures, for as long as the component is there. */
export function usePictures(file: Blob): PdfPictures | null {
  const [pictures, setPictures] = useState<PdfPictures | null>(null);
  useEffect(() => {
    const next = new PdfPictures(file);
    setPictures(next);
    return () => next.close();
  }, [file]);
  return pictures;
}

/** How many pixels wide a page is drawn: enough for the zoom, but no more than a phone has the memory for. */
export function useDrawnWidth(usual: number, size: PageSize): number {
  const needed = useZoomedWidth(pageOnScreen(size).width);
  const most = Math.sqrt((16_000_000 * size.width) / size.height);
  return Math.round(Math.min(Math.max(usual, most), enoughOf([usual, usual * 2, usual * 4, usual * 8], needed)));
}

/** One page, large enough to work on. */
export function usePagePicture(pictures: PdfPictures | null, page: number, size: PageSize): string | undefined {
  const [blob, setBlob] = useState<Blob | null>(null);
  const width = useDrawnWidth(1100, size);
  const shown = useRef("");
  useEffect(() => {
    if (!pictures) return;
    let gone = false;
    const of = `${page}|${size.width}|${size.height}`;
    // A new version of the same page takes the place of the old one without a flash.
    if (shown.current !== of) setBlob(null);
    pictures.get(page, width, size).then((next) => {
      if (gone) return;
      shown.current = of;
      setBlob(next);
    }, () => {});
    return () => {
      gone = true;
      pictures.forget(page, width);
    };
  }, [pictures, page, size, width]);
  return useBlobUrl(blob);
}
