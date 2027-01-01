import { NumberField } from "uireload/components/number-field";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons, ChoiceRadios, choicesOf, ColorField } from "../../components/fields";
import { useMade, useSettings } from "../../components/hooks";
import { Pair } from "../../components/layout";
import { PictureView } from "../../components/image/Preview";
import { StageNote } from "../../components/Stage";
import { Shortcuts } from "../../components/Shortcuts";
import { NumberSlider, ResetButton } from "../../components/audio/fields";
import { SoundStage } from "../../components/audio/SoundStage";
import { useForgetSounds } from "../../components/audio/SoundTool";
import { useSpans } from "../../components/audio/useSpans";
import type { SoundEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { keyOf } from "../../lib/keyOf";
import { outName } from "../../lib/names";
import { drawSvg } from "../../lib/svg";
import { workKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import { openSound } from "../../workers/sound";
import type { ToolProps } from "../registry";
import { drawWave, hasBars, type WaveLook } from "./draw";

const t = TOOL.waveform;
/** In pixels. */
const SIZES = { banner: [1920, 480], wide: [1920, 1080], square: [1080, 1080], story: [1080, 1920] } as const;
type Size = keyof typeof SIZES;
const DEFAULTS: WaveLook & { format: "png" | "svg"; clear: boolean; gradient: boolean } = {
  width: 1920, height: 480, style: "round", color: "#b80f6e", second: "#5b2ce0", gradient: false, bar: 6, gap: 4, background: "#ffffff", clear: true, format: "png",
};

export default function WaveformPicture({ tool }: ToolProps) {
  const [settings, set] = useSettings(tool.id, DEFAULTS);
  const { format, clear, gradient, ...look } = settings;
  /** The part of each song to draw. */
  const spans = useSpans();
  useForgetSounds();
  const draw = async (entry: SoundEntry): Promise<Blob> => {
    const svg = new Blob([drawWave(await openSound(entry.work), { ...look, second: gradient ? look.second : null, background: clear ? null : look.background }, spans.partOf(entry))], { type: "image/svg+xml" });
    if (format === "svg") return svg;
    const picture = await drawSvg(svg, look.width);
    const canvas = new OffscreenCanvas(picture.width, picture.height);
    canvas.getContext("2d")!.drawImage(picture, 0, 0);
    picture.close();
    return canvas.convertToBlob({ type: "image/png" });
  };
  return (
    <Workspace<SoundEntry>
      tool={tool}
      runLabel={t.run}
      settings={[settings, spans.all]}
      stage={({ active }) => (
        <div className="drawn-wave">
          <Drawn name={active.work.name} drawKey={keyOf([workKey(active.work), settings, spans.of(active)])} draw={() => draw(active)} />
          <SoundStage key={workKey(active.work)} name={active.work.name} plan={{ from: "one", work: active.work, ops: [] }} select={spans.selectIn(active)} />
        </div>
      )}
      options={() => (
        <>
          <ChoiceRadios look="row" label={t.style} value={look.style} options={choicesOf(t.styles)} onChange={(style) => set({ style })} />
          {(hasBars(look)) && (
            <>
              <NumberSlider label={t.bar} min={1} max={60} unit="px" value={look.bar} onChange={(bar) => set({ bar })} />
              <NumberSlider label={t.gap} min={0} max={60} unit="px" value={look.gap} onChange={(gap) => set({ gap })} />
            </>
          )}
          <ColorField value={look.color} onChange={(color) => set({ color })} />
          <Switch label={t.gradient} checked={gradient} onCheckedChange={(next) => set({ gradient: next })} />
          {gradient && <ColorField label={t.second} value={look.second!} onChange={(second) => set({ second })} />}
          <Switch label={t.clear} checked={clear} onCheckedChange={(next) => set({ clear: next })} />
          {!clear && <ColorField label={T.output.background} value={look.background!} onChange={(background) => set({ background })} />}
          <Shortcuts<Size> label={t.sizes} selected={(Object.keys(SIZES) as Size[]).filter((name) => SIZES[name][0] === look.width && SIZES[name][1] === look.height)}
            options={choicesOf(t.presets)} onPress={(name) => set({ width: SIZES[name][0], height: SIZES[name][1] })} />
          <Pair>
            <NumberField fullWidth controls="none" label={t.width} min={100} max={8000} step={10} value={look.width} onValueChange={(width) => width && set({ width: Math.round(width) })} />
            <NumberField fullWidth controls="none" label={t.height} min={50} max={8000} step={10} value={look.height} onValueChange={(height) => height && set({ height: Math.round(height) })} />
          </Pair>
          <ChoiceButtons label={T.output.format} value={format} options={[{ value: "png", label: "PNG" }, { value: "svg", label: "SVG" }]} onChange={(next) => set({ format: next })} />
          <ResetButton changed={keyOf(settings) !== keyOf(DEFAULTS) || spans.touched} run={() => { set(DEFAULTS); spans.clear(); }} />
        </>
      )}
      each={async (entry) => [{ name: outName(entry.work.name, "waveform", format), blob: await draw(entry), kind: format }]}
    />
  );
}

function Drawn({ name, drawKey, draw }: { name: string; drawKey: string; draw(): Promise<Blob> }) {
  const { made, failed } = useMade(draw, drawKey);
  if (made) return <PictureView blob={made} name={name} />;
  return <StageNote busy={!failed} title={failed ? T.preview.failed : T.preview.making} />;
}
