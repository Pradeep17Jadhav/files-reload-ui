import { useEffect, useState } from "react";
import { Button } from "uireload/components/button";
import { EmptyState } from "uireload/components/empty-state";
import { Spinner } from "uireload/components/spinner";
import { Text } from "uireload/components/text";
import type { PageSize } from "../../engines/pdf/types";
import { isAbort } from "../../lib/errors";
import { T } from "../../text/en";
import { inspectPdf } from "../../workers/clients";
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
}

const MUCH = 120_000_000;

/** The result before it is saved, made by the same code as the download. */
export function PdfPreview({ start, previewKey, make, newPages = false, bytes = 0, page, onPage }: Props) {
  const [made, setMade] = useState<Shown | null>(null);
  const [state, setState] = useState<"busy" | "failed" | "done">("busy");
  const [asked, setAsked] = useState("");
  const settled = useDebounced(previewKey, 300);
  const waits = bytes > MUCH && asked !== settled;
  const off = make === null || waits;
  useEffect(() => {
    if (off) {
      setMade(null);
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
        const sizes = !newPages && start ? start.sizes : (await inspectPdf(file, false))!.sizes;
        if (signal.aborted) return;
        setMade({ file, sizes });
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
    <PdfViewer file={shown.file} sizes={shown.sizes} busy={state === "busy"} {...(page === undefined ? {} : { page })} {...(onPage ? { onPage } : {})}
      note={state === "failed" ? <Text as="span" size="sm" tone="danger">{T.preview.failed}</Text> : null} />
  );
}
