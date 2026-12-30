import { useEffect, useState, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { EmptyState } from "uireload/components/empty-state";
import { Spinner } from "uireload/components/spinner";
import { Text } from "uireload/components/text";
import type { PageSize } from "../../engines/pdf/types";
import { isAbort } from "../../lib/errors";
import { T } from "../../text/en";
import { inspectPdf, type PdfPictures } from "../../workers/clients";
import type { RunOptions } from "../../workers/pool";
import { useDebounced } from "../hooks";
import { PdfViewer } from "./PdfViewer";

interface Shown {
  file: Blob;
  sizes: PageSize[];
}

interface Props {
  /** Shown until the first result is there, and while options are missing. */
  start?: Shown;
  /** Changes with the files and the options. */
  previewKey: string;
  /** Makes the real result, or `null` while something is still missing. */
  make: ((options: RunOptions) => Promise<Blob>) | null;
  /** The result can have other pages than the file it started with. */
  newPages?: boolean;
  /** Bytes to work through. Much of it is only done when asked. */
  bytes?: number;
  page?: number;
  onPage?(page: number): void;
  work?: ((pictures: PdfPictures | null, page: number) => ReactNode) | undefined;
  /** Pages can be grabbed and moved. Gets the places of the pages before, in their new order. */
  onOrder?: ((places: number[]) => void) | undefined;
}

const MUCH = 120_000_000;

/** The result before it is saved, made by the same code as the download. */
export function PdfPreview({ start, previewKey, make, newPages = false, bytes = 0, page, onPage, onOrder, work }: Props) {
  const [made, setMade] = useState<Shown | null>(null);
  /** Pages moved since the file was made. Shown at once, while the new file is on its way. */
  const [moved, setMoved] = useState<number[] | null>(null);
  const [state, setState] = useState<"busy" | "failed" | "done">("busy");
  const [asked, setAsked] = useState("");
  const settled = useDebounced(previewKey, 300);
  const waits = bytes > MUCH && asked !== settled;
  const off = make === null || waits;
  useEffect(() => {
    if (off) {
      setMade(null);
      setMoved(null);
      setState("done");
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    setState("busy");
    // Options that cannot work yet, such as pages the file does not have, throw before the work starts.
    void (async () => {
      try {
        await Promise.resolve();
        const file = await make!({ signal });
        const sizes = !newPages && start ? start.sizes : (await inspectPdf(file))!.sizes;
        if (signal.aborted) return;
        setMade({ file, sizes });
        setMoved(null);
        setState("done");
      } catch (error) {
        if (!isAbort(error) && !signal.aborted) setState("failed");
      }
    })();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, start?.file, off]);

  const shown = made ?? start;
  if (waits) {
    return <EmptyState className="stage-empty" title={T.preview.much} actions={<Button onClick={() => setAsked(settled)}>{T.preview.make}</Button>} />;
  }
  if (!shown) {
    return state === "failed"
      ? <EmptyState className="stage-empty" title={T.preview.failed} />
      : <EmptyState className="stage-empty" media={<Spinner />} title={T.preview.making} />;
  }
  return (
    <PdfViewer file={shown.file} sizes={shown.sizes} busy={state === "busy"} order={moved} work={work}
      onOrder={onOrder && ((places) => {
        setMoved((now) => places.map((place) => now?.[place] ?? place));
        onOrder(places);
      })}
      {...(page === undefined ? {} : { page })} {...(onPage ? { onPage } : {})}
      note={state === "failed" ? <Text as="span" size="sm" tone="danger">{T.preview.failed}</Text> : null} />
  );
}
