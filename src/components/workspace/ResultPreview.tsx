import { useEffect, useState } from "react";
import { EmptyState } from "uireload/components/empty-state";
import { Spinner } from "uireload/components/spinner";
import LockOutlined from "uireload/icons/LockOutlined";
import type { PageSize } from "../../engines/pdf/types";
import { errorCode } from "../../lib/errors";
import { T } from "../../text/en";
import { inspectImage, inspectPdf } from "../../workers/clients";
import { PictureView } from "../image/Preview";
import { PdfViewer } from "../pdf/PdfViewer";
import { newId } from "./files";
import { SHOWN_BY_BROWSERS, type OutFile } from "./Results";

type State = { sizes: PageSize[] } | { picture: Blob } | "busy" | "locked" | "failed";

/** The finished file, read back from what will be downloaded. */
export function ResultPreview({ file }: { file: OutFile }) {
  const { blob, kind, name } = file;
  const [state, setState] = useState<State>("busy");
  useEffect(() => {
    let gone = false;
    const look = async (): Promise<State> => {
      if (kind === "pdf") return { sizes: (await inspectPdf(blob, false))!.sizes };
      if (SHOWN_BY_BROWSERS.has(kind)) return { picture: blob };
      // Browsers cannot show TIFF, but this site can read it.
      return { picture: (await inspectImage({ id: newId(), name, file: blob, size: blob.size, kind, page: 0, svgWidth: null })).preview };
    };
    look().catch((error: unknown): State => (errorCode(error) === "protected" ? "locked" : "failed")).then((next) => { if (!gone) setState(next); });
    return () => { gone = true; };
  }, [blob, kind, name]);
  if (state === "busy") return <EmptyState className="stage-empty" media={<Spinner />} title={T.preview.making} />;
  if (state === "locked") return <EmptyState className="stage-empty" tone="success" icon={<LockOutlined />} title={T.preview.locked} description={T.preview.lockedHelp} />;
  if (state === "failed") return <EmptyState className="stage-empty" title={T.preview.failed} />;
  return "sizes" in state ? <PdfViewer file={blob} sizes={state.sizes} /> : <PictureView blob={state.picture} name={name} />;
}
