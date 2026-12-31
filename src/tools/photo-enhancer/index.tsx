import { useState } from "react";
import { Button } from "uireload/components/button";
import { Text } from "uireload/components/text";
import { SliderField } from "../../components/fields";
import { useFileState } from "../../components/hooks";
import { AdjustFields } from "../../components/image/AdjustFields";
import { ImageTool } from "../../components/image/ImageTool";
import { Task } from "../../components/Task";
import type { ImageEntry } from "../../components/workspace/entries";
import { addSliders, isPlain, PLAIN_LOOK, PLAIN_SLIDERS, type Adjustments, type Sliders } from "../../engines/image/look";
import type { Op } from "../../engines/image/types";
import { originOf, pictureKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { findLook } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = T.tool.enhance;

/** Finds what each photo needs by itself, so that a whole batch gets better at once. Everything can be changed after that. */
export default function PhotoEnhancer({ tool }: ToolProps) {
  const found = useFileState<Sliders | null>(() => null);
  const [amount, setAmount] = useState(100);
  const [own, setOwn] = useState(PLAIN_LOOK);
  const lookOf = (entry: ImageEntry): Adjustments =>
    ({ ...own, ...addSliders(own, found.of(entry) ?? PLAIN_SLIDERS, amount / 100) });
  const ops = (entry: ImageEntry): Op[] => {
    const look = lookOf(entry);
    return isPlain(look) ? [] : [{ type: "adjust", ...look }];
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="enhanced"
      preview="compare"
      ops={ops}
      settings={[found.all, amount, own]}
      blocked={({ ready }) => (ready.some((entry) => !found.of(entry)) ? t.looking : null)}
      background={({ ready }) => ready.map((entry) => !found.of(entry) && (
        <Task key={pictureKey(entry.work)} run={(run) => findLook(originOf(entry.work), run)}
          onAnswer={(answer) => found.set(entry, () => ("value" in answer ? answer.value : PLAIN_SLIDERS))} />
      ))}
      options={() => (
        <>
          <Text size="sm" tone="muted">{t.hint}</Text>
          <SliderField label={t.amount} min={0} max={200} unit="%" value={amount} onChange={setAmount} />
          <AdjustFields look={own} onChange={(patch) => setOwn((now) => ({ ...now, ...patch }))} />
          {!isPlain(own) && <Button size="sm" onClick={() => setOwn(PLAIN_LOOK)}>{T.adjust.reset}</Button>}
        </>
      )}
    />
  );
}
