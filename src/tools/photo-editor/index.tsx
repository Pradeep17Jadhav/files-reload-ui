import { useState } from "react";
import { Button } from "uireload/components/button";
import { ChoiceButtons, ChoiceList, choicesOf, SliderField } from "../../components/fields";
import { ImageTool } from "../../components/image/ImageTool";
import { useTextBoxes, type TextStyle } from "../../components/image/useTextBoxes";
import type { ImageEntry } from "../../components/workspace/entries";
import type { Adjustments } from "../../engines/image/adjust";
import type { Op } from "../../engines/image/types";
import { T } from "../../text/en";
import type { ToolProps } from "../registry";

const t = T.tool.photo;
const NOTHING: Adjustments = { brightness: 0, contrast: 0, saturation: 0, warmth: 0, sharpness: 0, filter: "none", strength: 100 };
const SLIDERS = ["brightness", "contrast", "saturation", "warmth"] as const;
const STYLE: TextStyle = { font: "plain", color: "#ffffff", outline: null, align: "center", capitals: false };

export default function PhotoEditor({ tool }: ToolProps) {
  const [part, setPart] = useState<"light" | "text">("light");
  const [look, setLook] = useState(NOTHING);
  const set = (patch: Partial<Adjustments>) => setLook((now) => ({ ...now, ...patch }));
  const texts = useTextBoxes(STYLE);
  const changed = look.filter !== "none" || look.sharpness > 0 || SLIDERS.some((name) => look[name] !== 0);
  const ops = (entry: ImageEntry): Op[] => [...(changed ? [{ type: "adjust", ...look } as const] : []), ...texts.ops(entry)];
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="edited"
      preview="edit"
      ops={ops}
      settings={[look, texts.all]}
      stage={({ active }) => texts.stage(active, ops(active))}
      options={({ active }) => (
        <>
          <ChoiceButtons label={t.part} value={part} onChange={setPart} options={[{ value: "light", label: t.light }, { value: "text", label: t.text }]} />
          {part === "text" ? texts.options(active) : (
            <>
              <ChoiceList label={t.filter} value={look.filter} options={choicesOf(t.filters)} onChange={(filter) => set({ filter })} />
              {look.filter !== "none" && <SliderField label={t.strength} min={0} max={100} unit="%" value={look.strength} onChange={(strength) => set({ strength })} />}
              {SLIDERS.map((name) => <SliderField key={name} label={t[name]} min={-100} max={100} value={look[name]} onChange={(value) => set({ [name]: value })} />)}
              <SliderField label={t.sharpness} min={0} max={100} value={look.sharpness} onChange={(sharpness) => set({ sharpness })} />
              {changed && <Button size="sm" onClick={() => setLook(NOTHING)}>{t.reset}</Button>}
            </>
          )}
        </>
      )}
    />
  );
}
