import { isWhole } from "../../engines/audio/spans";
import type { Span } from "../../engines/audio/types";
import { useFileState, type FileState } from "../hooks";
import type { SoundEntry } from "../workspace/entries";
import type { Selection } from "./SoundPlayer";

export interface Spans extends FileState<Span> {
  /** The chosen part, or `null` while it is the whole sound. */
  partOf(entry: SoundEntry): Span | null;
  /** To choose it in the player. */
  selectIn(entry: SoundEntry): Selection;
}

/** The part of each sound that is used. All of it at first. */
export function useSpans(): Spans {
  const spans = useFileState<Span>(({ sound }) => ({ start: 0, end: sound!.seconds }));
  return {
    ...spans,
    partOf: (entry) => { const span = spans.of(entry); return isWhole(span, entry.sound.seconds) ? null : span; },
    selectIn: (entry) => ({ look: "keep", spans: [spans.of(entry)], active: 0, onChange: ([next]) => spans.set(entry, next!) }),
  };
}
