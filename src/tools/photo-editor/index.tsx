import { useState } from "react";
import { Button } from "uireload/components/button";
import { Stack } from "uireload/components/stack";
import SparkleOutlined from "uireload/icons/SparkleOutlined";
import { ChoiceButtons } from "../../components/fields";
import { AdjustFields } from "../../components/image/AdjustFields";
import { ImageTool } from "../../components/image/ImageTool";
import { useTextBoxes, type TextStyle } from "../../components/image/useTextBoxes";
import { useRestart } from "../../components/hooks";
import type { ImageEntry } from "../../components/workspace/entries";
import { isPlain, PLAIN_LOOK, type Adjustments } from "../../engines/image/look";
import type { Op } from "../../engines/image/types";
import { originOf } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { findLook } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.photo;
const STYLE: TextStyle = { font: "plain", color: "#ffffff", outline: null, align: "center", capitals: false };

export default function PhotoEditor({ tool }: ToolProps) {
  const [part, setPart] = useState<"light" | "text">("light");
  const [look, setLook] = useState(PLAIN_LOOK);
  const [finding, setFinding] = useState(false);
  const restart = useRestart();
  const set = (patch: Partial<Adjustments>) => setLook((now) => ({ ...now, ...patch }));
  const texts = useTextBoxes(STYLE);
  const changed = !isPlain(look);
  const ops = (entry: ImageEntry): Op[] => [...(changed ? [{ type: "adjust", ...look } as const] : []), ...texts.ops(entry)];
  const improve = async (entry: ImageEntry) => {
    const signal = restart();
    setFinding(true);
    // Without an answer, the sliders stay as they are.
    const found = await findLook(originOf(entry.work), { signal }).catch(() => null);
    if (signal.aborted) return;
    setFinding(false);
    if (found) set(found);
  };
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
              <Stack direction="row" spacing={1} wrap>
                <Button size="sm" startIcon={<SparkleOutlined />} loading={finding} onClick={() => void improve(active)}>{T.adjust.auto}</Button>
                <Button size="sm" disabled={!changed} onClick={() => setLook(PLAIN_LOOK)}>{T.adjust.reset}</Button>
              </Stack>
              <AdjustFields look={look} onChange={set} />
            </>
          )}
        </>
      )}
    />
  );
}
