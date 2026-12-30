import { useEffect, useState } from "react";
import { EmptyState } from "uireload/components/empty-state";
import { Spinner } from "uireload/components/spinner";
import { Tile } from "uireload/components/tile";
import LockOutlined from "uireload/icons/LockOutlined";
import type { PageSize } from "../../engines/pdf/types";
import { errorCode } from "../../lib/errors";
import { isInput, isText, shownByBrowsers } from "../../lib/fileType";
import { makeWorkFile } from "../../lib/workFiles";
import { T } from "../../text/en";
import { inspectImage, inspectPdf } from "../../workers/clients";
import { PictureView } from "../image/Preview";
import { PdfViewer } from "../pdf/PdfViewer";
import type { OutFile } from "./entries";

type State = { text: string } | { sizes: PageSize[] } | { picture: Blob } | "busy" | "locked" | "ready" | "failed";

/** Nobody reads more than this here, and a page with all of a book in it is slow. */
const MUCH_TEXT = 200_000;

/** The finished file, read back from what will be downloaded. */
export function ResultPreview({ file }: { file: OutFile }) {
  const { blob, kind, name } = file;
  const [state, setState] = useState<State>("busy");
  useEffect(() => {
    let gone = false;
    const look = async (): Promise<State> => {
      if (isText(kind)) return { text: (await blob.slice(0, MUCH_TEXT).text()) };
      if (!isInput(kind)) return "ready";
      if (kind === "pdf") return { sizes: (await inspectPdf(blob))!.sizes };
      if (shownByBrowsers(kind)) return { picture: blob };
      // Browsers cannot show TIFF, but this site can read it.
      return { picture: (await inspectImage(makeWorkFile(name, blob, kind))).preview };
    };
    look().catch((error: unknown): State => (errorCode(error) === "protected" ? "locked" : "failed")).then((next) => { if (!gone) setState(next); });
    return () => { gone = true; };
  }, [blob, kind, name]);
  if (state === "busy") return <EmptyState className="stage-empty" media={<Spinner />} title={T.preview.making} />;
  if (state === "locked") return <EmptyState className="stage-empty" tone="success" icon={<LockOutlined />} title={T.preview.locked} description={T.preview.lockedHelp} />;
  if (state === "ready") return <EmptyState className="stage-empty" tone="success" title={T.preview.ready} description={T.preview.readyHelp} />;
  if (state === "failed") return <EmptyState className="stage-empty" title={T.preview.failed} />;
  if ("text" in state) return <Tile className="text-result" maxHeight="100%" tabIndex={0} aria-label={name}><pre dir="auto">{state.text}</pre></Tile>;
  return "sizes" in state ? <PdfViewer file={blob} sizes={state.sizes} /> : <PictureView blob={state.picture} name={name} />;
}
