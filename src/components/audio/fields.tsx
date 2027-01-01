import { useId, useState } from "react";
import { Button } from "uireload/components/button";
import { NumberField } from "uireload/components/number-field";
import { Slider } from "uireload/components/slider";
import Refresh from "uireload/icons/Refresh";
import { FADE_SHAPES, type Fades, type Span } from "../../engines/audio/types";
import { keyOf } from "../../lib/keyOf";
import { T } from "../../text/en";
import { ChoiceList } from "../fields";
import type { Update } from "../hooks";
import { Pair } from "../layout";
import { Shortcuts } from "../Shortcuts";
import { withTypedEdge } from "../../engines/audio/spans";
import { TimeField } from "./TimeField";

const t = T.sound;

export interface Reset {
  /** Something is not as it was at first. */
  changed: boolean;
  run(): void;
}

/** What is done to a sound. It begins the same each time, since a choice for one song seldom fits the next. */
export function useEffects<V extends object>(defaults: V): { value: V; set: Update<V>; reset: Reset } {
  const [value, setValue] = useState(defaults);
  return {
    value,
    set: (patch) => setValue((now) => ({ ...now, ...patch })),
    reset: { changed: keyOf(value) !== keyOf(defaults), run: () => setValue(defaults) },
  };
}

export const ResetButton = ({ changed, run }: Reset) => <Button size="sm" variant="ghost" className="reset" startIcon={<Refresh />} disabled={!changed} onClick={run}>{t.reset}</Button>;

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** After the number, such as `dB`. */
  unit?: string;
  disabled?: boolean;
  onChange(value: number): void;
}

/** A slider, and the same number to type. */
export function NumberSlider({ label, value, min, max, step = 1, unit = "", disabled = false, onChange }: Props) {
  const id = useId();
  const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
  const round = (next: number) => Number(next.toFixed(digits));
  return (
    <div className="number-slider">
      <label htmlFor={id}>{label}</label>
      <NumberField id={id} size="sm" controls="none" align="end" min={min} max={max} step={step} precision={digits} value={value} disabled={disabled} selectOnFocus {...(unit ? { endAdornment: unit } : {})} onValueChange={(next) => next !== null && next >= min && next <= max && onChange(round(next))} />
      <Slider label={label} hideLabel hideValueText min={min} max={max} step={step} value={[value]} disabled={disabled} getAriaValueText={(now) => `${now} ${unit}`.trim()} onValueChange={([next]) => onChange(round(next!))} />
    </div>
  );
}

const QUICK = [1, 3, 5, 10];

/** How long a sound takes to come and to go, and how. */
export function FadeFields({ value, set, max = 30, quick = false }: { value: Fades; set: Update<Fades>; max?: number; quick?: boolean }) {
  const line = (edge: "in" | "out", label: string) => (
    <>
      <NumberSlider label={label} min={0} max={max} step={0.1} unit="s" value={value[edge]} onChange={(next) => set({ [edge]: next })} />
      {quick && <Shortcuts label={label} bare selected={[value[edge]]} options={QUICK.map((seconds) => ({ value: seconds, label: `${seconds} s` }))} onPress={(next) => set({ [edge]: next === value[edge] ? 0 : next })} />}
    </>
  );
  return (
    <>
      {line("in", t.fadeIn)}
      {line("out", t.fadeOut)}
      {(value.in > 0 || value.out > 0) && <ChoiceList label={t.shape} value={value.shape} onChange={(shape) => set({ shape })} options={FADE_SHAPES.map((shape) => ({ value: shape, label: t.shapes[shape] }))} />}
    </>
  );
}

/** A part by the times of its edges. */
export function SpanFields({ span, length, longest, onChange }: { span: Span; length: number; longest?: number | undefined; onChange(span: Span): void }) {
  return (
    <Pair>
      <TimeField label={t.start} value={span.start} onChange={(next) => onChange(withTypedEdge(span, "start", next, length, longest))} />
      <TimeField label={t.end} value={span.end} onChange={(next) => onChange(withTypedEdge(span, "end", next, length, longest))} />
    </Pair>
  );
}
