import { NumberField } from "uireload/components/number-field";
import { Select } from "uireload/components/select";
import { ToggleButton } from "uireload/components/toggle-button";
import { ToggleButtonGroup } from "uireload/components/toggle-button-group";
import { Pair } from "./layout";
import { T } from "../text/en";

export interface TargetSettings {
  mode: "quality" | "target";
  size: number | null;
  unit: "KB" | "MB";
}

/** By quality, or down to a size with its unit. */
export function TargetSize({ settings, onChange }: { settings: TargetSettings; onChange(patch: Partial<TargetSettings>): void }) {
  return (
    <>
      <ToggleButtonGroup fullWidth label={T.compress.mode} value={settings.mode} onValueChange={(mode) => mode && onChange({ mode: mode as TargetSettings["mode"] })}>
        <ToggleButton value="quality">{T.compress.quality}</ToggleButton>
        <ToggleButton value="target">{T.compress.target}</ToggleButton>
      </ToggleButtonGroup>
      {settings.mode === "target" && (
        <Pair>
          <NumberField fullWidth label={T.compress.limit} min={0.1} precision={1} step={settings.unit === "KB" ? 10 : 1} value={settings.size} onValueChange={(size) => onChange({ size })} />
          <Select fullWidth label={T.compress.unit} value={settings.unit} options={[{ value: "KB", label: "KB" }, { value: "MB", label: "MB" }]}
            onValueChange={(unit: string) => onChange({ unit: unit as "KB" | "MB" })} />
        </Pair>
      )}
    </>
  );
}
