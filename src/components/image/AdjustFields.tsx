import { Accordion } from "uireload/components/accordion";
import { ONE_WAY, type Adjustments, type SliderName } from "../../engines/image/look";
import { T } from "../../text/en";
import { ChoiceList, choicesOf, SliderField } from "../fields";

const t = T.adjust;
const GROUPS: readonly { id: keyof typeof t.groups; sliders: readonly SliderName[] }[] = [
  { id: "light", sliders: ["brightness", "contrast", "highlights", "shadows", "whites", "blacks"] },
  { id: "color", sliders: ["warmth", "tint", "vibrance", "saturation"] },
  { id: "detail", sliders: ["clarity", "sharpness", "noise", "vignette"] },
];
const isOneWay = (name: SliderName) => (ONE_WAY as readonly string[]).includes(name);

interface Props {
  look: Adjustments;
  onChange(patch: Partial<Adjustments>): void;
}

/** A filter, and every slider for light, color and detail. */
export function AdjustFields({ look, onChange }: Props) {
  return (
    <>
      <ChoiceList label={t.filter} value={look.filter} options={choicesOf(t.filters)} onChange={(filter) => onChange({ filter })} />
      {look.filter !== "none" && <SliderField label={t.strength} min={0} max={100} unit="%" value={look.strength} onChange={(strength) => onChange({ strength })} />}
      <Accordion size="sm" variant="plain" headingLevel={3} defaultValue="light" lazy items={GROUPS.map(({ id, sliders }) => ({
        id, title: t.groups[id],
        children: (
          <div className="sliders">
            {sliders.map((name) => (
              <SliderField key={name} label={t.sliders[name]} min={isOneWay(name) ? 0 : -100} max={100} value={look[name]} onChange={(value) => onChange({ [name]: value })} />
            ))}
          </div>
        ),
      }))} />
    </>
  );
}
