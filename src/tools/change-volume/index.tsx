import { KeyValueList } from "uireload/components/key-value-list";
import { Text } from "uireload/components/text";
import { ChoiceList, ChoiceRadios, choicesOf } from "../../components/fields";
import { useMade } from "../../components/hooks";
import { NumberSlider, useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import type { AudioOp, Levels } from "../../engines/audio/types";
import { workKey, type WorkFile } from "../../lib/workFiles";
import { TOOL } from "../../text/tools";
import { findLevels, planKey, type SoundPlan } from "../../workers/sound";
import type { ToolProps } from "../registry";

const t = TOOL.changeVolume;
type Target = keyof typeof t.targets;
const DEFAULTS: { mode: keyof typeof t.modes; db: number; target: Target; own: number } = { mode: "gain", db: 0, target: "-14", own: -18 };

export default function ChangeVolume({ tool }: ToolProps) {
  const { value: { mode, db, target, own }, set, reset } = useEffects(DEFAULTS);
  const lufs = target === "own" ? own : Number(target);
  const ops: AudioOp[] = mode === "level" ? [{ type: "level", lufs }] : mode === "peak" ? [{ type: "peak", db: -1 }] : db ? [{ type: "gain", db }] : [];
  /** Whether the peaks would go over the top without being held down. */
  const held = ({ loudness, peak }: Levels) => loudness !== null && peak !== null && (mode === "gain" ? peak + db > -0.1 : mode === "level" && peak + lufs - loudness > -1);
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix={{ gain: "volume", level: "normalized", peak: "loud" }[mode]} settings={ops} reset={reset} ops={() => ops}
      options={({ active }) => (
        <>
          <ChoiceRadios label={t.mode} value={mode} options={choicesOf(t.modes)} onChange={(next) => set({ mode: next })} />
          {mode === "gain" && <NumberSlider label={t.db} min={-30} max={30} step={0.5} unit="dB" value={db} onChange={(next) => set({ db: next })} />}
          {mode === "level" && <ChoiceList label={t.loudness} value={target} onChange={(next) => set({ target: next })} options={(["-14", "-16", "-23", "own"] as const).map((value) => ({ value, label: t.targets[value] }))} />}
          {mode === "level" && target === "own" && <NumberSlider label={t.lufs} min={-40} max={-6} step={0.5} unit="LUFS" value={own} onChange={(next) => set({ own: next })} />}
          {mode === "peak" && <Text size="sm" tone="muted">{t.peakHelp}</Text>}
          <NowAndAfter key={workKey(active.work)} work={active.work} ops={ops} held={held} />
        </>
      )} />
  );
}

/** How loud it is, and how loud it will be. */
function NowAndAfter({ work, ops, held }: { work: WorkFile; ops: AudioOp[]; held(now: Levels): boolean }) {
  const plan: SoundPlan = { from: "one", work, ops };
  const { made: now } = useMade((signal) => findLevels({ from: "one", work, ops: [] }, { signal }), "");
  const { made: then, busy } = useMade((signal) => findLevels(plan, { signal }), planKey(plan));
  const words = (levels: Levels | null, name: keyof Levels, unit: string) => (!levels ? "…" : levels[name] === null ? t.silent : `${levels[name].toFixed(1)} ${unit}`);
  const line = (label: string, name: keyof Levels, unit: string) => ({ id: name, label, value: ops.length ? `${words(now, name, unit)} → ${words(busy ? null : then, name, unit)}` : words(now, name, unit) });
  return (
    <div className="levels" aria-live="polite">
      <KeyValueList size="sm" items={[line(t.level, "loudness", "LUFS"), line(t.highest, "peak", "dB")]} />
      {now && held(now) && <Text size="sm" tone="warning">{t.held}</Text>}
    </div>
  );
}
