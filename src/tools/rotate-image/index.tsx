import { useState } from "react";
import { Button } from "uireload/components/button";
import { Switch } from "uireload/components/switch";
import Redo from "uireload/icons/Redo";
import Undo from "uireload/icons/Undo";
import { SliderField } from "../../components/fields";
import { ImageTool } from "../../components/image/ImageTool";
import { Pair } from "../../components/layout";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.rotateImage;

export default function RotateImage({ tool }: ToolProps) {
  const [turn, setTurn] = useState({ quarters: 0, angle: 0, flipX: false, flipY: false });
  const set = (patch: Partial<typeof turn>) => setTurn((now) => ({ ...now, ...patch }));
  const changed = turn.quarters !== 0 || turn.angle !== 0 || turn.flipX || turn.flipY;
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="rotated"
      preview="edit"
      makesClear={turn.angle !== 0}
      ops={() => (changed ? [{ type: "rotate", ...turn }] : [])}
      settings={turn}
      options={() => (
        <>
          <Pair>
            <Button fullWidth startIcon={<Undo />} onClick={() => set({ quarters: (turn.quarters + 3) % 4 })}>{t.left}</Button>
            <Button fullWidth startIcon={<Redo />} onClick={() => set({ quarters: (turn.quarters + 1) % 4 })}>{t.right}</Button>
          </Pair>
          <Switch label={t.flipX} checked={turn.flipX} onCheckedChange={(flipX) => set({ flipX })} />
          <Switch label={t.flipY} checked={turn.flipY} onCheckedChange={(flipY) => set({ flipY })} />
          <SliderField label={t.angle} min={-45} max={45} step={0.5} unit="°" value={turn.angle} onChange={(angle) => set({ angle })} />
        </>
      )}
    />
  );
}
