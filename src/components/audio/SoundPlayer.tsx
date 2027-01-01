import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "uireload/components/button";
import { IconButton } from "uireload/components/icon-button";
import { Slider } from "uireload/components/slider";
import { Spinner } from "uireload/components/spinner";
import { Stack } from "uireload/components/stack";
import { Text } from "uireload/components/text";
import Add from "uireload/icons/Add";
import FirstPage from "uireload/icons/FirstPage";
import LastPage from "uireload/icons/LastPage";
import MuteOutlined from "uireload/icons/MuteOutlined";
import PauseFilled from "uireload/icons/PauseFilled";
import PlayFilled from "uireload/icons/PlayFilled";
import Remove from "uireload/icons/Remove";
import Repeat from "uireload/icons/Repeat";
import SkipPreviousFilled from "uireload/icons/SkipPreviousFilled";
import VolumeOutlined from "uireload/icons/VolumeOutlined";
import ZoomIn from "uireload/icons/ZoomIn";
import { quietNear } from "../../engines/audio/dsp";
import { secondsOf, type Fades, type Pcm, type Span } from "../../engines/audio/types";
import { formatTime } from "../../lib/format";
import { clamp } from "../../lib/numbers";
import { T } from "../../text/en";
import { ChoiceButtons } from "../fields";
import { PreviewFailed } from "../Stage";
import { isMainPress } from "../pointer";
import { usePinch } from "../usePinch";
import { useListeningVolume, usePlayer } from "./player";
import { around, lengthOfAll, merged, SHORTEST, sizeOf, withEdge } from "../../engines/audio/spans";
import { Wave } from "./Wave";

const t = T.sound;

/** Parts that are chosen by dragging over the sound. */
export interface Selection {
  /** `keep`: one part, and only it is played. `cut`: any number of parts that go away, and are skipped. `mark`: one part that something is done to. */
  look: "keep" | "cut" | "mark";
  spans: readonly Span[];
  /** The one with handles. */
  active: number;
  /** In seconds. */
  longest?: number | undefined;
  /** Edges move to the quietest moment near them. */
  snap?: boolean | undefined;
  onChange(spans: Span[], active: number): void;
}

/** What is drawn around a player knows this. */
export interface PlayerView {
  /** In seconds. */
  time: number;
  length: number;
  playing: boolean;
  alone: Span | null;
  seek(time: number): void;
  playPart(part: Span): void;
  toggle(): void;
  /** A place in the sound as a part of its width, for `left` and `width`. */
  share(seconds: number): string;
}

export interface SoundPlayerProps {
  pcm: Pcm | null;
  /** As it came, to switch back to. */
  before?: Pcm | null;
  busy?: boolean;
  failed?: boolean;
  name: string;
  select?: Selection | undefined;
  /** What will be taken out. It is shaded, and skipped while playing. */
  removed?: readonly Span[] | undefined;
  fades?: Fades | undefined;
  /** The sound has its fades already. */
  faded?: boolean;
  /** An equalizer that is heard at once, on the sound as it came. */
  bands?: readonly number[] | undefined;
  /** Places where the sound is cut, in seconds. */
  marks?: readonly number[];
  /** They can be dragged, and deleted. Gets all of them. */
  onMarks?: ((marks: number[]) => void) | undefined;
  /** Names at some places, such as where each file begins. */
  flags?: readonly { at: number; name: string; onPress?(): void }[];
  /** More buttons beside the player. */
  actions?: ((view: PlayerView) => ReactNode) | undefined;
  /** Inside, under the wave, moving along with it. */
  lanes?: ((view: PlayerView) => ReactNode) | undefined;
  below?: ((view: PlayerView) => ReactNode) | undefined;
}

/** Keys are for the player unless something is typed, or a button was reached with the keyboard. */
const isBusyElsewhere = (target: EventTarget | null): boolean => {
  const element = target as Element | null;
  if (document.querySelector("dialog[open], [role='dialog'], [role='listbox']")) return true;
  if (!element?.matches) return false;
  if (element.matches("textarea, select, [contenteditable], input:not([type='range'], [type='checkbox'], [type='radio'], [type='file'])")) return true;
  return element.matches("button, a, summary, input:not([type='range']), [role='button'], [role='option']") && element.matches(":focus-visible");
};

