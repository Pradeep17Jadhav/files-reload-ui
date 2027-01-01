import type { Frame } from "../../engines/image/frame";
import { T } from "../../text/en";
import { ChoiceRadios, ColorField, SliderField } from "../fields";
import { Pair } from "../layout";

const t = T.frame;

/** Room around a picture as a person sets it: all measures are in percent of the shorter side. */
export type FrameSettings = Pick<Frame, "margin" | "foot" | "fill" | "color" | "radius" | "shadow">;

export const frameOf = ({ margin, foot, radius, ...rest }: FrameSettings, ratio: number | null): Frame =>
  ({ ...rest, ratio, margin: margin / 100, foot: foot / 100, radius: radius / 100 });

/** Whether some of the result can be seen through. */
export const isClear = ({ fill }: FrameSettings): boolean => fill === "clear";

/** What fills the room around the picture, and how wide it is. */
export function FrameFields({ value, onChange }: { value: FrameSettings; onChange(patch: Partial<FrameSettings>): void }) {
  return (
    <>
      <ChoiceRadios look="row" label={t.fill} value={value.fill} onChange={(fill) => onChange({ fill })}
        options={[{ value: "blur", label: t.blur }, { value: "color", label: t.color }, { value: "clear", label: t.clear }]} />
      {value.fill === "color" && <ColorField value={value.color} swatches={["#ffffff", "#000000", "#f3f4f6", "#b80f6e"]} onChange={(color) => onChange({ color })} />}
      <Pair>
        <SliderField label={t.margin} min={0} max={50} unit="%" value={value.margin} onChange={(margin) => onChange({ margin })} />
        <SliderField label={t.radius} min={0} max={50} unit="%" value={value.radius} onChange={(radius) => onChange({ radius })} />
      </Pair>
    </>
  );
}
