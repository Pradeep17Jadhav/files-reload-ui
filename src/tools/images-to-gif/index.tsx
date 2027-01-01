import { useEffect, useState } from "react";
import { Button } from "uireload/components/button";
import { Switch } from "uireload/components/switch";
import { Text } from "uireload/components/text";
import PauseOutlined from "uireload/icons/PauseOutlined";
import PlayOutlined from "uireload/icons/PlayOutlined";
import { ChoiceList, ChoiceRadios, ColorField, SliderField } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { Composed } from "../../components/image/Composed";
import { ShapePicker } from "../../components/ShapePicker";
import { StageFigure } from "../../components/Stage";
import { joinedName, type ImageEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import type { Composition } from "../../engines/image/compose";
import { containPlace, coverPart, frameOrder } from "../../lib/arrange";
import { FULL, scaledSize, type Size } from "../../lib/geometry";
import { ratioOf } from "../../lib/shapes";
import { originOf } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { runAnimation } from "../../workers/clients";
import type { ToolProps } from "../registry";

const t = TOOL.gif;
const SIDES = [320, 480, 640, 800, 1080].map((side) => ({ value: side, label: `${side} px` }));
const DEFAULTS = { delay: 0.5, loop: true, both: false, side: 640, shape: "original", color: "#ffffff" };

export default function ImagesToGif({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  /** Not remembered, since it cuts something off. */
  const [cover, setCover] = useState(false);
  const { delay, loop, both, side, shape, color } = settings;
  /** All frames have the size of the first. */
  const sizeOf = (first: Size): Size => {
    const ratio = ratioOf(shape, first)!;
    return scaledSize({ width: Math.min(1, ratio), height: Math.min(1, 1 / ratio) }, side);
  };
  const frameOf = (picture: Size, size: Size, source: number): Composition => ({
    ...size, color, items: [cover
      ? { source, at: { x: 0, y: 0, ...size }, from: coverPart(picture, size), radius: 0 }
      : { source, at: containPlace(picture, size), from: FULL, radius: 0 }],
  });
  const frames = (entries: readonly ImageEntry[]) => entries.map(({ image }, i) => frameOf(image, sizeOf(entries[0]!.image), i));
  return (
    <Workspace<ImageEntry>
      tool={tool}
      runLabel={t.run}
      reorder
      minFiles={2}
      settings={[settings, cover]}
      stage={({ ready }) => <Player entries={ready} frames={frames(ready)} order={frameOrder(ready.length, both)} delay={delay} />}
      options={() => (
        <>
          <Text size="sm" tone="muted">{t.hint}</Text>
          <SliderField label={t.delay} min={0.05} max={5} step={0.05} value={delay} onChange={(next) => set({ delay: next })} />
          <ChoiceRadios look="row" label={t.order} value={both ? "both" : "forward"} onChange={(next) => set({ both: next === "both" })} options={[{ value: "forward", label: t.forward }, { value: "both", label: t.both }]} />
          <Switch label={t.loop} checked={loop} onCheckedChange={(next) => set({ loop: next })} />
          <ChoiceList label={t.side} value={side} options={SIDES} onChange={(next) => set({ side: next })} />
          <ShapePicker value={shape} first={["original"]} onChange={(next) => set({ shape: next })} />
          <ChoiceRadios look="row" label={t.fit} value={cover ? "cover" : "contain"} onChange={(next) => setCover(next === "cover")} options={[{ value: "contain", label: t.contain }, { value: "cover", label: t.cover }]} />
          {!cover && <ColorField label={T.output.color} value={color} onChange={(next) => set({ color: next })} />}
        </>
      )}
      all={async (entries, run) => {
        const blob = await runAnimation(entries.map(({ work }) => originOf(work)), {
          frames: frames(entries), order: frameOrder(entries.length, both), delay: Math.round(delay * 1000), repeat: loop ? 0 : -1,
        }, run);
        return [{ name: `${joinedName(entries, t.name)}.gif`, blob, kind: "gif" }];
      }}
    />
  );
}

interface PlayerProps {
  entries: readonly ImageEntry[];
  frames: readonly Composition[];
  order: readonly number[];
  /** Seconds for each frame. */
  delay: number;
}

/** Shows the frames one after the other. It begins still for people who do not want things to move. */
function Player({ entries, frames, order, delay }: PlayerProps) {
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setAt((now) => now + 1), delay * 1000);
    return () => clearInterval(timer);
  }, [playing, delay]);
  const now = order[at % order.length]!;
  return (
    <StageFigure caption={(
      <>
        <Button size="sm" startIcon={playing ? <PauseOutlined /> : <PlayOutlined />} onClick={() => setPlaying(!playing)}>{playing ? t.pause : t.play}</Button>
        <span className="quick-size">{now + 1} / {entries.length} · {T.compose.size(frames[0]!.width, frames[0]!.height)}</span>
      </>
    )}>
      <Composed entries={entries} composition={frames[now]!} />
    </StageFigure>
  );
}
