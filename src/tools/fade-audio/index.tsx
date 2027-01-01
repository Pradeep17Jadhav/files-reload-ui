import { FadeFields, useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import type { Fades } from "../../engines/audio/types";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const DEFAULTS: Fades = { in: 3, out: 3, shape: "smooth" };

export default function FadeAudio({ tool }: ToolProps) {
  const { value: fades, set, reset } = useEffects(DEFAULTS);
  return (
    <SoundTool tool={tool} runLabel={TOOL.fadeAudio.run} suffix="faded" settings={fades} reset={reset}
      ops={() => (fades.in || fades.out ? [{ type: "fade", ...fades }] : [])}
      player={() => ({ fades, faded: true })}
      options={() => <FadeFields value={fades} set={set} quick />} />
  );
}
