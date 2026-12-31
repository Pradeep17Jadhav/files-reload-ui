import { useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { Text } from "uireload/components/text";
import OpenFull from "uireload/icons/OpenFull";
import type { Op } from "../../engines/image/types";
import { shownByBrowsers } from "../../lib/fileType";
import { formatBytes, percentChange } from "../../lib/format";
import { keyOf } from "../../lib/keyOf";
import { cameAs, originOf, workKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { knownPreview, previewImage, runImage, type ImageRequest } from "../../workers/clients";
import { useBlobUrl, useMade } from "../hooks";
import { LargePicture } from "../LargePicture";
import { PreviewFailed, StageFigure } from "../Stage";
import type { ImageEntry } from "../workspace/entries";
import { PREVIEW_OUTPUT } from "./output";

interface PreviewProps {
  entry: ImageEntry;
  request: ImageRequest;
  /** Changes with everything in the request. */
  requestKey: string;
}

/** The address of a picture after some edits, made small and fast. Until it is there, the one of the picture before. */
function useEdited({ entry: { work, image }, request, requestKey }: PreviewProps) {
  const { made, busy, failed } = useMade((signal) => previewImage(request, { signal }), `${workKey(work)}|${requestKey}`, { known: () => knownPreview(request) });
  const url = useBlobUrl(made);
  const first = useBlobUrl(image.preview);
  return { src: url ?? first, busy, failed };
}

/** The same with nothing but edits, for a tool that has something to do on the picture. */
export const useEditedPicture = (entry: ImageEntry, ops: Op[]) =>
  useEdited({ entry, request: { origin: originOf(entry.work), ops, output: PREVIEW_OUTPUT }, requestKey: keyOf(ops) });

/** The picture after the edits. */
export function EditPreview(props: PreviewProps) {
  const { src, busy, failed } = useEdited(props);
  return (
    <StageFigure busy={busy} caption={failed && <PreviewFailed />}>
      <div className="preview-box checker">{src && <img src={src} alt={T.preview.title} />}</div>
    </StageFigure>
  );
}

/** Two versions of a picture on each other, with a line between them that can be dragged. */
function Compare({ before, after }: { before: string | undefined; after: string | undefined }) {
  const [split, setSplit] = useState(50);
  return (
    <div className="preview-box checker compare" style={{ "--split": `${split}%` } as CSSProperties}>
      {before && <img src={before} alt={T.preview.original} />}
      {after && (
        <>
          <img className="compare-after" src={after} alt={T.preview.result} />
          <span className="compare-line" />
          <span className="compare-tag start">{T.preview.original}</span>
          <span className="compare-tag end">{T.preview.result}</span>
          <input type="range" min={0} max={100} value={split} aria-label={T.preview.compare} onChange={(event) => setSplit(Number(event.target.value))} />
        </>
      )}
    </div>
  );
}

/** The picture after the edits beside the original, for edits that keep its shape. */
export function ComparePreview(props: PreviewProps) {
  const { src, busy, failed } = useEdited(props);
  return (
    <StageFigure busy={busy} caption={failed && <PreviewFailed />}>
      <Compare before={useBlobUrl(props.entry.image.preview)} after={src} />
    </StageFigure>
  );
}

/** The real result beside the original, with its size. */
export function QualityPreview({ entry, request, requestKey }: PreviewProps) {
  const { work, image } = entry;
  const key = `${workKey(work)}|${requestKey}`;
  const slow = request.output.format === "avif" || (!!request.output.targetBytes && image.width * image.height > 4_000_000);
  const [asked, setAsked] = useState("");
  const active = !slow || asked === key;
  const { made: result, busy, failed } = useMade((signal) => runImage(request, { preview: true, signal }), key, { active });
  const before = cameAs(work).size;
  const after = useBlobUrl(result?.blob);
  const caption = !active ? <><span>{T.preview.slow}</span> <Button size="sm" onClick={() => setAsked(key)}>{T.preview.make}</Button></>
    : failed ? <PreviewFailed />
    : result ? (
      <>
        {formatBytes(before)} → <strong>{formatBytes(result.blob.size)}</strong>{" "}
        ({T.results.change(percentChange(before, result.blob.size))}, {result.width} × {result.height})
      </>
    ) : T.run.working;
  return (
    <StageFigure busy={active && busy} caption={caption}>
      <Compare before={useBlobUrl(image.preview)} after={active && shownByBrowsers(request.output.format) ? after : undefined} />
    </StageFigure>
  );
}

/** A picture as it is, with a way to look closer. */
export function PictureView({ blob, name, note, busy = false }: { blob: Blob; name: string; note?: ReactNode; busy?: boolean }) {
  const url = useBlobUrl(blob);
  const [large, setLarge] = useState(false);
  const caption = (
    <>
      {note && <Text as="span" size="sm" tone="muted">{note}</Text>}
      <Button size="sm" variant="ghost" startIcon={<OpenFull />} onClick={() => setLarge(true)}>{T.preview.large}</Button>
    </>
  );
  return (
    <StageFigure busy={busy} caption={caption}>
      <div className="preview-box checker">{url && <img src={url} alt={name} />}</div>
      {large && <LargePicture blob={blob} name={name} onClose={() => setLarge(false)} />}
    </StageFigure>
  );
}
