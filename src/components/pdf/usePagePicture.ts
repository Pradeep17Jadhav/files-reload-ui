import { useEffect, useState } from "react";
import type { PageSize } from "../../engines/pdf/types";
import type { PdfPictures } from "../../workers/clients";
import { useBlobUrl } from "../hooks";

/** One page, large enough to work on. */
export function usePagePicture(pictures: PdfPictures | null, page: number, size: PageSize): string | undefined {
  const [blob, setBlob] = useState<Blob | null>(null);
  useEffect(() => {
    if (!pictures) return;
    let gone = false;
    setBlob(null);
    pictures.get(page, 900, size).then((next) => { if (!gone) setBlob(next); }, () => {});
    return () => { gone = true; };
  }, [pictures, page, size]);
  return useBlobUrl(blob);
}
