import { NumberField } from "uireload/components/number-field";
import { Select } from "uireload/components/select";
import type { LimitPreset, SizeUnit } from "../lib/presets";
import { T } from "../text/en";
import { ChoiceButtons, ChoiceList } from "./fields";
import type { Update } from "./hooks";
import { Pair } from "./layout";

const t = T.compress;

export interface SizeLimit {
  size: number | null;
  unit: SizeUnit;
}
export interface TargetSettings extends SizeLimit {
  mode: "quality" | "target";
}

/** The largest size that a file may have: one that is asked for often, or any other. */
export function LimitFields({ size, unit, limits, onChange }: SizeLimit & { limits: readonly LimitPreset[]; onChange: Update<SizeLimit> }) {
  const chosen = limits.findIndex((limit) => limit.size === size && limit.unit === unit);
  return (
    <>
      {/* Not a ChoiceList, since a limit of one's own is none of the choices. */}
      <Select fullWidth label={t.common} placeholder={t.ownLimit} value={chosen < 0 ? "" : String(chosen)}
        options={limits.map(({ name }, i) => ({ value: String(i), label: name }))}
        onValueChange={(next: string) => { const limit = limits[Number(next)]; if (next && limit) onChange({ size: limit.size, unit: limit.unit }); }} />
      <Pair>
        <NumberField fullWidth label={t.limit} min={0.1} precision={1} step={unit === "KB" ? 10 : 1} value={size} onValueChange={(next) => onChange({ size: next })} />
        <ChoiceList label={t.unit} value={unit} options={[{ value: "KB", label: "KB" }, { value: "MB", label: "MB" }]} onChange={(next) => onChange({ unit: next })} />
      </Pair>
    </>
  );
}

/** By quality, or down to a size with its unit. */
export function TargetSize({ settings, limits, onChange }: { settings: TargetSettings; limits: readonly LimitPreset[]; onChange: Update<TargetSettings> }) {
  return (
    <>
      <ChoiceButtons label={t.mode} value={settings.mode} options={[{ value: "quality", label: t.quality }, { value: "target", label: t.target }]} onChange={(mode) => onChange({ mode })} />
      {settings.mode === "target" && <LimitFields size={settings.size} unit={settings.unit} limits={limits} onChange={onChange} />}
    </>
  );
}
