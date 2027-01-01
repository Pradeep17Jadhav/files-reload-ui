import { memo } from "react";
import { Checkbox } from "uireload/components/checkbox";
import { IconButton } from "uireload/components/icon-button";
import { Text } from "uireload/components/text";
import { Textbox } from "uireload/components/textbox";
import Merge from "uireload/icons/Merge";
import PauseFilled from "uireload/icons/PauseFilled";
import PlayFilled from "uireload/icons/PlayFilled";
import { sizeOf } from "../../engines/audio/spans";
import type { Span } from "../../engines/audio/types";
import { formatTime } from "../../lib/format";
import { TOOL } from "../../text/tools";

const t = TOOL.splitAudio;

export interface Part extends Span {
  /** Typed by a person, or empty. */
  name: string;
  /** What it is called without a name. */
  usual: string;
  saved: boolean;
}

interface Props {
  parts: readonly Part[];
  /** The one that is played alone. */
  playing: number;
  onPlay(index: number): void;
  onChange(index: number, patch: Partial<Pick<Part, "name" | "saved">>): void;
  /** Takes the mark after it away. */
  onJoin(index: number): void;
}

/** Every part, to listen to, to name and to leave out. Only drawn again when a part changes, and not while time goes on. */
export const Parts = memo(function Parts({ parts, playing, onPlay, onChange, onJoin }: Props) {
  return (
    <ol className="sound-parts" aria-label={t.list}>
      {parts.map((part, i) => (
        <li key={i} data-off={!part.saved || undefined}>
          <Checkbox size="sm" aria-label={t.save(i + 1)} checked={part.saved} onCheckedChange={(saved) => onChange(i, { saved })} />
          <IconButton size="sm" variant={playing === i ? "soft" : "ghost"} tone="primary" aria-label={playing === i ? t.pause(i + 1) : t.play(i + 1)} onClick={() => onPlay(i)}>{playing === i ? <PauseFilled /> : <PlayFilled />}</IconButton>
          <Textbox size="sm" fullWidth autoComplete="off" aria-label={t.name(i + 1)} placeholder={part.usual} value={part.name} onValueChange={(name) => onChange(i, { name })} />
          <Text as="span" size="sm" tone="muted" className="wave-time">{formatTime(part.start)} – {formatTime(part.end)} ({formatTime(sizeOf(part), 1)})</Text>
          <IconButton size="sm" variant="ghost" aria-label={t.join(i + 1)} title={t.join(i + 1)} disabled={i === parts.length - 1} onClick={() => onJoin(i)}><Merge /></IconButton>
        </li>
      ))}
    </ol>
  );
}, (before, after) => before.playing === after.playing && JSON.stringify(before.parts) === JSON.stringify(after.parts));
