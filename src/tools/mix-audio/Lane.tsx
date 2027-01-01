import { memo, useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { Slider } from "uireload/components/slider";
import { useSound } from "../../components/audio/SoundStage";
import { arrowStep, isMainPress } from "../../components/pointer";
import type { SoundEntry } from "../../components/workspace/entries";
import { peaksOf } from "../../engines/audio/dsp";
import { formatTime } from "../../lib/format";
import { clamp } from "../../lib/numbers";
import { TOOL } from "../../text/tools";

const t = TOOL.mixAudio;
const POINTS = 600;
/** More repeats than this look the same. */
const REPEATS = 60;

/** How one of the sounds plays along. */
export interface Track {
  db: number;
  at: number;
  loop: boolean;
  in: number;
  out: number;
  duck: boolean;
  mute: boolean;
  solo: boolean;
}

interface Props {
  entry: SoundEntry;
  track: Track;
  /** The length of everything together, in seconds. */
  length: number;
  active: boolean;
  /** It cannot be heard right now. */
  silent: boolean;
  onChange(patch: Partial<Track>): void;
  onActivate(): void;
}

/** A sound in a row of its own, at the time when it plays. Only drawn again when something in it changes, and not while time goes on. */
export const Lane = memo(function Lane({ entry: { work, sound }, track, length, active, silent, onChange, onActivate }: Props) {
  const pcm = useSound(work);
  const shape = useMemo(() => {
    if (!pcm) return "";
    const peaks = peaksOf(pcm, POINTS);
    const most = peaks.reduce((top, value) => Math.max(top, Math.abs(value)), 0) || 1;
    const line = (edge: 0 | 1) => Array.from({ length: POINTS }, (_, i) => `${i} ${(50 - (peaks[i * 2 + edge]! / most) * 46).toFixed(1)}`);
    return `M${line(1).join("L")}L${line(0).reverse().join("L")}Z`;
  }, [pcm]);
  /** How many seconds a pixel was when it began, since the time line grows while the last sound is moved. */
  const drag = useRef<{ x: number; at: number; perPixel: number } | null>(null);
  const share = (seconds: number) => `${(seconds / (length || 1)) * 100}%`;
  const times = track.loop ? clamp(Math.ceil((length - track.at) / sound.seconds), 1, REPEATS) : 1;
  const move = (at: number) => onChange({ at: Math.round(clamp(at, 0, 36_000) * 100) / 100 });
  return (
    <div className="lane" role="group" aria-label={work.name} data-active={active || undefined} data-silent={silent || undefined}>
      <div className="lane-head">
        <button type="button" className="lane-name" title={work.name} onClick={onActivate}>{work.name}</button>
        <button type="button" className="lane-button" aria-label={t.mute(work.name)} title={t.mute(work.name)} aria-pressed={track.mute} onClick={() => onChange({ mute: !track.mute })}>M</button>
        <button type="button" className="lane-button" aria-label={t.solo(work.name)} title={t.solo(work.name)} aria-pressed={track.solo} onClick={() => onChange({ solo: !track.solo })}>S</button>
        <Slider size="sm" label={t.volume(work.name)} hideLabel hideValueText min={-40} max={12} value={[clamp(track.db, -40, 12)]} getAriaValueText={(db) => `${db} dB`} onValueChange={([db]) => onChange({ db: db! })} />
        <output>{track.db > 0 ? "+" : ""}{track.db} dB</output>
      </div>
      <div className="lane-room">
        {Array.from({ length: times }, (_, i) => (
          <div key={i} className="lane-clip" data-again={i > 0 || undefined} style={{ left: share(track.at + i * sound.seconds), width: share(sound.seconds) }}
            {...(i ? {} : {
              role: "slider", tabIndex: 0, "aria-label": t.clip(work.name), "aria-valuemin": 0, "aria-valuemax": Math.round(Math.max(length, track.at)), "aria-valuenow": track.at, "aria-valuetext": formatTime(track.at, 1),
              onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
                if (!isMainPress(event)) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = { x: event.clientX, at: track.at, perPixel: length / event.currentTarget.parentElement!.getBoundingClientRect().width };
                onActivate();
              },
              onPointerMove: (event: PointerEvent<HTMLDivElement>) => { const now = drag.current; if (now) move(now.at + (event.clientX - now.x) * now.perPixel); },
              onPointerUp: () => { drag.current = null; },
              onPointerCancel: () => { drag.current = null; },
              onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => { const step = arrowStep(event, event.shiftKey ? 1 : 0.1); if (step) move(track.at + step[0] - step[1]); },
            })}>
            <svg viewBox={`0 0 ${POINTS} 100`} preserveAspectRatio="none" aria-hidden="true"><path d={shape} /></svg>
          </div>
        ))}
      </div>
    </div>
  );
}, (before, after) => before.entry === after.entry && before.track === after.track && before.length === after.length && before.active === after.active && before.silent === after.silent);
