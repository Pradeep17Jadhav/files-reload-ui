import { useRef, useState } from "react";
import { Button } from "uireload/components/button";
import { NumberField } from "uireload/components/number-field";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import CutOutlined from "uireload/icons/CutOutlined";
import { ChoiceList, choicesOf } from "../../components/fields";
import { useDebounced, useFileState } from "../../components/hooks";
import { NumberSlider, ResetButton } from "../../components/audio/fields";
import { useSoundOutput } from "../../components/audio/output";
import type { PlayerView } from "../../components/audio/SoundPlayer";
import { SoundStage } from "../../components/audio/SoundStage";
import { soundOut, useForgetSounds } from "../../components/audio/SoundTool";
import { SHORTEST } from "../../engines/audio/spans";
import { Task } from "../../components/Task";
import type { OutFile, SoundEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { limited } from "../../lib/limited";
import { baseName, padNumber } from "../../lib/names";
import { workKey } from "../../lib/workFiles";
import { TOOL } from "../../text/tools";
import { findSilences, saveSound, type SoundPlan } from "../../workers/sound";
import type { ToolProps } from "../registry";
import { Parts, type Part } from "./Parts";

const t = TOOL.splitAudio;
type Mode = keyof typeof t.modes;
/** More files than anyone wants. */
const MANY = 500;
const QUIET = { threshold: -40, least: 1 };

/** A part is known by where it begins, so that its name stays with it when others come and go. */
const idOf = (start: number): string => start.toFixed(2);
/** What people chose for some parts of a file. */
interface Chosen {
  names: Readonly<Record<string, string>>;
  off: readonly string[];
}
/** Parts of a length that suits the sound, in minutes. */
const fitting = (seconds: number): number => (seconds > 3600 ? 10 : seconds > 900 ? 5 : seconds > 120 ? 1 : seconds > 60 ? 0.5 : 0.1);
/** What no system allows in the name of a file. */
const asFileName = (name: string): string => name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim();

export default function SplitAudio({ tool }: ToolProps) {
  const [mode, setMode] = useState<Mode>("marks");
  const marks = useFileState<number[]>(() => []);
  const past = useFileState<number[][]>(() => []);
  const chosen = useFileState<Chosen>(() => ({ names: {}, off: [] }));
  const [parts, setParts] = useState(2);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [quiet, setQuiet] = useState(QUIET);
  /** The middle of each silence, and what it was looked for with. */
  const found = useFileState<{ key: string; places: number[] } | null>(() => null);
  const changedAt = useRef(0);
  const format = useSoundOutput(tool.id);
  useForgetSounds();
  const quietKey = `${quiet.threshold} ${quiet.least}`;
  /** Each search ends the one before, so it waits until the slider rests. */
  const settled = useDebounced(quietKey, 200) === quietKey;
  const minutesOf = (entry: SoundEntry) => minutes ?? fitting(entry.sound.seconds);
  const placesIn = (entry: SoundEntry): number[] | null => {
    const { seconds } = entry.sound;
    if (mode === "marks") return marks.of(entry);
    if (mode === "silence") { const silences = found.of(entry); return silences?.key === quietKey ? silences.places : null; }
    const size = mode === "parts" ? seconds / parts : minutesOf(entry) * 60;
    return Array.from({ length: Math.min(MANY, Math.ceil(seconds / size - 1e-6) - 1) }, (_, i) => (i + 1) * size);
  };
  const partsOf = (entry: SoundEntry): Part[] => {
    const edges = [0, ...[...placesIn(entry) ?? []].sort((a, b) => a - b), entry.sound.seconds];
    const { names, off } = chosen.of(entry);
    const count = edges.length - 1;
    return edges.slice(1).map((end, i) => {
      const start = edges[i]!;
      const id = idOf(start);
      return { start, end, name: names[id] ?? "", usual: `${baseName(entry.work.name)}-part-${padNumber(i + 1, count)}`, saved: !off.includes(id) };
    });
  };
  /** Marks that were found by a rule become one's own as soon as one of them is changed. */
  const change = (entry: SoundEntry, next: number[]) => {
    const before = placesIn(entry) ?? [];
    // One undo takes back a whole drag.
    const now = Date.now();
    if (next.length !== before.length || now - changedAt.current > 600) past.set(entry, (all) => [...all.slice(-50), before]);
    changedAt.current = now;
    if (next.length === before.length) {
      const moved = before.findIndex((mark, i) => mark !== next[i]);
      if (moved >= 0) {
        const [from, to] = [idOf(before[moved]!), idOf(next[moved]!)];
        chosen.set(entry, ({ names, off }) => ({ names: Object.fromEntries(Object.entries(names).map(([id, name]) => [id === from ? to : id, name])), off: off.map((id) => (id === from ? to : id)) }));
      }
    }
    marks.set(entry, next);
    setMode("marks");
  };
  const list = (entry: SoundEntry, { alone, playing, playPart, toggle }: PlayerView) => {
    const all = partsOf(entry);
    if (all.length < 2) return null;
    const current = playing && alone ? all.findIndex(({ start, end }) => start === alone.start && end === alone.end) : -1;
    return (
      <Parts parts={all} playing={current}
        onPlay={(i) => (i === current ? toggle() : playPart({ start: all[i]!.start, end: all[i]!.end }))}
        onJoin={(i) => change(entry, (placesIn(entry) ?? []).filter((mark) => mark !== all[i]!.end))}
        onChange={(i, { name, saved }) => chosen.set(entry, (now) => {
          const id = idOf(all[i]!.start);
          return { names: name === undefined ? now.names : { ...now.names, [id]: name }, off: saved === undefined ? now.off : saved ? now.off.filter((each) => each !== id) : [...now.off, id] };
        })} />
    );
  };
  return (
    <Workspace<SoundEntry>
      tool={tool}
      runLabel={t.run}
      settings={[mode, marks.all, chosen.all, parts, minutes, quiet, format.key]}
      background={({ ready }) => mode === "silence" && settled && ready.map((entry) => !placesIn(entry) && (
        <Task key={`${workKey(entry.work)} ${quietKey}`} run={(run) => findSilences(entry.work, quiet, run)}
          onAnswer={(answer) => found.set(entry, { key: quietKey, places: "value" in answer ? answer.value.spans.filter(({ start, end }) => start > 0 && end < entry.sound.seconds).slice(0, MANY - 1).map(({ start, end }) => (start + end) / 2) : [] })} />
      ))}
      blocked={({ ready }) => (ready.some((entry) => !placesIn(entry)) ? t.looking
        : ready.every((entry) => !placesIn(entry)!.length) ? t.none[mode]
        : ready.every((entry) => partsOf(entry).every(({ saved }) => !saved)) ? t.nothing : null)}
      stage={({ active }) => (
        <SoundStage key={workKey(active.work)} name={active.work.name} plan={{ from: "one", work: active.work, ops: [] }} marks={placesIn(active) ?? []} onMarks={(next) => change(active, next)}
          actions={({ time }) => (
            <Button size="sm" startIcon={<CutOutlined />} disabled={time < SHORTEST || time > active.sound.seconds - SHORTEST || !!placesIn(active)?.some((mark) => Math.abs(mark - time) < SHORTEST)}
              onClick={() => change(active, [...placesIn(active) ?? [], time])}>{t.here}</Button>
          )}
          below={(view) => list(active, view)} />
      )}
      options={({ active, ready }) => {
        const all = partsOf(active);
        const before = past.of(active);
        return (
          <>
            <ChoiceList label={t.mode} value={mode} options={choicesOf(t.modes)} onChange={setMode} />
            {mode === "parts" && <NumberField fullWidth label={t.parts} min={2} max={100} value={parts} onValueChange={(next) => next && setParts(Math.round(next))} />}
            {mode === "minutes" && <NumberField fullWidth label={t.minutes} min={0.1} max={600} step={0.5} precision={1} value={minutesOf(active)} onValueChange={(next) => next && setMinutes(next)} />}
            {mode === "silence" && (
              <>
                <NumberSlider label={TOOL.removeSilence.threshold} min={-70} max={-15} unit="dB" value={quiet.threshold} onChange={(next) => setQuiet({ ...quiet, threshold: next })} />
                <NumberSlider label={TOOL.removeSilence.least} min={0.2} max={5} step={0.1} unit="s" value={quiet.least} onChange={(next) => setQuiet({ ...quiet, least: next })} />
              </>
            )}
            {(mode === "marks" || before.length > 0) && (
              <Stack direction="row" spacing={1}>
                <Button size="sm" disabled={!before.length} onClick={() => { marks.set(active, before.at(-1)!); past.set(active, before.slice(0, -1)); setMode("marks"); }}>{t.undo}</Button>
                <Button size="sm" disabled={all.length < 2} onClick={() => change(active, [])}>{t.clear}</Button>
              </Stack>
            )}
            <Text size="sm" tone="muted" role="status">{all.length > 1 ? `${t.count(all.filter(({ saved }) => saved).length, all.length)}. ${t.hint}` : ""}</Text>
            {format.field({ files: ready })}
            <ResetButton changed={mode !== "marks" || marks.touched || parts !== 2 || minutes !== null || quiet !== QUIET || chosen.touched}
              run={() => { setMode("marks"); marks.clear(); past.clear(); chosen.clear(); setParts(2); setMinutes(null); setQuiet(QUIET); }} />
          </>
        );
      }}
      each={async (entry, run): Promise<OutFile[]> => {
        const { work, sound } = entry;
        const output = format.best(entry);
        const wanted = partsOf(entry).filter(({ saved }) => saved);
        let done = 0;
        return limited(wanted, 2, async ({ start, end, name, usual }) => {
          const plan: SoundPlan = { from: "one", work, ops: [{ type: "trim", start, end }] };
          const own = asFileName(name);
          const blob = await saveSound(plan, output, own ? { ...sound.tags, title: name.trim() } : sound.tags, { signal: run.signal });
          run.onProgress(++done / wanted.length);
          return soundOut(`${own || usual}.${output.format}`, blob, output, plan);
        });
      }}
    />
  );
}
