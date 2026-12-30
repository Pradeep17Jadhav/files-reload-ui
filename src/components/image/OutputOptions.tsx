import { CheckboxGroup } from "uireload/components/checkbox-group";
import { ColorPicker } from "uireload/components/color-picker";
import { RadioGroup } from "uireload/components/radio-group";
import { Select } from "uireload/components/select";
import { Slider } from "uireload/components/slider";
import { Switch } from "uireload/components/switch";
import { ALPHA_FORMATS, WRITE_FORMATS, type WriteFormat } from "../../engines/image/types";
import type { ImageKind } from "../../lib/fileType";
import { T } from "../../text/en";
import type { Entry } from "../workspace/Workspace";
import { isLossy, resolveFormat, type OutputSettings } from "./output";

const LABELS: Record<WriteFormat, string> = {
  jpg: "JPG", png: "PNG", webp: "WebP", avif: "AVIF", gif: "GIF", bmp: "BMP", tiff: "TIFF", ico: "ICO (icon)",
};
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

interface Props {
  entries: Entry[];
  settings: OutputSettings;
  onChange(patch: Partial<OutputSettings>): void;
  /** The tool leaves clear areas behind, such as round corners. */
  makesClear?: boolean;
  /** Leaves out "Same as the original", for a tool that is about the format. */
  mustChoose?: boolean;
  hideQuality?: boolean;
  hideMetadata?: boolean;
}

export function OutputOptions({ entries, settings, onChange, makesClear = false, mustChoose = false, hideQuality = false, hideMetadata = false }: Props) {
  const clear = makesClear && settings.background === "transparent";
  const formats = clear ? ALPHA_FORMATS : WRITE_FORMATS;
  const results = entries.map((entry) => resolveFormat(entry.work.kind as ImageKind, !!entry.image?.alpha, settings, makesClear));
  const needsColor = makesClear
    ? settings.background === "solid"
    : entries.some((entry, i) => entry.image?.alpha && !ALPHA_FORMATS.includes(results[i]!));
  return (
    <>
      {makesClear && (
        <RadioGroup orientation="horizontal" label={T.output.background} value={settings.background}
          onValueChange={(background) => background && onChange({ background: background as "transparent" | "solid" })}
          options={[{ value: "transparent", label: T.output.transparent }, { value: "solid", label: T.output.solid }]} />
      )}
      {needsColor && (
        <ColorPicker label={T.output.color} value={settings.color} swatches={["#ffffff", "#000000", "#f3f4f6", "#0d7a5f"]}
          {...(makesClear ? {} : { helperText: T.output.fillHelp })} onValueChange={(color) => color && onChange({ color })} />
      )}
      <Select fullWidth label={T.output.format}
        value={clear ? settings.clearFormat : settings.format}
        options={[
          ...(clear || mustChoose ? [] : [{ value: "same", label: T.output.same }]),
          ...formats.map((format) => ({ value: format, label: LABELS[format] })),
        ]}
        onValueChange={(format: string) => onChange(clear ? { clearFormat: format as WriteFormat } : { format: format as WriteFormat })}
        {...(results.includes("avif") ? { helperText: T.output.avifSlow } : {})} />
      {!hideQuality && results.some(isLossy) && (
        <Slider label={T.output.quality} min={10} max={100} value={[settings.quality]} helperText={T.output.qualityHelp} onValueChange={([quality]) => onChange({ quality: quality! })} />
      )}
      {results.includes("ico") && (
        <CheckboxGroup label={T.output.icoSizes} value={settings.icoSizes.map(String)}
          options={ICO_SIZES.map((size) => ({ value: String(size), label: `${size} px` }))}
          onValueChange={(sizes: readonly string[]) => sizes.length && onChange({ icoSizes: sizes.map(Number) })} />
      )}
      {!hideMetadata && (
        <Switch label={T.output.metadata} helperText={T.output.metadataHelp} checked={settings.removeMetadata} onCheckedChange={(removeMetadata) => onChange({ removeMetadata })} />
      )}
    </>
  );
}
