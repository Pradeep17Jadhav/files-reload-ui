import { useEffect, useState } from "react";
import { Button } from "uireload/components/button";
import { Dialog, DialogActions, DialogContent, DialogTitle } from "uireload/components/dialog";
import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { Toolbar } from "uireload/components/toolbar";
import Redo from "uireload/icons/Redo";
import SwapHoriz from "uireload/icons/SwapHoriz";
import SwapVert from "uireload/icons/SwapVert";
import Undo from "uireload/icons/Undo";
import { sizeAfter } from "../../engines/image/size";
import type { Op } from "../../engines/image/types";
import { areaInPixels, fitRatio, FULL, turnArea, type Size } from "../../lib/geometry";
import { turnedPicture } from "../../lib/pictures";
import { findPreset, presetChoices } from "../../lib/presets";
import { ratioOf } from "../../lib/shapes";
import { T } from "../../text/en";
import { Cropper } from "../Cropper";
import { ChoiceList } from "../fields";
import { useBlobUrl } from "../hooks";
import { Pair } from "../layout";
import { ShapePicker } from "../ShapePicker";
import type { ImageEntry } from "../workspace/entries";

const t = T.quick;

export interface Turn {
  quarters: number;
  flipX: boolean;
  flipY: boolean;
}
const STILL: Turn = { quarters: 0, flipX: false, flipY: false };
const SIZES = [{ value: "same", label: t.same }, { value: "own", label: t.own }, ...presetChoices("social", "screen")];

const turnOps = (turn: Turn): Op[] => (turn.quarters || turn.flipX || turn.flipY ? [{ type: "rotate", angle: 0, ...turn }] : []);

interface Props {
  entry: ImageEntry;
  /** Every picture that the same can be done to. */
  all: readonly ImageEntry[];
  onApply(edits: { entry: ImageEntry; ops: Op[] }[]): void;
  /** Takes back all quick edits of the picture. Left out where there are none. */
  onReset?: (() => void) | undefined;
  onClose(): void;
}

/** Turning, flipping, cropping and resizing inside of any tool. The edits are done on the original pixels. */
export default function QuickEdit({ entry, all, onApply, onReset, onClose }: Props) {
  const { image, work } = entry;
  const [turn, setTurn] = useState(STILL);
  const [area, setArea] = useState(FULL);
  const [shape, setShape] = useState("free");
  const [size, setSize] = useState<{ choice: string; width: number | null }>({ choice: "same", width: null });
  const [everywhere, setEverywhere] = useState(false);
  const src = useTurned(image.preview, turn);

  const seen = sizeAfter(image, turnOps(turn));
  const preset = findPreset(size.choice);
  const ratioFor = (whole: Size) => (preset ? preset.width / preset.height : ratioOf(shape, whole));
  const ratio = ratioFor(seen);
  const cropped = areaInPixels(area, seen);

  const opsFor = (picture: ImageEntry): Op[] => {
    const turned = sizeAfter(picture.image, turnOps(turn));
    const wanted = ratioFor(turned);
    const part = areaInPixels(wanted && picture !== entry ? fitRatio(area, wanted, turned.width / turned.height) : area, turned);
    const whole = part.width === turned.width && part.height === turned.height;
    return [
      ...turnOps(turn),
      ...(whole ? [] : [{ type: "crop", ...part, circle: false } as const]),
      ...(preset ? [{ type: "resize", unit: "px", width: preset.width, height: preset.height, fit: "exact", enlarge: true } as const]
        : size.choice === "own" && size.width ? [{ type: "resize", unit: "px", width: size.width, height: null, fit: "inside", enlarge: true } as const] : []),
    ];
  };
  const result = sizeAfter(image, opsFor(entry));
  const changed = opsFor(entry).length > 0;

  const right = () => {
    setTurn((now) => ({ ...now, quarters: (now.quarters + 1) % 4 }));
    setArea(turnArea);
  };
  /** Mirrors what is seen, whichever way it is turned. */
  const flip = (sideways: boolean) => {
    setTurn((now) => (sideways === (now.quarters % 2 === 0) ? { ...now, flipX: !now.flipX } : { ...now, flipY: !now.flipY }));
    setArea((now) => (sideways ? { ...now, x: 1 - now.x - now.width } : { ...now, y: 1 - now.y - now.height }));
  };
  const act = (id: string) => {
    if (id === "right") right();
    else if (id === "left") for (let i = 0; i < 3; i++) right();
    else flip(id === "flipX");
  };
  const fit = (next: number | null) => { if (next) setArea(fitRatio(area, next, seen.width / seen.height)); };
  const pickSize = (choice: string) => {
    setSize({ choice, width: choice === "own" ? cropped.width : null });
    const next = findPreset(choice);
    if (next) fit(next.width / next.height);
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }} maxWidth="lg" fullWidth fullScreenBelow="md" className="quick-edit">
      <DialogTitle>{t.title(work.name)}</DialogTitle>
      <DialogContent>
        <div className="quick-body">
          <Cropper src={src} imageRatio={seen.width / seen.height} area={area} onChange={setArea} ratio={ratio} />
          <div className="options">
            <Toolbar label={t.turn} frame="outline" collapse={false} onAction={act} items={[
              { id: "left", label: t.left, icon: <Undo /> }, { id: "right", label: t.right, icon: <Redo /> },
              { id: "flipX", label: t.flipX, icon: <SwapHoriz /> }, { id: "flipY", label: t.flipY, icon: <SwapVert /> },
            ]} />
            <ShapePicker value={preset ? "" : shape} first={["free", "original"]} onChange={(next) => {
              setShape(next);
              if (preset) setSize({ choice: "same", width: null });
              fit(ratioOf(next, seen));
            }} />
            <ChoiceList label={t.size} value={size.choice} options={SIZES} onChange={pickSize} />
            {size.choice === "own" && (
              <Pair>
                <NumberField fullWidth size="sm" label={T.crop.width} min={1} max={32767} endAdornment="px" value={size.width}
                  onValueChange={(width) => width && setSize({ choice: "own", width })} />
                <NumberField fullWidth size="sm" label={T.crop.height} min={1} max={32767} endAdornment="px" value={size.width && Math.max(1, Math.round((size.width * cropped.height) / cropped.width))}
                  onValueChange={(height) => height && setSize({ choice: "own", width: Math.max(1, Math.round((height * cropped.width) / cropped.height)) })} />
              </Pair>
            )}
            <p className="quick-size">{t.result(image.width, image.height, result.width, result.height)}</p>
            {all.length > 1 && <Switch label={t.all(all.length)} checked={everywhere} onCheckedChange={setEverywhere} />}
          </div>
        </div>
      </DialogContent>
      <DialogActions>
        {onReset && <Button onClick={onReset}>{t.reset}</Button>}
        <Button onClick={onClose}>{T.run.cancel}</Button>
        <Button variant="solid" tone="primary" disabled={!changed} onClick={() => onApply((everywhere ? all : [entry]).map((picture) => ({ entry: picture, ops: opsFor(picture) })))}>{t.apply}</Button>
      </DialogActions>
    </Dialog>
  );
}

/** The address of the picture after a turn. The one before stays until the new one is drawn. */
function useTurned(picture: Blob, turn: Turn): string | undefined {
  const [shown, setShown] = useState(picture);
  useEffect(() => {
    let gone = false;
    void turnedPicture(picture, turn).then((next) => { if (!gone) setShown(next); });
    return () => { gone = true; };
  }, [picture, turn]);
  return useBlobUrl(shown);
}
