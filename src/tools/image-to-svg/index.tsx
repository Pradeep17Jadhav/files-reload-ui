import { Text } from "uireload/components/text";
import { ChoiceRadios, choicesOf, SliderField } from "../../components/fields";
import { useMade, useSettings } from "../../components/hooks";
import { PictureView } from "../../components/image/Preview";
import { PreviewFailed } from "../../components/Stage";
import type { ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import type { TraceOptions } from "../../engines/image/trace";
import { formatBytes } from "../../lib/format";
import { keyOf } from "../../lib/keyOf";
import { workKey } from "../../lib/workFiles";
import { outName } from "../../lib/names";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { traceImage } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.trace;
const DEFAULTS: TraceOptions = { colors: 12, detail: "normal" };

export default function ImageToSvg({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      settings={settings}
      stage={({ active }) => <Drawing key={active.work.id} entry={active} options={settings} />}
      options={() => (
        <>
          <SliderField label={t.colors} min={2} max={48} value={settings.colors} helperText={t.colorsHelp} onChange={(colors) => set({ colors })} />
          <ChoiceRadios label={t.detail} value={settings.detail} options={choicesOf(t.details)} onChange={(detail) => set({ detail })} />
          <Text size="sm" tone="muted">{t.hint}</Text>
        </>
      )}
      each={async ({ work }, run) => [{ name: outName(work.name, "", "svg"), blob: await traceImage(work, settings, run), kind: "svg", before: work.size }]}
    />
  );
}

/** The drawing with the options as they are now. */
function Drawing({ entry: { work, image }, options }: { entry: ImageEntry; options: TraceOptions }) {
  const { made, busy, failed } = useMade((signal) => traceImage(work, options, { signal }), keyOf([workKey(work), options]));
  return (
    <PictureView blob={made ?? image.preview} name={work.name} busy={busy}
      note={failed ? <PreviewFailed /> : made && !busy ? formatBytes(made.size) : T.preview.making} />
  );
}
