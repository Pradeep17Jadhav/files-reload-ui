import { useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { IconButton } from "uireload/components/icon-button";
import { Text } from "uireload/components/text";
import OpenFull from "uireload/icons/OpenFull";
import { sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { shownByBrowsers } from "../../lib/fileType";
import { formatBytes, percentChange } from "../../lib/format";
import type { Size } from "../../lib/geometry";
import { keyOf } from "../../lib/keyOf";
import { cameAs, originOf, workKey } from "../../lib/workFiles";
import { enoughOf } from "../../lib/zoom";
import { T } from "../../text/en";
import { knownPreview, PREVIEW_SIDE, previewImage, runImage, type ImageRequest } from "../../workers/clients";
import { useBlobUrl, useMade } from "../hooks";
import { LargePicture } from "../LargePicture";
import { PreviewFailed, StageFigure } from "../Stage";
import type { ImageEntry } from "../workspace/entries";
import { useZoomedWidth, ZoomBox } from "../Zoom";
import { PREVIEW_OUTPUT } from "./output";

interface PreviewProps {
  entry: ImageEntry;
  request: ImageRequest;
  /** Changes with everything in the request. */
  requestKey: string;
}

/** The longest side that a picture is drawn with: more when it is zoomed, up to a limit. */
function useDrawnSide(image: Size, most: number): number {
  const longest = Math.max(image.width, image.height);
  const needed = useZoomedWidth(image.width) * (longest / image.width);
  return Math.min(most, enoughOf([PREVIEW_SIDE, PREVIEW_SIDE * 2, PREVIEW_SIDE * 4], Math.min(needed, longest)));
}

/** The address of the picture as it came, with more of its pixels once it is zoomed. */
export function useSharp({ work, image }: ImageEntry): string | undefined {
  const side = useDrawnSide(image, 4000);
  const active = side > PREVIEW_SIDE;
  const { made } = useMade((signal) => previewImage({ origin: originOf(work), ops: [], output: PREVIEW_OUTPUT }, { signal }, side), `${workKey(work)}|${side}`, { active });
  return useBlobUrl((active && made) || image.preview);
}

/** The address of a picture after some edits, made small and fast. Until it is there, the one of the picture before. */
function useEdited({ entry: { work, image }, request, requestKey }: PreviewProps) {
  const side = useDrawnSide(image, 2000);
  const { made, busy, failed } = useMade((signal) => previewImage(request, { signal }, side), `${workKey(work)}|${requestKey}|${side}`, { known: () => knownPreview(request, side) });
  const url = useBlobUrl(made);
  const first = useBlobUrl(image.preview);
  return { src: url ?? first, busy, failed };
}

/** The same with nothing but edits, for a tool that has something to do on the picture. */
export const useEditedPicture = (entry: ImageEntry, ops: Op[]) =>
  useEdited({ entry, request: { origin: originOf(entry.work), ops, output: PREVIEW_OUTPUT }, requestKey: keyOf(ops) });

/** A picture in its place. */
function Picture({ src, alt, size }: { src: string | undefined; alt: string; size: Size }) {
  return <ZoomBox className="preview-box checker" real={size} actual pan>{src && <img className="fitted" src={src} alt={alt} draggable={false} />}</ZoomBox>;
}

/** The picture after the edits. */
export function EditPreview(props: PreviewProps) {
  const { src, busy, failed } = useEdited(props);
  return (
    <StageFigure busy={busy} caption={failed && <PreviewFailed />}>
      <Picture src={src} alt={T.preview.title} size={sizeAfter(props.entry.image, props.request.ops)} />
    </StageFigure>
  );
}

/** Two versions of a picture on each other, with a line between them that can be dragged. */
function Compare({ size, before, after }: { size: Size; before: string | undefined; after: string | undefined }) {
  const [split, setSplit] = useState(50);
  return (
    <ZoomBox className="preview-box checker" real={size} actual>
      <div className="fitted compare" style={{ "--split": `${split}%` } as CSSProperties}>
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
    </ZoomBox>
  );
}

/** The picture after the edits beside the original, for edits that keep its shape. */
export function ComparePreview(props: PreviewProps) {
  const { src, busy, failed } = useEdited(props);
  return (
    <StageFigure busy={busy} caption={failed && <PreviewFailed />}>
      <Compare size={props.entry.image} before={useSharp(props.entry)} after={src} />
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
      <Compare size={image} before={useSharp(entry)} after={active && shownByBrowsers(request.output.format) ? after : undefined} />
    </StageFigure>
  );
}

/** A picture as it is, with a way to look closer. */
export function PictureView({ blob, name, note, busy = false }: { blob: Blob; name: string; note?: ReactNode; busy?: boolean }) {
  const url = useBlobUrl(blob);
  const [size, setSize] = useState<Size | null>(null);
  const [large, setLarge] = useState(false);
  const caption = (
    <>
      {note && <Text as="span" size="sm" tone="muted">{note}</Text>}
      <IconButton size="sm" variant="ghost" aria-label={T.preview.large} title={T.preview.large} onClick={() => setLarge(true)}><OpenFull /></IconButton>
    </>
  );
  return (
    <StageFigure busy={busy} caption={caption}>
      <ZoomBox className="preview-box checker" real={size ?? { width: 1, height: 1 }} actual pan>
        {url && <img className="fitted" src={url} alt={name} draggable={false} onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => { if (naturalWidth) setSize({ width: naturalWidth, height: naturalHeight }); }} />}
      </ZoomBox>
      {large && <LargePicture blob={blob} name={name} onClose={() => setLarge(false)} />}
    </StageFigure>
  );
}