/** A sound that can be seen and heard. */
export function SoundPlayer({ pcm, before = null, busy = false, failed = false, name, select, removed, fades, faded = false, bands, marks = [], onMarks, flags = [], actions, lanes, below }: SoundPlayerProps) {
  const [side, setSide] = useState<"before" | "after">("after");
  const [loop, setLoop] = useState(false);
  const [volume, setVolume, toggleVolume] = useListeningVolume();
  const comparing = pcm !== null && ((before !== null && before !== pcm) || !!removed?.length || !!bands?.some(Boolean));
  const asCame = comparing && side === "before";
  const shown = asCame && before ? before : pcm;
  const length = shown ? secondsOf(shown) : 0;
  const whole = [{ start: 0, end: length }];
  const gone = removed ?? (select?.look === "cut" ? select.spans : null);
  const parts = select?.look === "keep" ? select.spans : gone && !asCame ? around(gone, length) : whole;
  // Filters can change while they play. The sound that was made with them is only for the eyes then.
  const live = !!bands && !!before;
  const player = usePlayer(live ? before : shown, { parts: parts.length ? parts : whole, fades: faded || asCame ? undefined : fades, loop, bands: live ? (asCame ? bands.map(() => 0) : bands) : undefined });
  const active = select?.spans[select.active];

  const scroller = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const hover = useRef<HTMLSpanElement>(null);
  const seeker = useRef<HTMLInputElement>(null);
  const most = Math.max(1, Math.min(4000, length / 0.2));
  const [zoomed, setZoomed] = useState(1);
  const zoom = Math.min(zoomed, most);
  /** What stays where it is while zooming: a place in the sound, and how far it is from the left. */
  const anchor = useRef<{ share: number; x: number } | null>(null);
  const share = (seconds: number) => `${length ? clamp(seconds / length, 0, 1) * 100 : 0}%`;

  const zoomTo = (next: number, place: { share: number; x: number }) => {
    anchor.current = place;
    setZoomed(clamp(next, 1, most));
  };
  useLayoutEffect(() => {
    const [box, place] = [scroller.current, anchor.current];
    anchor.current = null;
    if (box && place) box.scrollLeft = place.share * box.scrollWidth - place.x;
  }, [zoom]);
  const zoomBy = (factor: number, clientX?: number) => {
    const box = scroller.current!;
    const x = clientX === undefined ? box.clientWidth / 2 : clientX - box.getBoundingClientRect().left;
    zoomTo(zoom * factor, { share: clientX === undefined ? player.time / (length || 1) : (box.scrollLeft + x) / box.scrollWidth, x });
  };
  usePinch(scroller, (factor, { x }) => zoomBy(factor, x));
  const latest = useRef({ zoomBy, keys: (_: globalThis.KeyboardEvent) => {} });
  latest.current.zoomBy = zoomBy;
  useEffect(() => {
    const box = scroller.current!;
    // Where the page itself has nothing to scroll, a plain wheel is free for this.
    const turn = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      if (document.documentElement.scrollHeight > window.innerHeight + 1 || box.scrollHeight > box.clientHeight + 1) return;
      event.preventDefault();
      latest.current.zoomBy(Math.exp(-clamp(event.deltaMode ? event.deltaY * 16 : event.deltaY, -120, 120) * 0.003), event.clientX);
    };
    box.addEventListener("wheel", turn, { passive: false });
    return () => box.removeEventListener("wheel", turn);
  }, []);

  // The place that is played stays in view.
  useEffect(() => {
    const box = scroller.current;
    if (!box || !player.playing || !length) return;
    const x = (player.time / length) * box.scrollWidth - box.scrollLeft;
    if (x < 0 || x > box.clientWidth) box.scrollLeft += x - box.clientWidth * 0.1;
  }, [player.time]);

  const timeAt = (clientX: number): number => {
    const room = main.current!.getBoundingClientRect();
    return clamp((clientX - room.left) / (room.width || 1), 0, 1) * length;
  };
  /** Puts an edge where a cut is heard least, if that is wanted. The ends of the sound stay. */
  const settle = (seconds: number) => (select?.snap && shown && seconds > 0 && seconds < length ? clamp(quietNear(shown, seconds), 0, length) : seconds);
  const settled = (span: Span): Span => { const next = { start: settle(span.start), end: settle(span.end) }; return sizeOf(next) < SHORTEST ? span : next; };
  const put = (span: Span, done = false) => {
    if (!select) return;
    if (select.look !== "cut") return select.onChange([done ? settled(span) : span], 0);
    const all = select.spans.map((each, i) => (i === select.active ? (done ? settled(span) : span) : each));
    if (!active) all.push(span);
    if (!done) return select.onChange(all, active ? select.active : all.length - 1);
    const next = merged(all);
    select.onChange(next, Math.max(0, next.findIndex(({ start, end }) => span.start >= start - 0.3 && span.start <= end)));
  };
  const setEdge = (edge: "start" | "end") => {
    const now = active ?? { start: 0, end: length };
    const { time } = player;
    const next = edge === "start" ? { start: Math.min(time, length - SHORTEST), end: now.end > time + SHORTEST && active ? now.end : length } : { start: now.start < time - SHORTEST ? now.start : 0, end: Math.max(time, SHORTEST) };
    const longest = select?.longest ?? Infinity;
    if (sizeOf(next) > longest) Object.assign(next, edge === "start" ? { end: next.start + longest } : { start: next.end - longest });
    put(next, true);
  };
  const zoomToPart = () => {
    const span = active!;
    zoomTo(length / (sizeOf(span) * 1.15), { share: span.start / length, x: scroller.current!.clientWidth * 0.065 });
  };

  /** A press on the wave, which can become a drag over a part. */
  const press = useRef<{ x: number; from: number; moved: boolean; spans: readonly Span[]; last: Span | null } | null>(null);
  const pointer = {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (!isMainPress(event) || !shown) return;
      press.current = { x: event.clientX, from: timeAt(event.clientX), moved: false, spans: select?.spans ?? [], last: null };
      if (event.pointerType !== "touch") { event.currentTarget.setPointerCapture(event.pointerId); event.preventDefault(); }
      seeker.current?.focus({ preventScroll: true, focusVisible: false });
      if (!select && event.pointerType !== "touch") player.seek(press.current.from);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const line = hover.current!;
      if (event.pointerType !== "touch" && length) {
        const at = timeAt(event.clientX);
        line.style.left = share(at);
        line.dataset.side = at > length * 0.9 ? "left" : "right";
        line.firstElementChild!.textContent = formatTime(at, zoom > 8 ? 2 : 1);
      }
      const now = press.current;
      if (!now || !event.isPrimary) return;
      const at = timeAt(event.clientX);
      if (!select) { if (event.pointerType !== "touch") player.seek(at); return; }
      if (!now.moved && Math.abs(event.clientX - now.x) < 5) return;
      now.moved = true;
      const far = clamp(at, now.from - (select.longest ?? Infinity), now.from + (select.longest ?? Infinity));
      const span = { start: Math.min(now.from, far), end: Math.max(now.from, far) };
      if (sizeOf(span) < SHORTEST) return;
      now.last = span;
      select.onChange(select.look === "cut" ? [...now.spans, span] : [span], select.look === "cut" ? now.spans.length : 0);
    },
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
      const now = press.current;
      press.current = null;
      if (!now || !event.isPrimary) return;
      if (now.last && select) {
        const span = settled(now.last);
        if (select.look !== "cut") return select.onChange([span], 0);
        const next = merged([...now.spans, span]);
        return select.onChange(next, next.findIndex(({ start, end }) => span.start >= start && span.start <= end));
      }
      if (now.moved) return;
      const hit = select?.look === "cut" ? select.spans.findIndex(({ start, end }) => now.from > start && now.from < end) : -1;
      if (hit >= 0) select!.onChange([...select!.spans], hit);
      if (select || event.pointerType === "touch") player.seek(now.from);
    },
    onPointerCancel: () => {
      const now = press.current;
      press.current = null;
      if (now?.last && select) select.onChange([...now.spans], 0);
    },
  };

  latest.current.keys = (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !shown || isBusyElsewhere(event.target)) return;
    const onWave = event.target === seeker.current;
    const other = !onWave && (event.target as Element | null)?.matches?.("input, [role='slider']");
    const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 }[event.key];
    const act = event.key === " " ? player.toggle
      : step && !other ? () => player.seek(player.time + step * (event.shiftKey ? 5 : 1))
      : onWave && event.key === "Home" ? () => player.seek(0)
      : onWave && event.key === "End" ? () => player.seek(length)
      : { l: () => setLoop(!loop), "+": () => zoomBy(2), "=": () => zoomBy(2), "-": () => zoomBy(0.5), ...(select ? { i: () => setEdge("start"), o: () => setEdge("end") } : {}) }[event.key.toLowerCase()];
    if (!act) return;
    event.preventDefault();
    act();
  };
  useEffect(() => {
    const press = (event: globalThis.KeyboardEvent) => latest.current.keys(event);
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  }, []);

  const view: PlayerView = { time: player.time, length, playing: player.playing, alone: player.alone, seek: player.seek, playPart: player.playPart, toggle: player.toggle, share };
  const shaded = select?.look === "keep" ? around(select.spans, length) : asCame ? [] : gone ?? [];
  const sum = select && (select.look === "cut" ? t.cutOut(select.spans.length, formatTime(lengthOfAll(select.spans), 2), formatTime(length - lengthOfAll(select.spans), 2)) : active && t.selected(formatTime(sizeOf(active), 2)));
  return (
    <figure className="preview sound" aria-busy={busy}>
      <div className="wave-box" ref={scroller} data-zoomed={zoom > 1 || undefined} data-lanes={lanes ? "" : undefined}>
        <div className="wave-room" style={{ width: `${zoom * 100}%` }}>
          <div className="wave-main" ref={main} data-select={select ? "" : undefined} {...pointer}>
            <Wave pcm={shown} zoom={zoom} scroller={scroller} fades={asCame ? undefined : fades} faded={faded} span={select?.look === "keep" ? active : undefined} />
            {shaded.map(({ start, end }, i) => <span key={i} className="wave-off" data-look={gone ? "cut" : undefined} data-active={(select?.look === "cut" && i === select.active) || undefined} style={{ left: share(start), width: share(end - start) }} />)}
            {select?.look === "mark" && active && <span className="wave-on" style={{ left: share(active.start), width: share(sizeOf(active)) }} />}
            {marks.map((mark, i) => onMarks
              ? <Mark key={i} at={mark} length={length} place={share(mark)} timeAt={timeAt} onMove={(next) => onMarks(marks.map((each, k) => (k === i ? next : each)))} onRemove={() => onMarks(marks.filter((_, k) => k !== i))} />
              : <span key={i} className="wave-mark" style={{ left: share(mark) }} />)}
            {flags.map(({ at, name: words, onPress }, i) => (
              <button key={i} type="button" className="wave-flag" style={{ left: share(at) }} title={words} onPointerDown={(event) => event.stopPropagation()} onClick={onPress}><span>{words}</span></button>
            ))}
            <input ref={seeker} type="range" className="wave-seek" aria-label={t.place} aria-valuetext={formatTime(player.time, 1)} aria-keyshortcuts="Space ArrowLeft ArrowRight L" min={0} max={length || 1} step="any" value={player.time}
              onChange={({ target }) => player.seek(target.valueAsNumber)} />
            <span ref={hover} className="wave-hover" aria-hidden="true"><span /></span>
            {active && (["start", "end"] as const).map((edge) => (
              <Handle key={edge} edge={edge} span={active} length={length} place={share(active[edge])} timeAt={timeAt}
                onMove={(seconds, done) => put(withEdge(active, edge, seconds, length, select!.longest), done)} />
            ))}
          </div>
          {lanes?.(view)}
          {length > 0 && <span className="wave-head" style={{ left: share(player.time) }} />}
        </div>
      </div>
      {busy && <Spinner className="preview-spinner" size="sm" />}
      <figcaption className="player-bar">
        <Stack direction="row" spacing={0.75} alignItems="center">
          <IconButton variant="ghost" aria-label={t.back} title={t.back} disabled={!shown} onClick={() => player.seek(parts[0]?.start ?? 0)}><SkipPreviousFilled /></IconButton>
          <IconButton size="lg" variant="solid" tone="primary" aria-label={player.playing ? t.pause(name) : t.play(name)} title={t.keys} disabled={!shown} onClick={player.toggle}>{player.playing ? <PauseFilled /> : <PlayFilled />}</IconButton>
          <IconButton variant={loop ? "soft" : "ghost"} tone={loop ? "primary" : "neutral"} aria-label={t.loop} title={t.loop} aria-pressed={loop} disabled={!shown} onClick={() => setLoop(!loop)}><Repeat /></IconButton>
          <Text as="span" size="sm" className="wave-time">{formatTime(player.time, 1)} / {formatTime(length, 1)}</Text>
          {failed && <PreviewFailed />}
        </Stack>
        {actions?.(view)}
        {comparing && <div className="wave-sides"><ChoiceButtons size="sm" label={t.compare} value={side} onChange={setSide} options={[{ value: "before", label: t.before }, { value: "after", label: t.after }]} /></div>}
        <Stack direction="row" spacing={0.5} alignItems="center" className="player-end">
          <div className="listen-volume" role="group" aria-label={t.listening} title={t.listening}>
            <IconButton size="sm" variant="ghost" aria-label={volume ? t.mute : t.unmute} onClick={toggleVolume}>{volume ? <VolumeOutlined /> : <MuteOutlined />}</IconButton>
            <Slider size="sm" label={t.listening} hideLabel hideValueText min={0} max={100} value={[Math.round(volume * 100)]} getAriaValueText={(value) => `${value}%`} onValueChange={([next]) => setVolume(next! / 100)} />
          </div>
          <Stack direction="row" spacing={0.25} alignItems="center" className="zoom-bar" role="group" aria-label={t.zoom}>
            <IconButton size="sm" variant="ghost" aria-label={t.zoomOut} title={t.zoomHelp} disabled={zoom === 1} onClick={() => zoomBy(0.5)}><Remove /></IconButton>
            <Text as="span" size="sm" className="wave-time">{zoom < 10 ? Math.round(zoom * 10) / 10 : Math.round(zoom)}×</Text>
            <IconButton size="sm" variant="ghost" aria-label={t.zoomIn} title={t.zoomHelp} disabled={zoom >= most} onClick={() => zoomBy(2)}><Add /></IconButton>
          </Stack>
        </Stack>
      </figcaption>
      {select && (
        <div className="select-bar">
          <Text as="span" weight="semibold" className="wave-time select-size" role="status">{sum || t.dragHelp}</Text>
          <Stack direction="row" wrap spacing={0.75}>
            <Button size="sm" startIcon={<FirstPage />} title={t.startKey} disabled={!shown} onClick={() => setEdge("start")}>{t.startHere}</Button>
            <Button size="sm" startIcon={<LastPage />} title={t.endKey} disabled={!shown} onClick={() => setEdge("end")}>{t.endHere}</Button>
            <Button size="sm" startIcon={<ZoomIn />} disabled={!active} onClick={zoomToPart}>{t.zoomToPart}</Button>
          </Stack>
        </div>
      )}
      {below?.(view)}
    </figure>
  );
}

