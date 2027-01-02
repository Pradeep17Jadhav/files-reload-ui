import { useEffect, useState } from "react";
import { Button } from "uireload/components/button";
import { Text } from "uireload/components/text";
import Check from "uireload/icons/Check";
import CopyOutlined from "uireload/icons/CopyOutlined";
import { isText, MIME, shownByBrowsers, type FileKind } from "../lib/fileType";
import { drawing, pngOf } from "../lib/pictures";
import { T } from "../text/en";

const t = T.results;

/** Other programs only take a PNG from the clipboard. */
async function asPng(blob: Blob): Promise<Blob> {
  if (blob.type === MIME.png) return blob;
  const bitmap = await createImageBitmap(blob);
  const { canvas, ctx } = drawing(bitmap.width, bitmap.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return pngOf(canvas);
}

export const canCopy = (kind: FileKind): boolean => isText(kind) || shownByBrowsers(kind);

/** Takes a text or a picture to another program without a file in between. `get` makes it when the button is pressed. */
export function CopyResult({ kind, get, disabled = false }: { kind: FileKind; get(): Blob | Promise<Blob>; disabled?: boolean }) {
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready");
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("ready"), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  const copy = async () => {
    try {
      // Given as a promise, since Safari only allows it at the moment of the press.
      const item = isText(kind)
        ? { [MIME.txt]: Promise.resolve(get()).then(async (blob) => new Blob([await blob.text()], { type: MIME.txt })) }
        : { [MIME.png]: Promise.resolve(get()).then(asPng) };
      await navigator.clipboard.write([new ClipboardItem(item)]);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <>
      <Button fullWidth startIcon={state === "copied" ? <Check /> : <CopyOutlined />} disabled={disabled} onClick={() => void copy()}>{state === "copied" ? t.copied : isText(kind) ? t.copyText : t.copyPicture}</Button>
      <span className="sr-only" role="status">{state === "copied" && t.copied}</span>
      {state === "failed" && <Text size="sm" role="alert" className="error-text">{t.notCopied}</Text>}
    </>
  );
}
