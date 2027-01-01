import { useState } from "react";
import { NumberField } from "uireload/components/number-field";
import { Text } from "uireload/components/text";
import { useSettings } from "../../components/hooks";
import { ImageTool, type Version } from "../../components/image/ImageTool";
import { PictureCropper } from "../../components/image/PictureCropper";
import { Pair } from "../../components/layout";
import { ShapePicker } from "../../components/ShapePicker";
import { Shortcuts } from "../../components/Shortcuts";
import type { ImageEntry } from "../../components/workspace/entries";
import { areaInPixels, fitRatio, FULL } from "../../lib/geometry";
import { padNumber } from "../../lib/names";
import { ratioOf } from "../../lib/shapes";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.splitImage;
const GRIDS = ["3x3", "3x2", "3x1", "2x2", "1x2", "1x3"].map((grid) => ({ value: grid, label: grid.replace("x", " × ") }));
const MOST = 20;

/** Where the pieces begin and end, in whole pixels, so that none is lost between them. */
const cuts = (length: number, count: number): number[] => Array.from({ length: count + 1 }, (_, i) => Math.round((i * length) / count));

export default function SplitImage({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, { columns: 3, rows: 3, shape: "free" });
  const [area, setArea] = useState(FULL);
  const { columns, rows, shape } = settings;
  const ratioFor = (piece: string, grid = settings): number | null => (piece === "free" ? null : (ratioOf(piece, FULL)! * grid.columns) / grid.rows);
  const cropped = ({ image }: ImageEntry) => areaInPixels(area, image);
  const versions = (entry: ImageEntry): Version[] => {
    const { width, height } = cropped(entry);
    const [xs, ys] = [cuts(width, columns), cuts(height, rows)];
    return Array.from({ length: columns * rows }, (_, i) => {
      const [x, y] = [xs[i % columns]!, ys[Math.floor(i / columns)]!];
      return {
        suffix: padNumber(i + 1, columns * rows),
        ops: [{ type: "crop", x, y, width: xs[(i % columns) + 1]! - x, height: ys[Math.floor(i / columns) + 1]! - y, circle: false }],
      };
    });
  };
  /** Another grid or shape moves the area, so that every piece keeps its shape. */
  const change = (patch: Partial<typeof settings>, { image }: ImageEntry) => {
    const next = { ...settings, ...patch };
    set(patch);
    const ratio = ratioFor(next.shape, next);
    setArea(ratio ? fitRatio(FULL, ratio, image.width / image.height) : FULL);
  };
  return (
    <ImageTool
      tool={tool}
      runLabel={t.run(columns * rows)}
      suffix=""
      preview="none"
      settings={[settings, area]}
      ops={(entry) => [{ type: "crop", ...cropped(entry), circle: false }]}
      versions={versions}
      blocked={({ active }) => { const { width, height } = cropped(active); return width < columns || height < rows ? t.tooSmall : null; }}
      stage={({ active }) => (
        <PictureCropper entry={active} area={area} onChange={setArea} ratio={ratioFor(shape)}>
          {Array.from({ length: columns - 1 }, (_, i) => <span key={`c${i}`} className="cut-line" style={{ left: `${((i + 1) / columns) * 100}%`, width: 0, height: "100%" }} />)}
          {Array.from({ length: rows - 1 }, (_, i) => <span key={`r${i}`} className="cut-line" style={{ top: `${((i + 1) / rows) * 100}%`, height: 0, width: "100%" }} />)}
        </PictureCropper>
      )}
      options={({ active }) => (
        <>
          <Shortcuts label={t.grids} options={GRIDS} selected={[`${columns}x${rows}`]}
            onPress={(grid) => { const [c, r] = grid.split("x").map(Number); change({ columns: c!, rows: r! }, active); }} />
          <Pair>
            <NumberField fullWidth size="sm" label={t.columns} min={1} max={MOST} value={columns} onValueChange={(next) => next && change({ columns: next }, active)} />
            <NumberField fullWidth size="sm" label={t.rows} min={1} max={MOST} value={rows} onValueChange={(next) => next && change({ rows: next }, active)} />
          </Pair>
          <ShapePicker label={t.shape} value={shape} first={["free"]} onChange={(next) => change({ shape: next }, active)} />
          <Text size="sm" tone="muted">{t.hint}</Text>
        </>
      )}
    />
  );
}
