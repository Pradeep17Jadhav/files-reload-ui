import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons, SliderField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { Pair } from "../../components/layout";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.round;
type Unit = "px" | "percent";
/** In the order that CSS and the canvas use: top left, top right, bottom right, bottom left. */
type Radii = [number, number, number, number];
const same = (radius: number): Radii => [radius, radius, radius, radius];
/** In the order that people read. */
const FIELDS = [[0, t.tl], [1, t.tr], [3, t.bl], [2, t.br]] as const;

const DEFAULTS: { unit: Unit; each: boolean; radii: Radii } = { unit: "percent", each: false, radii: same(15) };

export default function RoundCorners({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { unit, radii, each } = settings;
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="rounded"
      preview="edit"
      makesClear
      ops={() => [{ type: "round", unit, radii }]}
      settings={settings}
      options={({ active: { image } }) => {
        const half = Math.min(image.width, image.height) / 2;
        const max = unit === "percent" ? 50 : Math.max(1, Math.floor(half));
        // Keeps the look when the measure changes.
        const measureIn = (next: Unit) => next !== unit && set({ unit: next, radii: radii.map((r) => Math.round(next === "px" ? (r / 50) * half : (r / half) * 50)) as Radii });
        return (
          <>
            <ChoiceButtons label={t.unit} value={unit} options={[{ value: "percent", label: t.percent }, { value: "px", label: t.px }]} onChange={measureIn} />
            {each ? (
              <Pair>
                {FIELDS.map(([corner, label]) => (
                  <NumberField key={corner} fullWidth size="sm" label={label} min={0} max={max} value={radii[corner]} endAdornment={unit === "px" ? "px" : "%"}
                    onValueChange={(value) => value !== null && set({ radii: radii.map((r, i) => (i === corner ? value : r)) as Radii })} />
                ))}
              </Pair>
            ) : (
              <SliderField label={t.all} min={0} max={max} unit={unit === "px" ? " pixels" : "%"} value={Math.min(max, radii[0])} onChange={(radius) => set({ radii: same(radius) })} />
            )}
            <Switch label={t.each} checked={each} onCheckedChange={(next) => set({ each: next, ...(next ? {} : { radii: same(radii[0]) }) })} />
          </>
        );
      }}
    />
  );
}
