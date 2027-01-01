import { useEffect, type ReactNode } from "react";
import type { AudioOp, SoundOutput } from "../../engines/audio/types";
import { outName } from "../../lib/names";
import { workKey } from "../../lib/workFiles";
import { T } from "../../text/en";
import { forgetSounds, plainSound, saveSound, type SoundPlan } from "../../workers/sound";
import type { OutFile, SoundEntry } from "../workspace/entries";
import type { RunContext } from "../workspace/useRun";
import { Workspace, type StageContext, type ToolParts } from "../workspace/Workspace";
import { ResetButton, type Reset } from "./fields";
import { useSoundOutput, type OutputChoice } from "./output";
import type { SoundPlayerProps } from "./SoundPlayer";
import { SoundStage } from "./SoundStage";

export interface SoundToolProps extends ToolParts<SoundEntry> {
  /** Goes into the name of the result: `song-trimmed.mp3`. */
  suffix: string;
  ops?(entry: SoundEntry): AudioOp[];
  /** What is done to what people listen to, where that is not the same. */
  heard?(entry: SoundEntry): AudioOp[];
  /** More for the player, such as a part to choose. */
  player?(context: StageContext<SoundEntry>): Partial<SoundPlayerProps>;
  /** The choice of a format, when the tool needs to know it. */
  format?: OutputChoice;
  /** Leaves the choice of a format out, where only one is possible. */
  fixedFormat?: boolean;
  /** How many channels the result has, when that changes. */
  channels?(entry: SoundEntry): 1 | 2;
  adjust?(output: SoundOutput, entry: SoundEntry): SoundOutput;
  /** Saves in another way than by writing the sound again, or `null`. */
  instead?(entry: SoundEntry, context: RunContext): Promise<OutFile[]> | null;
  /** Also runs when nothing was changed, for a tool that is about the format or the size. */
  free?: boolean;
  reset?: Reset;
  /** What is shown in place of the player, or `null`. */
  insteadOfPlayer?(entry: SoundEntry): ReactNode;
  /** Shows the size beside that of the file before. */
  compareSize?: boolean;
  /** Keeps the file when the new one is not smaller. */
  onlySmaller?: boolean;
  /** Another ending of the name, for a format with several. */
  extension?: string | undefined;
}

/** What was opened takes much memory, and the next tool does not need it. */
export const useForgetSounds = (): void => useEffect(() => forgetSounds, []);

/** A finished sound, which the next tool gets without loss. */
export const soundOut = (name: string, blob: Blob, { format }: SoundOutput, plan: SoundPlan): OutFile => ({ name, blob, kind: format, lossless: () => plainSound(plan) });

/** A tool that makes one sound out of each sound. It brings the player, the choice of a format and the run. */
export function SoundTool({
  suffix, ops = () => [], heard = ops, player, format, fixedFormat = false, channels, adjust = (output) => output, instead, free = false, reset, insteadOfPlayer, compareSize = false, onlySmaller = false, extension, settings, options, blocked, ...parts
}: SoundToolProps) {
  const own = useSoundOutput(parts.tool.id);
  const output = format ?? own;
  useForgetSounds();
  /** Writing it again would only make it worse. */
  const isSame = (entry: SoundEntry) => !free && !ops(entry).length && !output.changes(entry);
  const each = async (entry: SoundEntry, context: RunContext): Promise<OutFile[]> => {
    const { work, sound } = entry;
    const other = instead?.(entry, context);
    if (other) return other;
    if (isSame(entry)) return [{ name: work.name, blob: work.file, kind: work.kind, notes: [T.sound.untouched] }];
    const plan: SoundPlan = { from: "one", work, ops: ops(entry) };
    const wanted = adjust(output.best(entry, channels?.(entry)), entry);
    const blob = await saveSound(plan, wanted, sound.tags, context);
    const before = compareSize ? { before: work.size } : {};
    if (onlySmaller && wanted.format === work.kind && blob.size >= work.size) return [{ name: outName(work.name, suffix, wanted.format), blob: work.file, kind: wanted.format, ...before, notes: [T.notes["kept-original"]] }];
    return [{ ...soundOut(outName(work.name, suffix, extension ?? wanted.format), blob, wanted, plan), ...before }];
  };
  return (
    <Workspace<SoundEntry>
      {...parts}
      settings={[settings, output.key]}
      each={each}
      blocked={(context) => blocked?.(context) ?? (context.ready.every(isSame) ? T.sound.nothingYet : null)}
      stage={(context) => {
        const { work } = context.active;
        const other = insteadOfPlayer?.(context.active);
        return other ?? <SoundStage key={workKey(work)} name={work.name} plan={{ from: "one", work, ops: heard(context.active) }} compare={work} {...player?.(context)} />;
      }}
      options={(context) => (
        <>
          {options?.(context)}
          {!fixedFormat && output.field({ files: context.ready, channels: channels?.(context.active) })}
          {reset && <ResetButton {...reset} />}
        </>
      )}
    />
  );
}
