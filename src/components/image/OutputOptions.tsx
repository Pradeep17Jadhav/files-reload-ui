import { CheckboxGroup } from "uireload/components/checkbox-group";
import { Switch } from "uireload/components/switch";
import { ALPHA_FORMATS, LOSSY_FORMATS, WRITE_FORMATS, type WriteFormat } from "../../engines/image/types";
import type { ImageKind } from "../../lib/fileType";
import { cameAs } from "../../lib/workFiles";
import { T } from "../../text/en";
import { ChoiceList, ChoiceRadios, ColorField, SliderField } from "../fields";
import type { Update } from "../hooks";
import type { ImageEntry } from "../workspace/entries";
import { resolveFormat, type OutputSettings } from "./output";

const t = T.output;
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];

interface Props {
  entries: readonly ImageEntry[];
  settings: OutputSettings;
  onChange: Update<OutputSettings>;
  makesClear: boolean;
  mustChoose: boolean;
  hide: readonly "metadata"[];
  askQuality?: boolean;
}

/** How the pictures are written: format, quality, background and photo details. See `ImageTool` for the props. */
export function OutputOptions({ entries, settings, onChange, makesClear, mustChoose, hide, askQuality = false }: Props) {
  const clear = makesClear && settings.background === "transparent";
  const results = entries.map(({ work, image }) => resolveFormat(cameAs(work).kind as ImageKind, image.alpha, settings, makesClear));
  const needsColor = makesClear ? !clear : entries.some(({ image }, i) => image.alpha && !ALPHA_FORMATS.includes(results[i]!));
  const formats = (clear ? ALPHA_FORMATS : WRITE_FORMATS).map((format) => ({ value: format, label: t.formats[format] }));
  const helperText = results.includes("avif") ? t.avifSlow : undefined;
  return (
    <>
      {makesClear && (
        <ChoiceRadios look="row" label={t.background} value={settings.background} onChange={(background) => onChange({ background })}
          options={[{ value: "transparent", label: t.transparent }, { value: "solid", label: t.solid }]} />
      )}
      {needsColor && (
        <ColorField label={t.color} value={settings.color} swatches={["#ffffff", "#000000", "#f3f4f6", "#b80f6e"]}
          helperText={makesClear ? undefined : t.fillHelp} onChange={(color) => onChange({ color })} />
      )}
      {clear
        ? <ChoiceList<WriteFormat> label={t.format} value={settings.clearFormat} options={formats} helperText={helperText} onChange={(clearFormat) => onChange({ clearFormat })} />
        : <ChoiceList<OutputSettings["format"]> label={t.format} value={settings.format} helperText={helperText} onChange={(format) => onChange({ format })}
            options={mustChoose ? formats : [{ value: "same", label: t.same }, ...formats]} />}
      {askQuality && results.some((format) => format === "png" || LOSSY_FORMATS.includes(format)) && (
        <SliderField label={t.quality} min={10} max={100} value={settings.quality} helperText={t.qualityHelp} onChange={(quality) => onChange({ quality })} />
      )}
      {results.includes("ico") && (
        <CheckboxGroup label={t.icoSizes} value={settings.icoSizes.map(String)}
          options={ICO_SIZES.map((size) => ({ value: String(size), label: `${size} px` }))}
          onValueChange={(sizes: readonly string[]) => sizes.length && onChange({ icoSizes: sizes.map(Number) })} />
      )}
      {!hide.includes("metadata") && (
        <Switch label={t.metadata} checked={settings.removeMetadata} onCheckedChange={(removeMetadata) => onChange({ removeMetadata })} />
      )}
    </>
  );
}
