import {
  ALPHA_FORMATS, WRITE_FORMATS, type ImageOutput, type WriteFormat,
} from "../../engines/image/types";
import type { ImageKind } from "../../lib/fileType";

export interface OutputSettings {
  format: "same" | WriteFormat;
  /** The format while the background is transparent, where fewer can be chosen. */
  clearFormat: WriteFormat;
  background: "transparent" | "solid";
  color: string;
  /** Only for a tool that lets a person lower it. All others write the best there is. */
  quality: number;
  removeMetadata: boolean;
  icoSizes: number[];
}

export const OUTPUT_DEFAULTS: OutputSettings = {
  format: "same", clearFormat: "png", background: "transparent", color: "#ffffff", quality: 100, removeMetadata: true, icoSizes: [16, 32, 48],
};

/** For a picture that is only looked at while its edits change. */
export const PREVIEW_OUTPUT: ImageOutput = { format: "png", quality: 100, background: null, removeMetadata: true };

const isWritable = (kind: ImageKind): kind is WriteFormat & ImageKind => (WRITE_FORMATS as readonly string[]).includes(kind);

/** The format of one result, given what its file is and whether the tool makes clear areas. */
export function resolveFormat(kind: ImageKind, alpha: boolean, settings: OutputSettings, makesClear: boolean): WriteFormat {
  if (makesClear && settings.background === "transparent") return settings.clearFormat;
  if (settings.format !== "same") return settings.format;
  if (isWritable(kind)) return kind;
  return alpha && !makesClear ? "png" : "jpg";
}

export function resolveOutput(kind: ImageKind, alpha: boolean, settings: OutputSettings, makesClear: boolean, quality = 100): ImageOutput {
  const format = resolveFormat(kind, alpha, settings, makesClear);
  const solid = makesClear ? settings.background === "solid" : !ALPHA_FORMATS.includes(format);
  return {
    format,
    quality,
    background: solid ? settings.color : null,
    removeMetadata: settings.removeMetadata,
    icoSizes: settings.icoSizes,
  };
}
