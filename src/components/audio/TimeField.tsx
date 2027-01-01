import { useState } from "react";
import { Textbox } from "uireload/components/textbox";
import { formatTime, parseTime } from "../../lib/format";
import { T } from "../../text/en";

/** A moment in a sound, typed as `1:23.5` or `83.5`. */
export function TimeField({ label, value, onChange }: { label: string; value: number; onChange(value: number): void }) {
  /** What is being typed. It only counts once it is finished. */
  const [text, setText] = useState<string | null>(null);
  const wrong = text !== null && parseTime(text) === null;
  const finish = () => {
    const next = text === null ? null : parseTime(text);
    setText(null);
    if (next !== null) onChange(next);
  };
  return (
    <Textbox fullWidth label={label} autoComplete="off" inputMode="text" value={text ?? formatTime(value, 2)} invalid={wrong} {...(wrong ? { helperText: T.sound.timeHelp } : {})}
      onValueChange={setText} onBlur={finish} onKeyDown={(event) => { if (event.key === "Enter") finish(); }} />
  );
}
