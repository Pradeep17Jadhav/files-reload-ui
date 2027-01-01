import { ChoiceList } from "../../components/fields";
import { useSettings } from "../../components/hooks";
import { MoreOptions } from "../../components/MoreOptions";
import { isLossless, useSoundOutput } from "../../components/audio/output";
import { SoundTool } from "../../components/audio/SoundTool";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.convertAudio;
const RATES = [96000, 48000, 44100, 32000, 22050, 16000];
/** 0 leaves it as it is. */
const DEFAULTS = { rate: 0, channels: 0, bits: 0 };

export default function ConvertAudio({ tool }: ToolProps) {
  const [{ rate, channels, bits }, set] = useSettings(tool.id, DEFAULTS);
  const format = useSoundOutput(tool.id, { mustChoose: true });
  const changed = rate > 0 || channels > 0 || bits > 0;
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="" settings={[rate, channels, bits]} format={format} free compareSize
      channels={({ sound }) => (channels || sound.channels) as 1 | 2}
      adjust={(output) => ({ ...output, ...(rate ? { rate } : {}), ...(channels ? { channels: channels as 1 | 2 } : {}), ...(bits ? { bits: bits as 16 | 24 } : {}) })}
      reset={{ changed, run: () => set(DEFAULTS) }}
      options={({ ready }) => (
        <>
          {format.field({ files: ready, channels: channels || undefined })}
          <MoreOptions more={t.more} less={t.less} inUse={changed}>
            <ChoiceList label={t.rate} value={rate} onChange={(next) => set({ rate: next })} options={[{ value: 0, label: t.same }, ...RATES.map((value) => ({ value, label: t.hertz(value) }))]} />
            <ChoiceList label={t.channels} value={channels} onChange={(next) => set({ channels: next })} options={[{ value: 0, label: t.same }, { value: 1, label: t.sides[1] }, { value: 2, label: t.sides[2] }]} />
            {ready.some(({ work }) => isLossless(format.of(work.kind))) && <ChoiceList label={t.bits} value={bits} onChange={(next) => set({ bits: next })} options={[{ value: 0, label: t.same }, ...[16, 24].map((value) => ({ value, label: t.depth(value) }))]} />}
          </MoreOptions>
        </>
      )}
      fixedFormat />
  );
}
