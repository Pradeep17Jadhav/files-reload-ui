import { useEffect, useRef, useState } from "react";
import type { PageSize } from "../../engines/pdf/types";
import { PdfPictures } from "../../workers/clients";
import { useBlobUrl } from "../hooks";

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

/** One page, large enough to work on. */
export function usePagePicture(pictures: PdfPictures | null, page: number, size: PageSize): string | undefined {
  const [blob, setBlob] = useState<Blob | null>(null);
  const shown = useRef("");
  useEffect(() => {
    if (!pictures) return;
    let gone = false;
    const of = `${page}|${size.width}|${size.height}`;
    // A new version of the same page takes the place of the old one without a flash.
    if (shown.current !== of) setBlob(null);
    pictures.get(page, 1100, size).then((next) => {
      if (gone) return;
      shown.current = of;
      setBlob(next);
    }, () => {});
    return () => { gone = true; };
  }, [pictures, page, size]);
  return useBlobUrl(blob);
}
