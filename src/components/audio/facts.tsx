import type { SoundFacts } from "../../engines/audio/types";
import { workKey } from "../../lib/workFiles";
import { findFacts } from "../../workers/sound";
import { useFileState, type FileState } from "../hooks";
import { Task } from "../Task";
import type { SoundEntry } from "../workspace/entries";

export const NO_FACTS: SoundFacts = { bpm: null, key: null, camelot: null, loudness: null, peak: null };

/** The beat and the key of some files, looked for once. `null` until they are known. */
export const useFacts = (): FileState<SoundFacts | null> => useFileState<SoundFacts | null>(() => null);

/** Looks for them. It belongs in the `background` of a tool. */
export const FindFacts = ({ entries, facts }: { entries: readonly SoundEntry[]; facts: FileState<SoundFacts | null> }) => entries.map((entry) => !facts.of(entry) && (
  <Task key={workKey(entry.work)} run={(run) => findFacts(entry.work, run)} onAnswer={(answer) => facts.set(entry, "value" in answer ? answer.value : NO_FACTS)} />
));
