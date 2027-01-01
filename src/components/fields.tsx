import type { ReactNode } from "react";
import { ColorPicker } from "uireload/components/color-picker";
import { RadioGroup } from "uireload/components/radio-group";
import { Select } from "uireload/components/select";
import { Slider } from "uireload/components/slider";
import { ToggleButton } from "uireload/components/toggle-button";
import { ToggleButtonGroup } from "uireload/components/toggle-button-group";
import { T } from "../text/en";

/** The fields of UIReload with the values of a tool: typed, never empty, and with the same looks everywhere. */

type Value = string | number;
export interface Choice<V extends Value> {
  value: V;
  label: string;
  description?: string;
  disabled?: boolean;
}
interface ChoiceProps<V extends Value> {
  label: string;
  value: V;
  options: readonly Choice<V>[];
  onChange(value: NoInfer<V>): void;
}

/** Words by value, as choices in the same order. */
export const choicesOf = <V extends string>(labels: Readonly<Record<V, string>>): Choice<V>[] =>
  (Object.entries(labels) as [V, string][]).map(([value, label]) => ({ value, label }));

const asText = <V extends Value>(options: readonly Choice<V>[]) => options.map((option) => ({ ...option, value: String(option.value) }));
/** Components speak in texts, and say `null` when the chosen one is pressed again, which changes nothing here. */
const picker = <V extends Value>({ options, onChange }: ChoiceProps<V>) => (text: string | null) => {
  const chosen = options.find(({ value }) => String(value) === text);
  if (chosen) onChange(chosen.value);
};

/** Two to four short choices beside each other, for what changes the rest of the panel. */
export function ChoiceButtons<V extends Value>({ size = "md", ...props }: ChoiceProps<V> & { size?: "sm" | "md" }) {
  return (
    <ToggleButtonGroup fullWidth size={size} label={props.label} value={String(props.value)} onValueChange={picker(props)}>
      {props.options.map(({ value, label }) => <ToggleButton key={value} value={String(value)}>{label}</ToggleButton>)}
    </ToggleButtonGroup>
  );
}

/** Up to about four choices that are all in view. */
export function ChoiceRadios<V extends Value>({ look = "column", ...props }: ChoiceProps<V> & { look?: "column" | "row" | "cards" }) {
  return (
    <RadioGroup label={props.label} value={String(props.value)} options={asText(props.options)} onValueChange={picker(props)}
      {...(look === "row" ? { orientation: "horizontal" } : look === "cards" ? { variant: "card" } : {})} />
  );
}

/** Many choices, in a list that opens. */
export function ChoiceList<V extends Value>({ helperText, size = "md", ...props }: ChoiceProps<V> & { helperText?: string | undefined; size?: "sm" | "md" }) {
  return (
    <Select fullWidth size={size} label={props.label} value={String(props.value)} options={asText(props.options)} onValueChange={picker(props)}
      {...(helperText ? { helperText } : {})} />
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Read aloud after the number. */
  unit?: string;
  helperText?: ReactNode;
  onChange(value: number): void;
}

export function SliderField({ label, value, min, max, step = 1, unit = "", helperText, onChange }: SliderFieldProps) {
  return (
    <Slider label={label} min={min} max={max} step={step} value={[value]} getAriaValueText={(now) => `${now}${unit}`}
      {...(helperText ? { helperText } : {})} onValueChange={([next]) => onChange(next!)} />
  );
}

interface ColorFieldProps {
  label?: string;
  value: string;
  swatches?: string[];
  helperText?: string | undefined;
  onChange(value: string): void;
}

export function ColorField({ label = T.color, value, swatches, helperText, onChange }: ColorFieldProps) {
  return (
    <ColorPicker label={label} value={value} {...(swatches ? { swatches } : {})} {...(helperText ? { helperText } : {})}
      onValueChange={(next) => next && onChange(next)} />
  );
}
