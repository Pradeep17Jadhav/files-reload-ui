import { useState } from "react";
import { Button } from "uireload/components/button";
import { NumberField } from "uireload/components/number-field";
import { bySize, ICON_SIDES, sizeName, sizeNamed } from "../lib/sizes";
import { T } from "../text/en";
import { Pair } from "./layout";
import { Shortcuts } from "./Shortcuts";

const t = T.sizes;
const COMMON = ICON_SIDES.map((side) => sizeName({ width: side, height: side }));

interface Props {
  /** Such as `32x32`, as `sizeName` writes them. */
  value: readonly string[];
  onChange(sizes: string[]): void;
}

/** Any number of sizes in pixels: common ones to press, and a place to type others. */
export function SizePicker({ value, onChange }: Props) {
  const [width, setWidth] = useState<number | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const toggle = (name: string) => onChange(value.includes(name) ? value.filter((other) => other !== name) : [...value, name].sort(bySize));
  const add = () => {
    if (!width) return;
    const name = sizeName({ width, height: height ?? width });
    if (!value.includes(name)) toggle(name);
    setWidth(null);
    setHeight(null);
  };
  const all = [...new Set([...COMMON, ...value])].sort(bySize);
  return (
    <>
      <Shortcuts label={t.label} selected={value} onPress={toggle}
        options={all.map((name) => { const size = sizeNamed(name); return { value: name, label: size.width === size.height ? String(size.width) : `${size.width} × ${size.height}` }; })} />
      <Pair>
        <NumberField fullWidth size="sm" label={T.crop.width} min={1} max={8192} endAdornment="px" value={width} onValueChange={setWidth} />
        <NumberField fullWidth size="sm" label={T.crop.height} min={1} max={8192} endAdornment="px" placeholder={width ? String(width) : t.square} value={height} onValueChange={setHeight} />
      </Pair>
      <Button size="sm" disabled={!width} onClick={add}>{t.add}</Button>
    </>
  );
}
