import { useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { Spinner } from "uireload/components/spinner";
import { Text } from "uireload/components/text";
import { Stack } from "uireload/components/stack";
import OpenFull from "uireload/icons/OpenFull";
import { shownByBrowsers } from "../../lib/fileType";
import { formatBytes, percentChange } from "../../lib/format";
import { T } from "../../text/en";
import { runImage, type ImageRequest } from "../../workers/clients";
import { useBlobUrl, useMade } from "../hooks";
import { LargePicture } from "../LargePicture";
import type { ImageEntry } from "../workspace/entries";

/** Longest side of a preview that is made while options change. */
const PREVIEW_SIDE = 1000;

/** The result of a request, made again a moment after `key` changes. */
export const usePreview = (request: ImageRequest, key: string, active = true) => {
  const { made: result, ...state } = useMade((signal) => runImage(request, { preview: true, signal }), key, active);
  return { result, ...state };
};

export interface PreviewProps {
  entry: ImageEntry;
  request: ImageRequest;
  /** Changes with everything in the request. */
  requestKey: string;
}

/** The address of a picture after some edits, made small and fast. Until it is there, the one of the picture before. */
export function useEdited({ entry, request, requestKey }: PreviewProps) {
  const { work, image } = entry;
  const { result, busy, failed } = usePreview({ ...request, previewSize: PREVIEW_SIDE }, `${work.id}|${work.page}|${work.svgWidth}|${requestKey}`);
  const url = useBlobUrl(result?.blob);
  const first = useBlobUrl(image.preview);
  return { src: url ?? first, busy, failed };
}

/** The picture after the edits. */
export function EditPreview(props: PreviewProps) {
  const { src, busy, failed } = useEdited(props);
  return (
    <figure className="preview" aria-busy={busy}>
      <div className="preview-box checker">{src && <img src={src} alt={T.preview.title} />}</div>
      {busy && <Spinner className="preview-spinner" size="sm" />}
      {failed && <figcaption className="error-text">{T.preview.failed}</figcaption>}
    </figure>
  );
}

/** The real result beside the original, with its size, under a line that can be dragged. */
export function QualityPreview({ entry, request, requestKey }: PreviewProps) {
  const { work, image } = entry;
  const key = `${work.id}|${work.page}|${work.svgWidth}|${requestKey}`;
  const slow = request.output.format === "avif" || (!!request.output.targetBytes && image.width * image.height > 4_000_000);
  const [asked, setAsked] = useState("");
  const [split, setSplit] = useState(50);
  const active = !slow || asked === key;
  const { result, busy, failed } = usePreview(request, key, active);
  const before = useBlobUrl(image.preview);
  const after = useBlobUrl(result?.blob);
  const viewable = shownByBrowsers(request.output.format);
  return (
    <figure className="preview" aria-busy={active && busy}>
      <div className="preview-box checker compare" style={{ "--split": `${split}%` } as CSSProperties}>
        {before && <img src={before} alt={T.preview.original} />}
        {active && after && viewable && <img className="compare-after" src={after} alt={T.preview.result} />}
        {active && after && viewable && (
          <>
            <span className="compare-line" />
            <span className="compare-tag start">{T.preview.original}</span>
            <span className="compare-tag end">{T.preview.result}</span>
            <input type="range" min={0} max={100} value={split} aria-label={T.preview.compare} onChange={(event) => setSplit(Number(event.target.value))} />
          </>
        )}
      </div>
      {active && busy && <Spinner className="preview-spinner" size="sm" />}
      <Stack as="figcaption" direction="row" wrap spacing={1} alignItems="center" justifyContent="center">
        {!active ? <><span>{T.preview.slow}</span> <Button size="sm" onClick={() => setAsked(key)}>{T.preview.make}</Button></>
          : failed ? <span className="error-text">{T.preview.failed}</span>
          : result ? (
            <>
              {formatBytes(work.size)} → <strong>{formatBytes(result.blob.size)}</strong>{" "}
              ({T.results.change(percentChange(work.size, result.blob.size))}, {result.width} × {result.height})
            </>
          ) : T.run.working}
      </Stack>
    </figure>
  );
}

/** A picture as it is, with a way to look closer. */
export function PictureView({ blob, name, note }: { blob: Blob; name: string; note?: ReactNode }) {
  const url = useBlobUrl(blob);
  const [large, setLarge] = useState(false);
  return (
    <figure className="preview">
      <div className="preview-box checker">{url && <img src={url} alt={name} />}</div>
      <Stack as="figcaption" direction="row" spacing={1.5} alignItems="center" justifyContent="center">
        {note && <Text as="span" size="sm" tone="muted">{note}</Text>}
        <Button size="sm" variant="ghost" startIcon={<OpenFull />} onClick={() => setLarge(true)}>{T.preview.large}</Button>
      </Stack>
      {large && <LargePicture blob={blob} name={name} onClose={() => setLarge(false)} />}
    </figure>
  );
}
