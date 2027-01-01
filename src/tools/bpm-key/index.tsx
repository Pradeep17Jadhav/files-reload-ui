import { useRef, useState } from "react";
import { Button } from "uireload/components/button";
import { KeyValueList } from "uireload/components/key-value-list";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import Download from "uireload/icons/Download";
import { useFileState } from "../../components/hooks";
import { FindFacts, NO_FACTS, useFacts } from "../../components/audio/facts";
import { SoundStage } from "../../components/audio/SoundStage";
import { useForgetSounds } from "../../components/audio/SoundTool";
import type { SoundEntry } from "../../components/workspace/entries";
import { Workspace } from "../../components/workspace/Workspace";
import { shortKey } from "../../engines/audio/analyze";
import { hasRoomForTags, type SoundFacts } from "../../engines/audio/types";
import { download } from "../../lib/download";
import { formatTime } from "../../lib/format";
import { workKey } from "../../lib/workFiles";
import { TOOL } from "../../text/tools";
import { saveTags } from "../../workers/sound";
import type { ToolProps } from "../registry";

const t = TOOL.bpmKey;
const decibels = (value: number | null, unit: string) => (value === null ? t.unknown : `${value.toFixed(1)} ${unit}`);
/** A cell of a table, also for a name with a comma. One that a spreadsheet would take for a formula becomes text. */
const cell = (value: string) => `"${(/^[=+@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
const names = Object.entries(t.names) as [keyof typeof t.names, string][];
/** What is large in view already. */
const LARGE: readonly string[] = ["bpm", "key", "camelot"];

export default function BpmKey({ tool }: ToolProps) {
  const facts = useFacts();
  /** A tempo that a person knows better. */
  const typed = useFileState<number | null>(() => null);
  useForgetSounds();
  const known = (entry: SoundEntry): SoundFacts => { const found = facts.of(entry) ?? NO_FACTS; return { ...found, bpm: typed.of(entry) ?? found.bpm }; };
  const isFound = (entry: SoundEntry): boolean => { const { bpm, key } = known(entry); return bpm !== null || key !== null; };
  /** Others, such as videos, can be listened to, and are in the table. */
  const canSave = (entry: SoundEntry): boolean => hasRoomForTags(entry.work.kind) && isFound(entry);
  const rows = (entry: SoundEntry): Record<keyof typeof t.names, string> => {
    const { bpm, key, camelot, loudness, peak } = known(entry);
    const { sound } = entry;
    return {
      bpm: bpm === null ? t.unknown : String(bpm), key: key ?? t.unknown, camelot: camelot ?? t.unknown, loudness: decibels(loudness, "LUFS"), peak: decibels(peak, "dB"),
      length: formatTime(sound.seconds), rate: `${sound.rate / 1000} kHz`, channels: sound.channels === 1 ? t.mono : t.stereo,
    };
  };
  const saveTable = (entries: readonly SoundEntry[]) => {
    const lines = [[t.file, ...names.map(([, label]) => label)], ...entries.map((entry) => { const values = rows(entry); return [entry.work.name, ...names.map(([id]) => values[id])]; })];
    // The mark at the start tells Excel that this is UTF-8.
    download(new Blob([`\ufeff${lines.map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`], { type: "text/csv" }), `${t.listName}.csv`);
  };
  return (
    <Workspace<SoundEntry>
      tool={tool}
      runLabel={t.run}
      settings={typed.all}
      background={({ ready }) => <FindFacts entries={ready} facts={facts} />}
      blocked={({ ready }) => (ready.some((entry) => !facts.of(entry)) ? t.looking : ready.every((entry) => !isFound(entry)) ? t.nothing : ready.every((entry) => !canSave(entry)) ? t.noRoom : null)}
      stage={({ active, ready, activate }) => (
        <>
          <SoundStage key={workKey(active.work)} name={active.work.name} plan={{ from: "one", work: active.work, ops: [] }} />
          {ready.length > 1 && (
            <div className="facts-table">
              <table aria-label={t.table}>
                <thead><tr><th scope="col">{t.file}</th>{names.map(([id, label]) => <th key={id} scope="col">{label}</th>)}</tr></thead>
                <tbody>
                  {ready.map((entry) => {
                    const values = rows(entry);
                    return (
                      <tr key={entry.work.id} data-active={entry === active || undefined}>
                        <th scope="row"><button type="button" onClick={() => activate(entry.work.id)}>{entry.work.name}</button></th>
                        {facts.of(entry) ? names.map(([id]) => <td key={id}>{values[id]}</td>) : <td colSpan={names.length}><Spinner size="sm" /></td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      options={({ active, ready }) => {
        const values = rows(active);
        const { bpm, key } = known(active);
        const set = (next: number) => typed.set(active, Math.round(next * 10) / 10);
        if (!facts.of(active)) return <Spinner size="sm" />;
        return (
          <>
            <div className="big-facts">
              <div><span>{t.names.bpm}</span><strong>{bpm ?? "–"}</strong></div>
              <div><span>{t.names.key}</span><strong>{key ?? "–"}</strong><small>{key && `${t.names.camelot} ${values.camelot}`}</small></div>
            </div>
            <Stack direction="row" wrap spacing={0.75}>
              <Button size="sm" disabled={!bpm} onClick={() => set(bpm! / 2)}>{t.half}</Button>
              <Button size="sm" disabled={!bpm} onClick={() => set(bpm! * 2)}>{t.double}</Button>
              <Tap key={active.work.id} onTempo={set} />
            </Stack>
            <KeyValueList size="sm" items={names.filter(([id]) => !LARGE.includes(id)).map(([id, label]) => ({ id, label, value: values[id] }))} />
            <Button size="sm" startIcon={<Download />} disabled={ready.some((entry) => !facts.of(entry))} onClick={() => saveTable(ready)}>{t.csv}</Button>
          </>
        );
      }}
      each={async (entry, run) => {
        const { work, sound } = entry;
        if (!canSave(entry)) return [{ name: work.name, blob: work.file, kind: work.kind, notes: [hasRoomForTags(work.kind) ? t.nothing : t.noRoom] }];
        const { bpm, key } = known(entry);
        const tags = { ...sound.tags, ...(bpm === null ? {} : { bpm: String(Math.round(bpm)) }), ...(key === null ? {} : { key: shortKey(key) }) };
        return [{ name: work.name, blob: await saveTags(work, tags, run), kind: work.kind }];
      }}
    />
  );
}

/** Finds the tempo out of presses in time with the music. */
function Tap({ onTempo }: { onTempo(bpm: number): void }) {
  const taps = useRef<number[]>([]);
  const [count, setCount] = useState(0);
  const tap = ({ timeStamp }: { timeStamp: number }) => {
    const last = taps.current.at(-1);
    taps.current = last !== undefined && timeStamp - last > 2500 ? [timeStamp] : [...taps.current.slice(-15), timeStamp];
    setCount(taps.current.length);
    if (taps.current.length >= 4) onTempo((60_000 * (taps.current.length - 1)) / (timeStamp - taps.current[0]!));
  };
  return <Button size="sm" title={t.tapHelp} onPointerDown={tap} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && !event.repeat) tap(event); }}>{count > 1 ? t.tapping(count) : t.tap}</Button>;
}
