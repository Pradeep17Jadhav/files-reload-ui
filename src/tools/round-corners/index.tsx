import { NumberField } from "uireload/components/number-field";
import { Slider } from "uireload/components/slider";
import { Switch } from "uireload/components/switch";
import { ToggleButton } from "uireload/components/toggle-button";
import { ToggleButtonGroup } from "uireload/components/toggle-button-group";
import { useSettings } from "../../components/hooks";
import { ImageTool } from "../../components/image/ImageTool";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

const t = T.tool.round;
type Radii = [number, number, number, number];
/** In the order that CSS and the canvas use. */
const CORNERS = ["tl", "tr", "br", "bl"] as const;

export default function RoundCorners({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { unit: "percent" as "px" | "percent", each: false, radii: [15, 15, 15, 15] as Radii });
  const { unit, radii } = settings;
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="rounded"
      preview="edit"
      makesClear
      ops={() => [{ type: "round", unit, radii }]}
      extraKey={JSON.stringify(settings)}
      options={({ active }) => {
        const { width, height } = active!.image!;
        const max = unit === "percent" ? 50 : Math.max(1, Math.floor(Math.min(width, height) / 2));
        const switchUnit = (next: "px" | "percent") => {
          if (next === unit) return;
          // Keeps the look when the measure changes.
          const half = Math.min(width, height) / 2;
          set({ unit: next, radii: radii.map((r) => Math.round(next === "px" ? (r / 50) * half : (r / half) * 50)) as Radii });
        };
        return (
          <>
            <ToggleButtonGroup fullWidth label={t.unit} value={unit} onValueChange={(next) => next && switchUnit(next as "px" | "percent")}>
              <ToggleButton value="percent">{t.percent}</ToggleButton>
              <ToggleButton value="px">{t.px}</ToggleButton>
            </ToggleButtonGroup>
            {settings.each ? (
              <Pair>
                {([0, 1, 3, 2] as const).map((i) => (
                  <NumberField key={i} fullWidth size="sm" label={t[CORNERS[i]]} min={0} max={max} value={radii[i]} endAdornment={unit === "px" ? "px" : "%"}
                    onValueChange={(value) => value !== null && set({ radii: radii.map((r, k) => (k === i ? value : r)) as Radii })} />
                ))}
              </Pair>
            ) : (
              <Slider label={t.all} min={0} max={max} value={[Math.min(max, radii[0])]} getAriaValueText={(value) => `${value}${unit === "px" ? " pixels" : "%"}`}
                onValueChange={([value]) => set({ radii: [value!, value!, value!, value!] })} />
            )}
            <Switch label={t.each} checked={settings.each} onCheckedChange={(each) => set({ each, ...(each ? {} : { radii: [radii[0], radii[0], radii[0], radii[0]] as Radii }) })} />
          </>
        );
      }}
    />
  );
}
