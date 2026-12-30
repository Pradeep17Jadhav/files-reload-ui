import { useState } from "react";
import { Button } from "uireload/components/button";
import { Slider } from "uireload/components/slider";
import { Switch } from "uireload/components/switch";
import Redo from "uireload/icons/Redo";
import Undo from "uireload/icons/Undo";
import { ImageTool } from "../../components/image/ImageTool";
import { Pair } from "../../components/layout";
import { T } from "../../text/en";
import type { ToolProps } from "../shared";

const t = T.tool.rotateImage;

export default function RotateImage({ tool }: ToolProps) {
  const [turn, setTurn] = useState({ quarters: 0, angle: 0, flipX: false, flipY: false });
  const changed = turn.quarters !== 0 || turn.angle !== 0 || turn.flipX || turn.flipY;
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run}
      suffix="rotated"
      preview="edit"
      makesClear={turn.angle !== 0}
      ops={() => (changed ? [{ type: "rotate", ...turn }] : [])}
      extraKey={JSON.stringify(turn)}
      options={() => (
        <>
          <Pair>
            <Button fullWidth startIcon={<Undo />} onClick={() => setTurn({ ...turn, quarters: (turn.quarters + 3) % 4 })}>{t.left}</Button>
            <Button fullWidth startIcon={<Redo />} onClick={() => setTurn({ ...turn, quarters: (turn.quarters + 1) % 4 })}>{t.right}</Button>
          </Pair>
          <Switch label={t.flipX} checked={turn.flipX} onCheckedChange={(flipX) => setTurn({ ...turn, flipX })} />
          <Switch label={t.flipY} checked={turn.flipY} onCheckedChange={(flipY) => setTurn({ ...turn, flipY })} />
          <Slider label={t.angle} min={-45} max={45} step={0.5} value={[turn.angle]} getAriaValueText={(value) => `${value}°`} onValueChange={([angle]) => setTurn({ ...turn, angle: angle! })} />
        </>
      )}
    />
  );
}
