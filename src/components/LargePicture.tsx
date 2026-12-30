import { ImageViewer } from "uireload/components/image-viewer";
import { useBlobUrl } from "./hooks";

/** A picture over the whole window, to zoom into. */
export function LargePicture({ blob, name, onClose }: { blob: Blob; name: string; onClose(): void }) {
  const src = useBlobUrl(blob);
  if (!src) return null;
  return <ImageViewer layout="none" actions={["zoom", "reset"]} images={[{ src, alt: name }]} open onOpenChange={(open) => { if (!open) onClose(); }} />;
}