/** Dragging along the wave, and the keys for the same. */
function grip(timeAt: (clientX: number) => number, at: number, onMove: (seconds: number, done: boolean) => void) {
  const round = (seconds: number) => Math.round(seconds * 1000) / 1000;
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.stopPropagation();
      if (!isMainPress(event)) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus();
      event.preventDefault();
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) { event.stopPropagation(); onMove(round(timeAt(event.clientX)), false); } },
    onPointerUp: (event: PointerEvent<HTMLElement>) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) { event.stopPropagation(); onMove(at, true); } },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const step = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1, PageDown: -1, PageUp: 1 }[event.key];
      if (step) { event.preventDefault(); onMove(round(at + (event.shiftKey ? step * 10 : step)), false); }
    },
  };
}

interface HandleProps {
  edge: "start" | "end";
  span: Span;
  length: number;
  place: string;
  timeAt(clientX: number): number;
  /** `done` once it is let go. */
  onMove(seconds: number, done: boolean): void;
}

const Handle = ({ edge, span, length, place, timeAt, onMove }: HandleProps) => (
  <div className="wave-handle" data-edge={edge} style={{ left: place }} role="slider" tabIndex={0} aria-label={edge === "start" ? t.start : t.end}
    aria-valuemin={0} aria-valuemax={length} aria-valuenow={span[edge]} aria-valuetext={formatTime(span[edge], 1)} {...grip(timeAt, span[edge], onMove)} />
);

interface MarkProps {
  at: number;
  length: number;
  place: string;
  timeAt(clientX: number): number;
  onMove(seconds: number): void;
  onRemove(): void;
}

/** A place to cut at, which can be dragged. */
function Mark({ at, length, place, timeAt, onMove, onRemove }: MarkProps) {
  const drag = grip(timeAt, at, (seconds, done) => { if (!done) onMove(clamp(seconds, SHORTEST, length - SHORTEST)); });
  return (
    <div className="wave-handle wave-cut" style={{ left: place }} role="slider" tabIndex={0} aria-label={t.mark} title={t.markHelp} aria-valuemin={0} aria-valuemax={length} aria-valuenow={at} aria-valuetext={formatTime(at, 1)}
      {...drag} onDoubleClick={onRemove}
      onKeyDown={(event) => { if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); onRemove(); } else drag.onKeyDown(event); }} />
  );
}
