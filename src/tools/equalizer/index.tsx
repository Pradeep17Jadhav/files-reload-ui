import { useState, type CSSProperties } from "react";
import { Button } from "uireload/components/button";
import { Chip } from "uireload/components/chip";
import { Stack } from "uireload/components/stack";
import { Textbox } from "uireload/components/textbox";
import { useSettings } from "../../components/hooks";
import { Shortcuts } from "../../components/Shortcuts";
import { useEffects } from "../../components/audio/fields";
import { SoundTool } from "../../components/audio/SoundTool";
import { responseOf } from "../../engines/audio/dsp";
import { BANDS } from "../../engines/audio/types";
import { TOOL } from "../../text/tools";
import type { ToolProps } from "../registry";

const t = TOOL.equalizer;
type Preset = keyof typeof t.presets;
/** In decibels for each of `BANDS`. */
const PRESETS: Record<Preset, number[]> = {
  flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bass: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  bassMore: [12, 10, 8, 4, 0, 0, 0, 0, 0, 0],
  lessBass: [-12, -10, -7, -3, 0, 0, 0, 0, 0, 0],
  treble: [0, 0, 0, 0, 0, 0, 2, 4, 5, 6],
  both: [6, 5, 3, 0, -2, -2, 0, 3, 5, 6],
  voice: [-8, -6, -3, 0, 2, 4, 4, 3, 0, -2],
};
const NAMES = Object.keys(PRESETS) as Preset[];
const MOST = 12;
const same = (a: readonly number[], b: readonly number[]) => a.every((db, i) => db === b[i]);

/** A preset that a person made. */
interface Own {
  name: string;
  bands: number[];
}

export default function Equalizer({ tool }: ToolProps) {
  const { value: { bands }, set, reset } = useEffects({ bands: PRESETS.flat });
  const [{ list }, keep] = useSettings<{ list: Own[] }>(`${tool.id}-own`, { list: [] });
  const [name, setName] = useState("");
  const change = (index: number, db: number) => set({ bands: bands.map((value, i) => (i === index ? db : value)) });
  const save = () => {
    const words = name.trim();
    if (!words) return;
    keep({ list: [...list.filter((own) => own.name !== words), { name: words, bands }] });
    setName("");
  };
  return (
    <SoundTool tool={tool} runLabel={t.run} suffix="equalizer" settings={bands} reset={reset}
      ops={() => (bands.some(Boolean) ? [{ type: "equalize", bands }] : [])}
      player={() => ({ bands })}
      options={() => (
        <>
          <Shortcuts label={t.preset} selected={NAMES.filter((each) => same(PRESETS[each], bands))} options={NAMES.map((value) => ({ value, label: t.presets[value] }))} onPress={(next) => set({ bands: PRESETS[next] })} />
          {list.length > 0 && (
            <Stack direction="row" wrap spacing={0.5} role="group" aria-label={t.mine}>
              {list.map((own) => (
                <span key={own.name} className="own-preset">
                  <Chip size="sm" shape="rounded" intent="button" variant="outline" selected={same(own.bands, bands)} onClick={() => set({ bands: own.bands })}>{own.name}</Chip>
                  <button type="button" aria-label={t.forget(own.name)} title={t.forget(own.name)} onClick={() => keep({ list: list.filter((each) => each !== own) })}>×</button>
                </span>
              ))}
            </Stack>
          )}
          <Curve bands={bands} />
          <div className="bands" role="group" aria-label={t.bands}>
            {BANDS.map((frequency, i) => {
              const db = bands[i]!;
              const at = 50 + (db / MOST) * 50;
              return (
                <label key={frequency} title={t.bandHelp}>
                  <output>{db > 0 ? `+${db}` : db}</output>
                  <input type="range" min={-MOST} max={MOST} step={1} value={db} aria-label={t.band(frequency)} aria-valuetext={`${db} dB`} style={{ "--low": `${Math.min(50, at)}%`, "--high": `${Math.max(50, at)}%` } as CSSProperties}
                    onChange={({ target }) => change(i, target.valueAsNumber)} onDoubleClick={() => change(i, 0)} />
                  <span aria-hidden="true">{frequency < 1000 ? frequency : `${frequency / 1000}k`}</span>
                </label>
              );
            })}
          </div>
          {bands.some(Boolean) && (
            <div className="save-preset">
              <Textbox fullWidth size="sm" autoComplete="off" aria-label={t.name} placeholder={t.name} maxLength={30} value={name} onValueChange={setName} onKeyDown={(event) => { if (event.key === "Enter") save(); }} />
              <Button size="sm" disabled={!name.trim()} onClick={save}>{t.save}</Button>
            </div>
          )}
        </>
      )} />
  );
}

const [LOW, HIGH] = [20, 20000];
const POINTS = Array.from({ length: 121 }, (_, i) => LOW * (HIGH / LOW) ** (i / 120));

/** What the bands do together, from the lowest tone to the highest. */
function Curve({ bands }: { bands: readonly number[] }) {
  const yOf = (db: number) => 30 - (Math.max(-15, Math.min(15, db)) / 15) * 28;
  const line = POINTS.map((frequency, i) => `${i ? "L" : "M"}${((i / 120) * 300).toFixed(1)} ${yOf(responseOf(bands, frequency)).toFixed(1)}`).join("");
  return (
    <svg className="eq-curve" viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label={t.curve}>
      {BANDS.map((frequency) => { const x = (Math.log(frequency / LOW) / Math.log(HIGH / LOW)) * 300; return <line key={frequency} x1={x} x2={x} y1={0} y2={60} />; })}
      <line x1={0} x2={300} y1={30} y2={30} data-zero="" />
      <path className="eq-area" d={`${line}L300 30L0 30Z`} />
      <path className="eq-line" d={line} />
    </svg>
  );
}
