import { useState } from "react";
import { Button } from "uireload/components/button";
import { Switch } from "uireload/components/switch";
import { ChoiceButtons } from "../../components/fields";
import { useFileState } from "../../components/hooks";
import { Shortcuts } from "../../components/Shortcuts";
import { FadeFields, SpanFields, useEffects } from "../../components/audio/fields";
import { fairKbits, useM4a, useSoundOutput } from "../../components/audio/output";
import { SoundTool } from "../../components/audio/SoundTool";
import { useSpans } from "../../components/audio/useSpans";
import { isWhole, lengthOfAll, merged, SHORTEST, sizeOf } from "../../engines/audio/spans";
import type { SoundEntry } from "../../components/workspace/entries";
import type { AudioOp, Fades, Span } from "../../engines/audio/types";
import { T } from "../../text/en";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.trimAudio;
const LENGTHS = [15, 30, 60];
/** In seconds. An iPhone takes no longer ones. */
const RINGTONE = 30;
/** M4A is made of packets, which make a sound up to two of them longer. */
const PACKETS = 0.05;
const NO_FADES: Fades = { in: 0, out: 0, shape: "smooth" };

/** None of its choices are remembered, since each of them can take something away from the next song. */
export default function TrimAudio({ tool }: ToolProps) {
  const spans = useSpans();
  const cuts = useFileState<{ spans: Span[]; active: number }>(() => ({ spans: [], active: 0 }));
  const [mode, setMode] = useState<"keep" | "cut">("keep");
  const fades = useEffects(NO_FADES);
  const [snap, setSnap] = useState(false);
  const [asked, setRingtone] = useState(false);
  const m4a = useM4a();
  const format = useSoundOutput(tool.id);
  const cutting = mode === "cut";
  const ringtone = asked && m4a && !cutting;
  const longest = ringtone ? RINGTONE : undefined;
  const spanOf = (entry: SoundEntry): Span => { const span = spans.of(entry); return longest && sizeOf(span) > longest ? { start: span.start, end: span.start + longest } : span; };
  const fading = fades.value.in > 0 || fades.value.out > 0;
  const opsFor = (entry: SoundEntry): AudioOp[] => {
    const { start, end } = spanOf(entry);
    const span = { start, end: ringtone ? Math.min(end, start + RINGTONE - PACKETS) : end };
    const { spans: gone } = cuts.of(entry);
    return [
      ...(cutting ? (gone.length ? [{ type: "remove" as const, spans: gone }] : []) : isWhole(span, entry.sound.seconds) ? [] : [{ type: "trim" as const, ...span }]),
      ...(fading ? [{ type: "fade" as const, ...fades.value }] : []),
    ];
  };
  return (
    <SoundTool tool={tool} runLabel={ringtone ? t.runRingtone : cutting ? t.runCut : t.run} suffix={ringtone ? "ringtone" : cutting ? "cut" : "trimmed"}
      settings={[spans.all, cuts.all, mode, fades.value, ringtone]} ops={opsFor} heard={() => []} format={format}
      free={ringtone} fixedFormat={ringtone} extension={ringtone ? "m4r" : undefined}
      adjust={(output, entry) => (ringtone ? { format: "m4a", bitrate: fairKbits(entry, "m4a") } : output)}
      reset={{ changed: fades.reset.changed || cutting || asked || snap || spans.touched || cuts.touched, run: () => { spans.clear(); cuts.clear(); fades.reset.run(); setMode("keep"); setSnap(false); setRingtone(false); } }}
      blocked={({ ready }) => (!cutting ? null
        : ready.some((entry) => lengthOfAll(cuts.of(entry).spans) > entry.sound.seconds - SHORTEST) ? t.nothingLeft
        : ready.every((entry) => !cuts.of(entry).spans.length) && !fading ? t.cutHint : null)}
      player={({ active }) => ({
        fades: fades.value,
        select: {
          look: mode, snap, longest, ...(cutting ? cuts.of(active) : { spans: [spanOf(active)], active: 0 }),
          onChange: (next, chosen) => (cutting ? cuts.set(active, { spans: next, active: chosen }) : spans.set(active, next[0]!)),
        },
      })}
      options={({ active }) => {
        const { seconds } = active.sound;
        const gone = cuts.of(active);
        const span = cutting ? gone.spans[gone.active] : spanOf(active);
        const put = (next: Span) => {
          if (!cutting) return spans.set(active, next);
          const all = merged(gone.spans.map((each, i) => (i === gone.active ? next : each)));
          cuts.set(active, { spans: all, active: all.findIndex(({ start, end }) => next.start >= start && next.start <= end) });
        };
        return (
          <>
            <ChoiceButtons label={t.mode} value={mode} options={[{ value: "keep", label: t.keep }, { value: "cut", label: t.cut }]}
              onChange={(next) => {
                // A part that was chosen before this was pressed is the one that is meant.
                if (next === "cut" && !gone.spans.length && !isWhole(spanOf(active), seconds)) cuts.set(active, { spans: [spanOf(active)], active: 0 });
                setMode(next);
              }} />
            {span && <SpanFields key={`${active.work.id} ${mode}`} span={span} length={seconds} longest={longest} onChange={put} />}
            {cutting
              ? gone.spans.length > 0 && <Button size="sm" disabled={!span} onClick={() => cuts.set(active, { spans: gone.spans.filter((_, i) => i !== gone.active), active: Math.max(0, gone.active - 1) })}>{t.undoCut}</Button>
              : <Shortcuts label={t.length} selected={LENGTHS.filter((value) => Math.abs(sizeOf(span!) - value) < 0.01)} options={LENGTHS.filter((value) => value <= (longest ?? Infinity)).map((value) => ({ value, label: `${value} s` }))}
                  onPress={(value) => put({ start: Math.max(0, Math.min(span!.start, seconds - value)), end: Math.min(seconds, span!.start + value) })} />}
            <Switch label={t.snap} checked={snap} onCheckedChange={setSnap} />
            <FadeFields value={fades.value} set={fades.set} max={10} />
            {!cutting && <Switch label={t.ringtone} checked={ringtone} disabled={!m4a} {...(m4a ? {} : { helperText: T.sound.noM4a })} onCheckedChange={setRingtone} />}
          </>
        );
      }} />
  );
}
